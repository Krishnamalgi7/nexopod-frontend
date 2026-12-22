"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import PhoneChargingBookingForm from "@/components/bookings/PhoneChargingBookingForm";

function CustomerPhoneChargingBooking() {
  const searchParams = useSearchParams();
  const storeId = searchParams.get("storeId");

  return (
    <PhoneChargingBookingForm
      mode="customer"
      storeId={storeId}
    />
  );
}

export default function PhoneChargingBookingPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[60vh] items-center justify-center bg-(--background)">
          <p className="text-sm text-(--text-secondary)">
            Loading booking details...
          </p>
        </main>
      }
    >
      <CustomerPhoneChargingBooking />
    </Suspense>
  );
}