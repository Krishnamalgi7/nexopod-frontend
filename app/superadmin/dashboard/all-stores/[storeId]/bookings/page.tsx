"use client";

import { useParams } from "next/navigation";
import BookingHistory from "@/components/bookings/BookingHistory";

// Render the shared Booking History for the selected store.
export default function SuperAdminStoreBookingsPage() {
  const params = useParams<{ storeId: string }>();

  return (
    <BookingHistory
      role="superadmin"
      storeId={params.storeId}
    />
  );
}