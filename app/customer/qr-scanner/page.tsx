"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  CameraOff,
  Flashlight,
  RefreshCw,
  ScanQrCode,
} from "lucide-react";
import API_BASE_URL from "@/services/common/api";
import LoadingState from "@/components/common/LoadingState";

function CustomerQRScannerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedService = searchParams.get("service");
  const pickupToken = searchParams.get("pickupToken") || "";
  const bookingReference = searchParams.get("bookingReference") || "";
  const expectedStoreId = searchParams.get("expectedStoreId") || "";
  const isPickupVerification = Boolean(pickupToken || bookingReference);

  const scannerRef = useRef<any>(null);
  const processingRef = useRef(false);

  const [scannerKey, setScannerKey] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [torchOn, setTorchOn] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let scanner: any = null;

    const startScanner = async () => {
      try {
        setLoading(true);
        setError("");
        setCameraReady(false);
        processingRef.current = false;

        const { Html5Qrcode } = await import("html5-qrcode");

        if (cancelled) return;

        scanner = new Html5Qrcode("customer-qr-reader");
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 15,
            qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
              const size = Math.floor(
                Math.min(viewfinderWidth, viewfinderHeight) * 0.75,
              );

              return {
                width: size,
                height: size,
              };
            },
            aspectRatio: 1,
            disableFlip: false,
          },
          async (decodedText: string) => {
            if (processingRef.current || cancelled) return;

            processingRef.current = true;
            setLoading(true);
            setError("");

            try {
              if (scanner.isScanning) {
                await scanner.stop();
              }

              const storeCode = decodedText.trim();

              const response = await fetch(
                `${API_BASE_URL}/api/public/stores/qr/${encodeURIComponent(storeCode)}`,
              );

              const result = await response.json();

              if (!response.ok || !result.success || !result.data?._id) {
                throw new Error(result.message || "Unable to find this store.");
              }

              if (
                isPickupVerification &&
                (!expectedStoreId || result.data._id !== expectedStoreId)
              ) {
                throw new Error(
                  "This QR code does not belong to the pickup Store. Please scan the correct Store QR code.",
                );
              }
              const authorizationResponse = await fetch(
                `${API_BASE_URL}/api/public/stores/qr/${encodeURIComponent(storeCode)}/authorize`,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                  },
                  body: JSON.stringify({
                    expectedStoreId: result.data._id,
                  }),
                },
              );

              const authorizationResult = await authorizationResponse.json();

              if (
                !authorizationResponse.ok ||
                !authorizationResult.success ||
                !authorizationResult.data?.authorizationToken
              ) {
                throw new Error(
                  authorizationResult.message ||
                    "Unable to authorize this Store QR code.",
                );
              }

              sessionStorage.setItem(
                "storeQrAuthorizationToken",
                authorizationResult.data.authorizationToken,
              );

                            sessionStorage.setItem(
                "storeQrAuthorizedStoreId",
                result.data._id,
              );

              if (isPickupVerification) {
                sessionStorage.setItem(
                  "storeQrAuthorizationContext",
                  pickupToken
                    ? `picker:${pickupToken}`
                    : `customer:${bookingReference}`,
                );
              } else {
                sessionStorage.removeItem("storeQrAuthorizationContext");
              }

              if (!cancelled) {
                const storeId = encodeURIComponent(result.data._id);

                if (isPickupVerification) {
                  const pickupParams = pickupToken
                    ? `token=${encodeURIComponent(pickupToken)}`
                    : `bookingReference=${encodeURIComponent(bookingReference)}`;

                  router.replace(`/picker/verify?${pickupParams}`);
                } else if (selectedService === "Phone Charging") {
                  router.replace(
                    `/customer/create-booking/phone-charging?storeId=${storeId}`,
                  );
                } else if (selectedService === "Pick Me Later") {
                  router.replace(
                    `/customer/create-booking/pick-me-later/options?storeId=${storeId}`,
                  );
                } else {
                  router.replace(
                    `/customer/store-details?storeId=${storeId}&source=qr`,
                  );
                }
              }
            } catch (err) {
              if (!cancelled) {
                setError(
                  err instanceof Error
                    ? err.message
                    : "Unable to scan this store QR code.",
                );
                setLoading(false);
                processingRef.current = false;
              }
            }
          },
        );

        if (!cancelled) {
          try {
            const capabilities = scanner.getRunningTrackCapabilities();

            if (capabilities?.torch) {
              setTorchAvailable(true);

              await scanner.applyVideoConstraints({
                advanced: [{ torch: true } as MediaTrackConstraintSet],
              });

              if (!cancelled) {
                setTorchOn(true);
              }
            } else {
              setTorchAvailable(false);
              setTorchOn(false);
            }
          } catch {
            setTorchAvailable(false);
            setTorchOn(false);
          }

          if (!cancelled) {
            setCameraReady(true);
            setLoading(false);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to access your camera. Please allow camera permission.",
          );
          setLoading(false);
        }
      }
    };

    startScanner();

    return () => {
      cancelled = true;

      if (scanner) {
        const cleanupScanner = async () => {
          try {
            if (scanner.isScanning) {
              await scanner.stop();
            }
          } catch (error) {
            console.warn("QR scanner cleanup:", error);
          } finally {
            try {
              scanner.clear();
            } catch {
              // Scanner may already be cleared.
            }
          }
        };

        void cleanupScanner();
      }

      scannerRef.current = null;
    };
  }, [
    scannerKey,
    router,
    selectedService,
    pickupToken,
    bookingReference,
    expectedStoreId,
    isPickupVerification,
  ]);

  const handleRetry = useCallback(() => {
    setError("");
    setCameraReady(false);
    setLoading(true);
    setScannerKey((current) => current + 1);
  }, []);

  const handleTorchToggle = async () => {
    const scanner = scannerRef.current;

    if (!scanner || !torchAvailable || !cameraReady) return;

    const nextTorchState = !torchOn;

    try {
      await scanner.applyVideoConstraints({
        advanced: [{ torch: nextTorchState } as MediaTrackConstraintSet],
      });

      setTorchOn(nextTorchState);
    } catch {
      setTorchOn(false);
    }
  };

  return (
    <main className="min-h-screen bg-(--background) px-4 pb-28 pt-5 text-(--text-primary)">
      <div className="mx-auto w-full max-w-xl">
        <header className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-(--surface) text-(--text-primary) shadow-sm"
          >
            <ArrowLeft size={21} />
          </button>

          <div>
            <h1 className="text-xl font-bold">Scan Store QR</h1>
            <p className="text-xs text-(--text-secondary)">
              Scan the QR code available at the shop
            </p>
          </div>
        </header>

        <section className="mt-7 rounded-3xl border border-(--border) bg-(--surface) p-5 shadow-sm sm:p-6">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-(--surface-secondary)">
                <ScanQrCode size={22} className="text-(--primary)" />
              </div>

              <button
                type="button"
                onClick={handleTorchToggle}
                disabled={!cameraReady || !torchAvailable}
                aria-label={
                  torchOn ? "Turn flashlight off" : "Turn flashlight on"
                }
                aria-pressed={torchOn}
                className={`flex h-12 w-12 items-center justify-center rounded-2xl transition ${
                  torchOn
                    ? "bg-(--primary) text-white"
                    : "bg-(--surface-secondary) text-(--text-secondary)"
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                <Flashlight size={22} />
              </button>
            </div>

            <h2 className="mt-4 text-lg font-bold">Scan to Visit Store</h2>
          </div>

          <div className="relative mt-6 overflow-hidden rounded-2xl bg-[#142D46] p-3">
            <div
              id="customer-qr-reader"
              className="min-h-[300px] w-full overflow-hidden rounded-xl"
            />

            {loading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#142D46] text-center">
                <LoadingState size={34} />
                <p className="mt-3 text-sm font-medium text-white">
                  {error ? "Camera unavailable" : "Starting camera..."}
                </p>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-4">
              <div className="flex items-start gap-2">
                <CameraOff size={19} className="mt-0.5 shrink-0 text-red-500" />
                <p className="text-sm leading-5 text-red-700">{error}</p>
              </div>

              <button
                type="button"
                onClick={handleRetry}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-(--primary) px-4 py-3 text-sm font-semibold text-white transition hover:bg-(--primary-hover)"
              >
                <RefreshCw size={16} />
                Try Again
              </button>
            </div>
          )}

          {!error && cameraReady && (
            <div className="mt-5 flex items-center justify-center gap-2 text-sm font-medium text-(--primary)">
              <Camera size={17} />
              Camera is ready. Scan a store QR code.
            </div>
          )}
        </section>

        <p className="mt-5 text-center text-xs leading-5 text-(--text-secondary)">
          Camera access is required to scan the store QR code. Allow camera
          permission when your browser asks.
        </p>
      </div>
    </main>
  );
}

export default function CustomerQRScannerPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-(--background)">
          <LoadingState size={50} />
        </main>
      }
    >
      <CustomerQRScannerContent />
    </Suspense>
  );
}
