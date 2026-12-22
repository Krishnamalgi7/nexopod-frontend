"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PhoneChargingBookingForm from "@/components/bookings/PhoneChargingBookingForm";
import { useShopOwnerAuthStore } from "@/stores/shopowner/authStore";
import API_BASE_URL from "@/services/common/api";
import LoadingState from "@/components/common/LoadingState";

export default function ShopOwnerPhoneChargingBookingPage() {
  const router = useRouter();
  const token = useShopOwnerAuthStore((state) => state.token);

  const [storeId, setStoreId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      router.replace("/shopowner/login");
      return;
    }

    const fetchStore = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/shop-owners/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const result = await response.json();

        if (!response.ok || !result.success || !result.data?.store?._id) {
          throw new Error(result.message || "Unable to load store details.");
        }

        setStoreId(result.data.store._id);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load store details.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStore();
  }, [token, router]);

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <LoadingState size={120} />
      </main>
    );
  }

  if (error || !storeId) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center px-4">
        <p className="text-center text-sm text-red-600">
          {error || "Store details unavailable."}
        </p>
      </main>
    );
  }

  return (
    <PhoneChargingBookingForm
      mode="shopowner"
      storeId={storeId}
      token={token}
    />
  );
}
