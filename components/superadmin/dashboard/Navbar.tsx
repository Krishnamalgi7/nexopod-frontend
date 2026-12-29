"use client";

import useClickOutside from "@/hooks/common/useClickOutside";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/superadmin/authStore";
import ConfirmationModal from "@/components/common/ConfirmationModal";
import Link from "next/link";
import Image from "next/image";
import {
  Store,
  Plus,
  Zap,
  Clock3,
  UserRound,
  MapPinned,
  LayoutDashboard,
  LogOut,
  Bell,
  ClipboardList,
  Moon,
  Sun,
  Menu,
  X,
  LifeBuoy,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useSuperAdminTheme } from "@/components/superadmin/dashboard/SuperAdminThemeProvider";
import {
  getStoreProfileNotifications,
  markStoreProfileNotificationRead,
  type StoreProfileNotification,
} from "@/services/superadmin/notificationService";
import { getSupportStatus } from "@/services/common/supportService";

export default function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useSuperAdminTheme();
  const router = useRouter();

  const [profileOpen, setProfileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    StoreProfileNotification[]
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationLoading, setNotificationLoading] = useState(false);
    const [notificationError, setNotificationError] = useState("");
  const [supportEnabled, setSupportEnabled] = useState(false);

  useEffect(() => {
    let isMounted = true;

    getSupportStatus()
      .then((enabled) => {
        if (isMounted) setSupportEnabled(enabled);
      })
      .catch(() => {
        if (isMounted) setSupportEnabled(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const closeProfile = () => setProfileOpen(false);

  const profileRef = useClickOutside<HTMLDivElement>(closeProfile);
  const closeNotifications = async () => {
    setNotificationOpen(false);

    const unreadNotifications = notifications.filter(
      (notification) => !notification.isRead,
    );

    if (unreadNotifications.length === 0) return;

    const results = await Promise.allSettled(
      unreadNotifications.map((notification) =>
        markStoreProfileNotificationRead(notification._id),
      ),
    );

    const successfulIds = unreadNotifications
      .filter((_, index) => results[index].status === "fulfilled")
      .map((notification) => notification._id);

    if (successfulIds.length > 0) {
      setNotifications((current) =>
        current.filter(
          (notification) => !successfulIds.includes(notification._id),
        ),
      );

      setUnreadCount((current) => Math.max(0, current - successfulIds.length));
    }
  };

  const notificationRef = useClickOutside<HTMLDivElement>(() => {
    if (notificationOpen) {
      closeNotifications();
    }
  });

  useEffect(() => {
    let isMounted = true;

    const loadNotifications = async () => {
      setNotificationLoading(true);
      setNotificationError("");

      try {
        const result = await getStoreProfileNotifications();

        if (!isMounted) return;

        setNotifications(
          result.data.notifications
            .filter((notification) => !notification.isRead)
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
            ),
        );
        setUnreadCount(result.data.unreadCount);
      } catch (error) {
        if (!isMounted) return;

        setNotificationError(
          error instanceof Error
            ? error.message
            : "Unable to load notifications.",
        );
      } finally {
        if (isMounted) {
          setNotificationLoading(false);
        }
      }
    };

    const handleNewStoreProfileRequest = () => {
      loadNotifications();
    };

    window.addEventListener(
      "store-profile-notification-refresh",
      handleNewStoreProfileRequest,
    );

    loadNotifications();

    return () => {
      isMounted = false;

      window.removeEventListener(
        "store-profile-notification-refresh",
        handleNewStoreProfileRequest,
      );
    };
  }, []);

  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);

  const handleLogout = () => {
    setLogoutConfirmOpen(true);
  };

  const confirmLogout = () => {
    clearSession();
    window.location.href = "/";
  };

  const isAddStoreActive = pathname === "/superadmin/dashboard/add-store";
  const isStoresActive = pathname === "/superadmin/dashboard/stores";
  const isStoreRequestsActive = pathname.startsWith(
    "/superadmin/dashboard/store-requests",
  );

  return (
    <header className="relative z-10 w-full px-4 pt-4">
      <div className="mx-auto flex w-full max-w-7xl min-w-0 items-center justify-between gap-2 rounded-full border border-(--border) bg-(--navbar) px-2 py-2 shadow-[0_5px_25px_rgba(18,61,74,0.08)] backdrop-blur-md sm:gap-4 sm:px-6">
        {/* Brand */}
        <Link
          href="/superadmin/dashboard"
          className="flex min-w-0 shrink items-center"
        >
          <Image
            src="/landingpagelogo.png"
            alt="Nexopod Logo"
            width={180}
            height={70}
            priority
            className="h-auto w-[115px] object-contain sm:w-[160px]"
          />
        </Link>

        {/* Navigation */}
        <nav className="hidden items-center gap-1 overflow-x-auto md:flex">
          <Link
            href="/superadmin/dashboard"
            className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-2.5 text-sm font-medium transition ${
              pathname === "/superadmin/dashboard"
                ? "bg-(--primary) text-white"
                : "text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--primary-hover)"
            }`}
          >
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </Link>

          <Link
            href="/superadmin/dashboard/all-stores"
            className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-2.5 text-sm font-medium transition ${
              pathname.startsWith("/superadmin/dashboard/all-stores")
                ? "bg-(--primary) text-white"
                : "text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--primary-hover)"
            }`}
          >
            <Store size={17} />
            <span>All Stores</span>
          </Link>

          <Link
            href="/superadmin/dashboard/add-store"
            className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-2.5 text-sm font-medium transition ${
              isAddStoreActive
                ? "bg-(--primary) text-white"
                : "text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--primary-hover)"
            }`}
          >
            <Plus size={17} />
            <span>Add Store</span>
          </Link>

                    <Link
            href="/superadmin/dashboard/stores"
            className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-2.5 text-sm font-medium transition ${
              isStoresActive
                ? "bg-(--primary) text-white"
                : "text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--primary-hover)"
            }`}
          >
            <MapPinned size={17} />
            <span>Edit Stores</span>
          </Link>

          {supportEnabled && (
            <Link
              href="/superadmin/dashboard/support"
              className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-2.5 text-sm font-medium transition ${
                pathname.startsWith("/superadmin/dashboard/support")
                  ? "bg-(--primary) text-white"
                  : "text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--primary-hover)"
              }`}
            >
              <LifeBuoy size={17} />
              <span>Support</span>
            </Link>
          )}

          {/* <Link
            href="/superadmin/dashboard/store-requests"
            className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-2.5 text-sm font-medium transition ${
              isStoreRequestsActive
                ? "bg-(--primary) text-white"
                : "text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--primary-hover)"
            }`}
          >
            <ClipboardList size={17} />
            <span>Review Requests</span>
          </Link> */}
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            aria-pressed={theme === "dark"}
            className={`relative flex h-9 w-[58px] shrink-0 items-center rounded-full p-1 transition-colors duration-300 sm:w-[68px] ${
              theme === "dark" ? "bg-(--border)" : "bg-(--surface-secondary)"
            }`}
          >
            <Sun
              size={16}
              className={`absolute left-2.5 transition-colors ${
                theme === "light"
                  ? "text-(--primary)"
                  : "text-(--text-secondary)"
              }`}
            />

            <Moon
              size={16}
              className={`absolute right-2.5 transition-colors ${
                theme === "dark"
                  ? "text-(--primary)"
                  : "text-(--text-secondary)"
              }`}
            />

            <span
              className={`absolute left-1 top-1 h-7 w-7 rounded-full bg-(--surface) shadow-md transition-transform duration-300 ${
                theme === "dark"
                  ? "translate-x-5"
                  : "translate-x-0 sm:translate-x-0"
              }`}
            />
          </button>

          {/* Store Profile Notifications */}
          <div className="relative" ref={notificationRef}>
            <button
              type="button"
              onClick={() => {
                if (notificationOpen) {
                  closeNotifications();
                  return;
                }

                setNotificationOpen(true);
              }}
              className="relative flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-(--surface) text-(--primary) transition hover:bg-(--surface-secondary)"
              aria-label="Notifications"
              aria-expanded={notificationOpen}
            >
              <Bell size={21} strokeWidth={1.9} />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-(--surface) bg-[#a3d900] px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {notificationOpen && (
              <div className="fixed left-1/2 top-[130px] z-50 w-[calc(100vw-2rem)] max-w-[350px] -translate-x-1/2 overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-[0_12px_40px_rgba(18,61,74,0.16)] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-3 sm:w-[350px] sm:translate-x-0">
                <div className="flex items-center justify-between border-b border-(--border) px-4 py-3">
                  <div>
                    <h3 className="text-sm font-bold text-(--text-primary)">
                      Notifications
                    </h3>
                    <p className="text-xs text-(--text-secondary)">
                      Store profile update requests
                    </p>
                  </div>

                  {unreadCount > 0 && (
                    <span className="rounded-full bg-(--surface-secondary) px-2.5 py-1 text-xs font-semibold text-(--primary)">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                <div className="max-h-[380px] overflow-y-auto">
                  {notificationLoading ? (
                    <p className="px-4 py-8 text-center text-sm text-(--text-secondary)">
                      Loading notifications...
                    </p>
                  ) : notificationError ? (
                    <p className="px-4 py-8 text-center text-sm text-red-500">
                      {notificationError}
                    </p>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                      <Bell
                        size={26}
                        className="mx-auto mb-2 text-(--text-secondary)"
                      />
                      <p className="text-sm font-medium text-(--text-primary)">
                        You're all caught up
                      </p>
                      <p className="mt-1 text-xs text-(--text-secondary)">
                        New store requests will appear here.
                      </p>
                    </div>
                  ) : (
                    notifications.map((notification) => (
                      <div
                        key={notification._id}
                        className={`border-b border-(--border) px-4 py-3 transition hover:bg-(--surface-secondary) ${
                          !notification.isRead ? "bg-(--surface-secondary)" : ""
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {!notification.isRead && (
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-(--primary)" />
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-(--text-primary)">
                              {notification.title}
                            </p>

                            <p className="mt-1 text-xs leading-5 text-(--text-secondary)">
                              {notification.message}
                            </p>

                            <p className="mt-1 text-[11px] text-(--text-secondary)">
                              {new Date(
                                notification.createdAt,
                              ).toLocaleString()}
                            </p>

                            <button
                              type="button"
                              onClick={() => {
                                closeNotifications();

                                router.push(
                                  `/superadmin/dashboard/stores/review/${notification.requestId}`,
                                );
                              }}
                              className="mt-2 text-xs font-semibold text-(--primary) hover:text-(--primary-hover)"
                            >
                              View Store →
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-(--border) px-4 py-3">
                  <button
                    type="button"
                    onClick={() => {
                      closeNotifications();
                      router.push("/superadmin/dashboard/store-requests");
                    }}
                    className="w-1/2 rounded-3xl bg-(--surface-secondary) px-4 py-2.5 text-sm font-semibold text-(--primary) transition hover:bg-(--surface-secondary)"
                  >
                    All Requests
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-(--surface) text-(--primary) transition hover:bg-(--surface-secondary) md:hidden"
          >
            <Menu size={22} />
          </button>

          {/* Profile */}
          <div ref={profileRef} className="relative shrink-0">
            <button
              type="button"
              aria-label="Profile"
              aria-expanded={profileOpen}
              onClick={() => setProfileOpen((open) => !open)}
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-(--border) text-(--primary) transition hover:bg-(--surface-secondary)"
            >
              <UserRound size={19} />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-14 z-50 w-40 rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-xl">
                <div className="mb-3">
                  <p className="font-semibold text-(--text-primary)">
                    {user?.name || "Store Creator"}
                  </p>

                  <p className="mt-1 text-sm text-(--text-secondary)">
                    {user?.phone || "Phone number unavailable"}
                  </p>
                </div>

                <div className="border-t border-(--border) pt-3">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <LogOut size={17} />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Side Menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />

          <aside className="absolute right-0 top-0 flex h-full w-[280px] max-w-[85vw] flex-col border-l border-(--border) bg-(--surface) shadow-2xl">
            <div className="flex items-center justify-between border-b border-(--border) p-5">
              <h2 className="text-lg font-bold text-(--text-primary)">Menu</h2>

              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-(--surface-secondary) text-(--text-primary)"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="flex flex-col gap-2 p-4">
              <Link
                href="/superadmin/dashboard"
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                  pathname === "/superadmin/dashboard"
                    ? "bg-(--primary) text-white"
                    : "text-(--text-primary) hover:bg-(--surface-secondary)"
                }`}
              >
                <LayoutDashboard size={19} />
                Dashboard
              </Link>

              <Link
                href="/superadmin/dashboard/all-stores"
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                  pathname === "/superadmin/dashboard/all-stores"
                    ? "bg-(--primary) text-white"
                    : "text-(--text-primary) hover:bg-(--surface-secondary)"
                }`}
              >
                <Plus size={19} />
                All Store
              </Link>

              <Link
                href="/superadmin/dashboard/add-store"
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                  pathname === "/superadmin/dashboard/add-store"
                    ? "bg-(--primary) text-white"
                    : "text-(--text-primary) hover:bg-(--surface-secondary)"
                }`}
              >
                <MapPinned size={19} />
                Add Stores
              </Link>

                            <Link
                href="/superadmin/dashboard/stores"
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                  pathname === "/superadmin/dashboard/stores"
                    ? "bg-(--primary) text-white"
                    : "text-(--text-primary) hover:bg-(--surface-secondary)"
                }`}
              >
                <MapPinned size={19} />
                Edit Stores
              </Link>

              {supportEnabled && (
                <Link
                  href="/superadmin/dashboard/support"
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                    pathname.startsWith("/superadmin/dashboard/support")
                      ? "bg-(--primary) text-white"
                      : "text-(--text-primary) hover:bg-(--surface-secondary)"
                  }`}
                >
                  <LifeBuoy size={19} />
                  Support
                </Link>
              )}

              {/* <Link
                href="/superadmin/dashboard/store-requests"
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                  isStoreRequestsActive
                    ? "bg-(--primary) text-white"
                    : "text-(--text-primary) hover:bg-(--surface-secondary)"
                }`}
              >
                <ClipboardList size={19} />
                Review Requests
              </Link> */}
            </nav>
          </aside>
        </div>
      )}

      {logoutConfirmOpen && (
        <ConfirmationModal
          title="Confirm Logout"
          description="Are you sure you want to log out of your Super Admin account?"
          confirmLabel="Yes, Logout"
          cancelLabel="Cancel"
          confirmVariant="danger"
          onConfirm={confirmLogout}
          onCancel={() => setLogoutConfirmOpen(false)}
        />
      )}
    </header>
  );
}
