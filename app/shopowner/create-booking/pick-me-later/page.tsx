"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PickMeLaterBookingForm from "@/components/bookings/PickMeLaterBookingForm";
import { useShopOwnerAuthStore } from "@/stores/shopowner/authStore";

export default function ShopOwnerPickMeLaterBookingPage() {
  const router = useRouter();
  const { token } = useShopOwnerAuthStore();
  const [storeId, setStoreId] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      router.replace("/shopowner/login");
      return;
    }

    const fetchStore = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/shop-owners/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const result = await response.json();

        if (!response.ok || !result.success || !result.data?.store?._id) {
          throw new Error("Unable to load store details.");
        }

        setStoreId(result.data.store._id);
      } catch {
        router.replace("/shopowner/login");
      }
    };

    fetchStore();
  }, [token, router]);

  if (!token || !storeId) {
    return null;
  }

  return (
    <PickMeLaterBookingForm
      mode="shopowner"
      storeId={storeId}
      token={token}
    />
  );
}