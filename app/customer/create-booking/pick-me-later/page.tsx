"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import PickMeLaterBookingForm from "@/components/bookings/PickMeLaterBookingForm";

function CreateBookingContent() {
  const searchParams = useSearchParams();
  const storeId = searchParams.get("storeId");

  return (
    <PickMeLaterBookingForm
      mode="customer"
      storeId={storeId}
    />
  );
}

export default function CreateBookingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-(--background)">
          Loading booking details...
        </div>
      }
    >
      <CreateBookingContent />
    </Suspense>
  );
}