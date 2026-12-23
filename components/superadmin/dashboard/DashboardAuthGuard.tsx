"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  connectSuperAdminSocket,
  disconnectSuperAdminSocket,
} from "@/services/superadmin/socket";
import Navbar from "@/components/superadmin/dashboard/Navbar";
import { useAuthStore } from "@/stores/superadmin/authStore";

export default function DashboardAuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const isHydrated = useAuthStore((state) => state.isHydrated);
  const token = useAuthStore((state) => state.token);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const hydrateSession = useAuthStore((state) => state.hydrateSession);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.replace("/superadmin/login");
    }
  }, [isHydrated, isAuthenticated, router]);

  useEffect(() => {
    if (!isHydrated || !isAuthenticated || !token) {
      return;
    }

    const socket = connectSuperAdminSocket(token);

    socket.on("connect", () => {});

    socket.on("connect_error", () => {});

    socket.on("store_profile_change_requested", () => {
      window.dispatchEvent(new Event("store-profile-notification-refresh"));
    });

    return () => {
      socket.off("connect");
      socket.off("connect_error");
      socket.off("store_profile_change_requested");
      disconnectSuperAdminSocket();
    };
  }, [isHydrated, isAuthenticated, token]);

  if (!isHydrated || !isAuthenticated) {
    return null;
  }

  return (
    <>
      <Navbar />
      <div>{children}</div>
    </>
  );
}
