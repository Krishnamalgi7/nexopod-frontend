"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ShieldCheck, CheckCircle2, AlertCircle } from "lucide-react";
import API_BASE_URL from "@/services/common/api";
import LoadingState from "@/components/common/LoadingState";

function PickerVerificationForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const storeId = searchParams.get("storeId") || "";
  const bookingReference = searchParams.get("bookingReference") || "";
  const isCustomer = Boolean(bookingReference);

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

      const response = await fetch(verificationUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(isCustomer
            ? { bookingReference, customerPhone: pickerPhone }
            : { pickerPhone }),
          pin,
          ...(storeId && !token && !isCustomer ? { storeId } : {}),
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
        ) : (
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
