"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ScanQrCode,
} from "lucide-react";
import API_BASE_URL from "@/services/common/api";
import LoadingState from "@/components/common/LoadingState";
import WeeklyScheduleModal from "@/components/common/WeeklyScheduleModal";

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
  const [scheduleVisible, setScheduleVisible] = useState(false);

  useEffect(() => {
    if (!storeDetails?._id) return;

    const authorizedToken = sessionStorage.getItem("storeQrAuthorizationToken");
    const authorizedStoreId = sessionStorage.getItem(
      "storeQrAuthorizedStoreId",
    );

    setQrAuthorized(
      Boolean(authorizedToken && authorizedStoreId === storeDetails._id),
    );
  }, [storeDetails]);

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
    } else {
      setStoreError("Invalid pickup link.");
      setStoreLoading(false);
    }
  }, [token, bookingReference]);

  const [pickerPhone, setPickerPhone] = useState("");
  const [pin, setPin] = useState("");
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
          storeId: storeDetails?._id || storeId,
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

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F8FA] px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-[#E7EDF1] bg-white p-6 shadow-lg sm:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E4F7F3] text-[#00BFA5]">
          <ShieldCheck size={34} />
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
            {storeDetails.image?.path ? (
              <img
                src={`${API_BASE_URL}${storeDetails.image.path}`}
                alt={storeDetails.name}
                className="h-48 w-full object-cover"
              />
            ) : (
              <div className="flex h-36 items-center justify-center bg-[#F1F6F7] text-sm text-[#7B8798]">
                Store image unavailable
              </div>
            )}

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
                    {storeDetails.images.map((image, index) => (
                      <img
                        key={`${image.path}-${index}`}
                        src={`${API_BASE_URL}${image.path}`}
                        alt={`${storeDetails.name} gallery ${index + 1}`}
                        className="h-24 w-32 shrink-0 rounded-xl border border-[#E7EDF1] object-cover"
                      />
                    ))}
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

        <div className="mt-5 text-center">
          <h1 className="text-2xl font-extrabold text-[#142D46]">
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

        {!token && !storeId && !bookingReference ? (
          <div className="mt-7 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            <AlertCircle className="mb-2 inline" size={18} /> Invalid pickup
            link. Please open the complete link shared with you.
          </div>
        ) : !qrAuthorized ? null : (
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
              <input
                id="picker-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={10}
                value={pickerPhone}
                onChange={(event) =>
                  setPickerPhone(
                    event.target.value.replace(/\D/g, "").slice(0, 10),
                  )
                }
                placeholder="Enter 10-digit mobile number"
                required
                className="w-full rounded-xl border border-[#E7EDF1] bg-[#F9FBFC] px-4 py-3.5 text-base text-[#142D46] outline-none transition focus:border-[#00BFA5] focus:ring-2 focus:ring-[#00BFA5]/15"
              />
            </div>

            <div>
              <label
                htmlFor="pickup-pin"
                className="mb-2 block text-sm font-semibold text-[#142D46]"
              >
                Four-Digit Pickup PIN
              </label>
              <input
                id="pickup-pin"
                type="password"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={4}
                value={pin}
                onChange={(event) =>
                  setPin(event.target.value.replace(/\D/g, "").slice(0, 4))
                }
                placeholder="Enter 4-digit PIN"
                required
                className="w-full rounded-xl border border-[#E7EDF1] bg-[#F9FBFC] px-4 py-4 text-center text-2xl font-bold tracking-[0.5em] text-[#142D46] outline-none transition focus:border-[#00BFA5] focus:ring-2 focus:ring-[#00BFA5]/15"
              />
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
        )}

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
