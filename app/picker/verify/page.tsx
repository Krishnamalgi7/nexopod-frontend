"use client";

import Image from "next/image";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ScanQrCode,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Navigation,
  Phone,
  Clock3,
  Grid2X2,
} from "lucide-react";
import API_BASE_URL from "@/services/common/api";
import LoadingState from "@/components/common/LoadingState";
import WeeklyScheduleModal from "@/components/common/WeeklyScheduleModal";

const isStoreQrTokenValid = (token: string | null) => {
  if (!token) return false;

  try {
    const payload = token.split(".")[1];
    if (!payload) return false;

    const normalizedPayload = payload
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const decoded = JSON.parse(
      atob(normalizedPayload.padEnd(Math.ceil(normalizedPayload.length / 4) * 4, "=")),
    );

    return typeof decoded.exp === "number" && decoded.exp > Date.now() / 1000;
  } catch {
    return false;
  }
};

function PickerVerificationForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const storeId = searchParams.get("storeId") || "";
  const bookingReference = searchParams.get("bookingReference") || "";
  const isCustomer = Boolean(bookingReference);

  const [storeDetails, setStoreDetails] = useState<{
    _id: string;
    storeCode: string;
    name: string;
    address?: string;
    addressLink?: string;
    contactNumber?: string;
    timings?: string;
    isOpen?: boolean;
    currentDay?: string;
    services?: string[];
    weeklyTimings?: Record<
      string,
      {
        isClosed: boolean;
        openTime?: string;
        closeTime?: string;
      }
    >;
    image?: {
      type: string;
      path: string;
    };
    images?: {
      type: string;
      path: string;
    }[];
  } | null>(null);

  const [storeLoading, setStoreLoading] = useState(true);
  const [storeError, setStoreError] = useState("");
  const [qrAuthorized, setQrAuthorized] = useState(false);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const [scheduleVisible, setScheduleVisible] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
        const authorizedToken = sessionStorage.getItem("storeQrAuthorizationToken");
    const authorizedStoreId = sessionStorage.getItem(
      "storeQrAuthorizedStoreId",
    );
    const tokenIsValid = isStoreQrTokenValid(authorizedToken);
    const authorizationContext = sessionStorage.getItem(
      "storeQrAuthorizationContext",
    );
    const contextMatches = token
      ? authorizationContext === `picker:${token}`
      : bookingReference
        ? authorizationContext === `customer:${bookingReference}`
        : true;

    // Normal customer flow: validate the previously scanned Store QR.
    if (storeId && !token && !bookingReference) {
      const isAuthorized = Boolean(
  tokenIsValid && authorizedStoreId === storeId,
);

      setQrAuthorized(isAuthorized);
      setVerificationModalOpen(isAuthorized);
      return;
    }

    // Direct-link flow: validate authorization against the resolved store.
    if (storeDetails?._id) {
            const isAuthorized = Boolean(
        tokenIsValid &&
          authorizedStoreId === storeDetails._id &&
          contextMatches,
      );

      setQrAuthorized(isAuthorized);
      setVerificationModalOpen(isAuthorized);
    }
  }, [storeDetails, storeId, token, bookingReference]);

  useEffect(() => {
    const resolveStore = async () => {
      try {
        setStoreLoading(true);
        setStoreError("");

        const response = await fetch(
          `${API_BASE_URL}/api/bookings/pick-me-later/resolve`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              ...(token ? { token } : { bookingReference }),
            }),
          },
        );

        const result = await response.json();

        if (!response.ok || !result.success || !result.data?.store?._id) {
          throw new Error(result.message || "Unable to load Store details.");
        }

        setStoreDetails(result.data.store);
      } catch (err) {
        setStoreError(
          err instanceof Error ? err.message : "Unable to load Store details.",
        );
      } finally {
        setStoreLoading(false);
      }
    };

    if (token || bookingReference) {
      resolveStore();
    } else if (storeId) {
      // Normal customer flow: store QR authorization is already completed.
      setStoreDetails(null);
      setStoreError("");
      setStoreLoading(false);
    } else {
      setStoreError("Invalid pickup link.");
      setStoreLoading(false);
    }
  }, [token, bookingReference]);

  const [pickerPhone, setPickerPhone] = useState("");
  const [pin, setPin] = useState("");
  const pinInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (
      (!token && !storeId && !bookingReference) ||
      pickerPhone.length !== 10 ||
      pin.length !== 4 ||
      loading
    ) {
      return;
    }

    setLoading(true);
    setError("");

    const verifiedStoreId =
      storeDetails?._id ||
      storeId ||
      sessionStorage.getItem("storeQrAuthorizedStoreId");

    if (!verifiedStoreId) {
      setError("Store ID is missing. Please scan the correct Store QR code again.");
      setLoading(false);
      return;
    }

    try {
      const verificationUrl = isCustomer
        ? `${API_BASE_URL}/api/bookings/pick-me-later/customer/verify`
        : token
          ? `${API_BASE_URL}/api/bookings/pick-me-later/verify/${encodeURIComponent(token)}`
          : `${API_BASE_URL}/api/bookings/pick-me-later/verify-by-store`;

      const storeQrAuthorizationToken = sessionStorage.getItem(
        "storeQrAuthorizationToken",
      );

      const response = await fetch(verificationUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${storeQrAuthorizationToken || ""}`,
        },
        body: JSON.stringify({
          ...(isCustomer
            ? { bookingReference, customerPhone: pickerPhone }
            : { pickerPhone }),
          pin,
          storeId: verifiedStoreId,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success || !result.data?.sessionToken) {
        throw new Error(result.message || "Unable to verify pickup.");
      }

            const {
        sessionToken,
        bookingId,
        items,
        itemPhotos,
        pickerName,
        pickerSerialNumber,
      } = result.data;

      sessionStorage.setItem("pickMeLaterSessionToken", sessionToken);
      sessionStorage.setItem(
        "pickMeLaterCollectorType",
        result.data.collectorType || (isCustomer ? "customer" : "picker"),
      );
      sessionStorage.setItem("pickMeLaterBookingId", bookingId);
      sessionStorage.setItem("pickMeLaterStoreId", verifiedStoreId);
      sessionStorage.setItem("pickMeLaterItems", JSON.stringify(items || []));
      sessionStorage.setItem(
        "pickMeLaterItemPhotos",
        JSON.stringify(itemPhotos || []),
      );
      sessionStorage.setItem(
        "pickMeLaterPickerName",
        pickerName || result.data.customerName || "Customer",
      );
      sessionStorage.setItem(
        "pickMeLaterCollectorType",
        isCustomer ? "customer" : "picker",
      );
      sessionStorage.setItem(
        "pickMeLaterPickerSerialNumber",
        String(pickerSerialNumber ?? ""),
      );

      window.location.href = "/picker/collect";
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to verify pickup. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const storeImages = [
    storeDetails?.image,
    ...(storeDetails?.images || []),
  ].filter((image): image is { type: string; path: string } =>
    Boolean(image?.path),
  );

  const showPreviousImage = () => {
    setActiveImageIndex((current) =>
      current === 0 ? storeImages.length - 1 : current - 1,
    );
  };

  const showNextImage = () => {
    setActiveImageIndex((current) =>
      current === storeImages.length - 1 ? 0 : current + 1,
    );
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F8FA] px-4 py-10">
      <section className="w-full max-w-xl rounded-3xl border border-[#E7EDF1] bg-white p-5 shadow-lg sm:p-7 lg:p-8">
        <div className="mb-5 flex items-center justify-start">
          <Image
            src="/landingpagelogo.png"
            alt="NexonPod"
            width={150}
            height={48}
            priority
            className="h-10 w-auto object-contain"
          />
        </div>

        {storeLoading ? (
          <div className="mt-6 flex justify-center">
            <LoadingState size={36} />
          </div>
        ) : storeError ? (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            {storeError}
          </div>
        ) : storeDetails ? (
          <div className="mt-6 overflow-hidden rounded-2xl border border-[#E7EDF1] bg-white">
            <div className="relative">
              {storeImages.length > 0 ? (
                <>
                  <img
                    src={`${API_BASE_URL}${storeImages[activeImageIndex]?.path}`}
                    alt={`${storeDetails.name} - Image ${activeImageIndex + 1}`}
                    className="h-52 w-full object-cover"
                  />

                  {storeImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={showPreviousImage}
                        aria-label="Previous store image"
                        className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#142D46] shadow-md transition hover:bg-white"
                      >
                        <ChevronLeft size={20} />
                      </button>

                      <button
                        type="button"
                        onClick={showNextImage}
                        aria-label="Next store image"
                        className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#142D46] shadow-md transition hover:bg-white"
                      >
                        <ChevronRight size={20} />
                      </button>

                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white">
                        {activeImageIndex + 1} / {storeImages.length}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="flex h-40 items-center justify-center bg-[#F1F6F7] text-sm text-[#7B8798]">
                  Store image unavailable
                </div>
              )}
            </div>

            <div className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#00A98F]">
                Pickup Store
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-[#142D46]">
                  {storeDetails.name}
                </h2>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    storeDetails.isOpen
                      ? "bg-green-50 text-green-700"
                      : "bg-red-50 text-red-600"
                  }`}
                >
                  {storeDetails.isOpen ? "Open" : "Closed"}
                </span>
              </div>

              {storeDetails.address && (
                <p className="mt-2 text-sm leading-6 text-[#7B8798]">
                  {storeDetails.address}
                </p>
              )}

              {storeDetails.addressLink && (
                <a
                  href={storeDetails.addressLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center rounded-lg bg-[#E8F7F4] px-3 py-2 text-sm font-semibold text-[#008F7A]"
                >
                  Get Directions
                </a>
              )}

              {storeDetails.contactNumber && (
                <a
                  href={`tel:${storeDetails.contactNumber}`}
                  className="mt-3 block text-sm font-semibold text-[#142D46]"
                >
                  Contact: {storeDetails.contactNumber}
                </a>
              )}

              <div className="mt-4 border-t border-[#E7EDF1] pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#7B8798]">
                  Store Timings
                </p>

                <button
                  type="button"
                  onClick={() => setScheduleVisible(true)}
                  className="mt-1 text-sm font-semibold text-[#008F7A] hover:underline"
                >
                  See weekly schedule
                </button>
              </div>

              {storeDetails.services?.length ? (
                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#7B8798]">
                    Available Services
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {storeDetails.services.map((service) => (
                      <span
                        key={service}
                        className="rounded-full bg-[#E8F7F4] px-3 py-1.5 text-xs font-semibold text-[#008F7A]"
                      >
                        {service}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {storeDetails.images?.length ? (
                <div className="mt-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#7B8798]">
                    Store Gallery
                  </p>
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {storeDetails.images.map((image, index) => {
                      const carouselIndex = storeDetails.image?.path
                        ? index + 1
                        : index;

                      return (
                        <button
                          key={`${image.path}-${index}`}
                          type="button"
                          onClick={() => setActiveImageIndex(carouselIndex)}
                          aria-label={`View store image ${index + 1}`}
                          className={`shrink-0 overflow-hidden rounded-xl border-2 transition ${
                            activeImageIndex === carouselIndex
                              ? "border-[#00A98F]"
                              : "border-[#E7EDF1] hover:border-[#8ADBCB]"
                          }`}
                        >
                          <img
                            src={`${API_BASE_URL}${image.path}`}
                            alt={`${storeDetails.name} gallery ${index + 1}`}
                            className="h-24 w-32 object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {!storeLoading && !storeError && storeDetails && !qrAuthorized && (
          <button
            type="button"
            onClick={() =>
              router.push(
                `/customer/qr-scanner?pickupToken=${encodeURIComponent(token)}&bookingReference=${encodeURIComponent(bookingReference)}&expectedStoreId=${encodeURIComponent(storeDetails._id)}`,
              )
            }
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A98F] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#008F7A]"
          >
            <ScanQrCode size={20} />
            Scan Store QR to Continue
          </button>
        )}

        {!storeLoading &&
          !storeError &&
          qrAuthorized &&
          !verificationModalOpen && (
            <button
              type="button"
              onClick={() => setVerificationModalOpen(true)}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00BFA5] to-[#00C99A] px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5"
            >
              <ShieldCheck size={19} />
              Login to Verify Pickup
            </button>
          )}

        {!token && !storeId && !bookingReference ? (
          <div className="mt-7 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            <AlertCircle className="mb-2 inline" size={18} /> Invalid pickup
            link. Please open the complete link shared with you.
          </div>
        ) : qrAuthorized && verificationModalOpen ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#142D46]/55 px-4 py-6 backdrop-blur-sm"
            onClick={() => setVerificationModalOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="pickup-verification-title"
              onClick={(event) => event.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#E7EDF1] bg-white p-6 shadow-2xl sm:p-8"
            >
              <button
                type="button"
                onClick={() => setVerificationModalOpen(false)}
                className="absolute right-5 top-5 rounded-lg px-3 py-1.5 text-sm font-semibold text-[#7B8798] transition hover:bg-[#F1F6F7] hover:text-[#142D46]"
              >
                Close
              </button>

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E4F7F3] text-[#00BFA5]">
                <ShieldCheck size={30} />
              </div>

              <div className="mt-4 text-center">
                <h1
                  id="pickup-verification-title"
                  className="text-2xl font-extrabold text-[#142D46]"
                >
                  Verify Your Pickup
                </h1>
                <p className="mt-2 text-sm leading-6 text-[#7B8798]">
                  {storeId && !token
                    ? "Enter your registered mobile number and the four-digit pickup PIN to find your booking."
                    : isCustomer
                      ? "Enter your registered mobile number and the four-digit pickup PIN to continue."
                      : "Enter the mobile number assigned by the customer and the four-digit pickup PIN to continue."}
                </p>
              </div>

              <form onSubmit={handleVerify} className="mt-7 space-y-5">
                <div>
                  <label
                    htmlFor="picker-phone"
                    className="mb-2 block text-sm font-semibold text-[#142D46]"
                  >
                    {isCustomer
                      ? "Customer Registered Mobile Number"
                      : storeId && !token
                        ? "Registered Customer / Assigned Picker Mobile Number"
                        : "Assigned Picker Mobile Number"}
                  </label>

                  <div className="flex overflow-hidden rounded-xl border border-[#E7EDF1] bg-[#F9FBFC] transition focus-within:border-[#00BFA5] focus-within:ring-2 focus-within:ring-[#00BFA5]/15">
                    <span className="flex items-center border-r border-[#E7EDF1] px-4 text-base font-semibold text-[#142D46]">
                      +91
                    </span>

                    <input
                      id="picker-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      maxLength={10}
                      value={pickerPhone}
                      onChange={(event) =>
                        setPickerPhone(
                          event.target.value.replace(/\D/g, "").slice(0, 10),
                        )
                      }
                      placeholder="Enter 10-digit mobile number"
                      required
                      className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-base text-[#142D46] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-3 block text-sm font-semibold text-[#142D46]">
                    Four-Digit Pickup PIN
                  </label>

                  <div className="grid grid-cols-4 gap-3">
                    {[0, 1, 2, 3].map((index) => (
                      <input
                        key={index}
                        ref={(element) => {
                          pinInputRefs.current[index] = element;
                        }}
                        type="password"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={1}
                        value={pin[index] || ""}
                        onChange={(event) => {
                          const digit = event.target.value
                            .replace(/\D/g, "")
                            .slice(-1);
                          const updated = pin.split("");
                          updated[index] = digit;
                          const nextPin = updated.join("").slice(0, 4);

                          setPin(nextPin);

                          if (digit && index < 3) {
                            pinInputRefs.current[index + 1]?.focus();
                          }
                        }}
                        onKeyDown={(event) => {
                          if (
                            event.key === "Backspace" &&
                            !pin[index] &&
                            index > 0
                          ) {
                            pinInputRefs.current[index - 1]?.focus();
                          }
                        }}
                        onPaste={(event) => {
                          event.preventDefault();
                          const pasted = event.clipboardData
                            .getData("text")
                            .replace(/\D/g, "")
                            .slice(0, 4);

                          if (pasted) {
                            setPin(pasted);
                            pinInputRefs.current[
                              Math.min(pasted.length, 3)
                            ]?.focus();
                          }
                        }}
                        aria-label={`PIN digit ${index + 1}`}
                        required
                        className="!h-14 !w-full !min-w-0 rounded-xl border-2 border-[#DCE7E9] bg-white text-center text-2xl font-bold text-[#142D46] outline-none transition focus:border-[#00BFA5] focus:bg-[#F0FBF9] focus:ring-2 focus:ring-[#00BFA5]/20"
                      />
                    ))}
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    <p>{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    pickerPhone.length !== 10 || pin.length !== 4 || loading
                  }
                  className="flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00BFA5] to-[#00C99A] px-5 py-3 font-bold text-white shadow-md shadow-[#00BFA5]/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <LoadingState size={32} />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={18} />
                      Verify & Continue
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        ) : null}

        <p className="mt-7 text-center text-xs text-[#9AA6B2]">
          NexonPod · Secure Pickup Verification
        </p>
      </section>

      {scheduleVisible && storeDetails && (
        <WeeklyScheduleModal
          storeName={storeDetails.name}
          weeklyTimings={storeDetails.weeklyTimings}
          onClose={() => setScheduleVisible(false)}
        />
      )}
    </main>
  );
}

export default function PickerVerificationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F8FA]">
          <LoadingState size={36} />
        </div>
      }
    >
      <PickerVerificationForm />
    </Suspense>
  );
}
