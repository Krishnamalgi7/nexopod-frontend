"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useShopOwnerAuthStore } from "@/stores/shopowner/authStore";
import BottomNavigation from "@/components/shopowner/BottomNavigation";
import Navbar from "@/components/shopowner/Navbar";
import ConfirmationModal from "@/components/common/ConfirmationModal";
import { ShopOwnerThemeProvider } from "@/components/shopowner/ShopOwnerThemeProvider";
import {
  connectShopOwnerSocket,
  disconnectShopOwnerSocket,
} from "@/services/shopowner/socket";

function ShopOwnerLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const token = useShopOwnerAuthStore((state) => state.token);
  const logout = useShopOwnerAuthStore((state) => state.logout);

  const [authReady, setAuthReady] = useState(false);

  // Protect all Shopowner pages before rendering their content.
  useEffect(() => {
    if (!token) {
      setAuthReady(false);
      router.replace("/shopowner/login");
      return;
    }

    setAuthReady(true);
  }, [token, router]);

  const isBookingsPage = pathname === "/shopowner/bookings";
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    if (pathname === "/shopowner/login" || !token) {
      return;
    }

    const socket = connectShopOwnerSocket(token);

    const handleNotification = () => {
      window.dispatchEvent(new Event("shopowner-notification"));
    };

    socket.on("new_booking", handleNotification);
    socket.on("booking_completed", handleNotification);
    socket.on("booking_cancelled", handleNotification);

    return () => {
      socket.off("new_booking", handleNotification);
      socket.off("booking_completed", handleNotification);
      socket.off("booking_cancelled", handleNotification);
      disconnectShopOwnerSocket();
    };
  }, [pathname, token]);

  if (pathname === "/shopowner/login") {
    return <>{children}</>;
  }

  if (!authReady || !token) {
    return null;
  }

  const handleLogout = () => {
    setLogoutConfirmOpen(true);
  };

  const confirmLogout = () => {
    logout();
    disconnectShopOwnerSocket();
    router.replace("/shopowner/login");
  };

  return (
    <div className="min-h-screen bg-(--background)">
      <Navbar onLogout={handleLogout} />

      <main
        className={`mx-auto min-h-[calc(100vh-150px)] w-full max-w-7xl px-4 sm:px-6 lg:px-10 ${
          isBookingsPage
            ? "pb-[calc(8rem+var(--safe-area-bottom))] pt-4 sm:pb-36 sm:pt-6"
            : "pb-[calc(7rem+var(--safe-area-bottom))] pt-6 sm:pt-8"
        }`}
      >
        {children}
      </main>

      <BottomNavigation />

      {logoutConfirmOpen && (
        <ConfirmationModal
          title="Confirm Logout"
          description="Are you sure you want to log out of your Shop Owner account?"
          confirmLabel="Yes, Logout"
          cancelLabel="Cancel"
          confirmVariant="danger"
          onConfirm={confirmLogout}
          onCancel={() => setLogoutConfirmOpen(false)}
        />
      )}
    </div>
  );
}

export default function ShopOwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (pathname === "/shopowner/login") {
    return <>{children}</>;
  }

  return (
    <ShopOwnerThemeProvider>
      <ShopOwnerLayoutContent>{children}</ShopOwnerLayoutContent>
    </ShopOwnerThemeProvider>
  );
}
