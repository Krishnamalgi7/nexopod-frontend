"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, Moon, Sun } from "lucide-react";
import { useShopOwnerAuthStore } from "@/stores/shopowner/authStore";
import BottomNavigation from "@/components/shopowner/BottomNavigation";
import Navbar from "@/components/shopowner/Navbar";
import { useState } from "react";
import ConfirmationModal from "@/components/common/ConfirmationModal";
import {
  ShopOwnerThemeProvider,
  useShopOwnerTheme,
} from "@/components/shopowner/ShopOwnerThemeProvider";

function ShopOwnerLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useShopOwnerTheme();
  const isBookingsPage = pathname === "/shopowner/bookings";
  const router = useRouter();
  const logout = useShopOwnerAuthStore((state) => state.logout);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  if (pathname === "/shopowner/login") {
    return <>{children}</>;
  }

  const handleLogout = () => {
    setLogoutConfirmOpen(true);
  };

  const confirmLogout = () => {
    logout();
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen bg-(--background)">
      {/* Top Web Header */}
            {/* Top Web Header */}
      {!isBookingsPage && <Navbar onLogout={handleLogout} />}

      {/* Main Dashboard Content */}
      <main
        className={`mx-auto min-h-[calc(100vh-150px)] w-full max-w-7xl px-4 sm:px-6 lg:px-10 ${
          isBookingsPage ? "pb-32 pt-4 sm:pb-36 sm:pt-6" : "pb-28 pt-6 sm:pt-8"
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
  return (
    <ShopOwnerThemeProvider>
      <ShopOwnerLayoutContent>{children}</ShopOwnerLayoutContent>
    </ShopOwnerThemeProvider>
  );
}