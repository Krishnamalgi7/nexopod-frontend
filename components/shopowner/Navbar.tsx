"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Bell,
  LogOut,
  Moon,
  Sun,
  X,
  CalendarDays,
  Clock3,
  Inbox,
  AlertCircle,
} from "lucide-react";
import { useShopOwnerTheme } from "@/components/shopowner/ShopOwnerThemeProvider";
import { useShopOwnerAuthStore } from "@/stores/shopowner/authStore";
import {
  getShopOwnerNotifications,
  markAllShopOwnerNotificationsRead,
  type ShopOwnerNotification,
} from "@/services/shopowner/notificationService";
import useClickOutside from "@/hooks/common/useClickOutside";

export default function Navbar({ onLogout }: { onLogout: () => void }) {
  const router = useRouter();
  const { theme, toggleTheme } = useShopOwnerTheme();
  const token = useShopOwnerAuthStore((state) => state.token);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState<ShopOwnerNotification[]>(
    [],
  );
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [closingNotifications, setClosingNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  const fetchNotifications = useCallback(async () => {
    if (!token) return;

    try {
      const data = await getShopOwnerNotifications(token);
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
      setNotificationError("");
    } catch (error) {
      setNotificationError(
        error instanceof Error
          ? error.message
          : "Unable to load notifications.",
      );
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchNotifications();
    }
  }, [token, fetchNotifications]);

  useEffect(() => {
    const handleNewNotification = () => {
      fetchNotifications();
    };

    window.addEventListener("shopowner-notification", handleNewNotification);

    return () => {
      window.removeEventListener(
        "shopowner-notification",
        handleNewNotification,
      );
    };
  }, [fetchNotifications]);

  const openNotifications = async () => {
    if (isNotificationOpen) {
      await closeNotifications();
      return;
    }

    setIsNotificationOpen(true);
    setLoadingNotifications(true);
    await fetchNotifications();
    setLoadingNotifications(false);
  };

  const closeNotifications = async () => {
    if (closingNotifications) return;

    if (notifications.length === 0 || !token) {
      setIsNotificationOpen(false);
      return;
    }

    setClosingNotifications(true);

    try {
      await markAllShopOwnerNotificationsRead(token);
      setNotifications([]);
      setUnreadCount(0);
      setNotificationError("");
      setIsNotificationOpen(false);
    } catch (error) {
      setNotificationError(
        error instanceof Error
          ? error.message
          : "Unable to mark notifications as read.",
      );
    } finally {
      setClosingNotifications(false);
    }
  };

  const notificationRef = useClickOutside<HTMLDivElement>(() => {
    if (isNotificationOpen) {
      void closeNotifications();
    }
  });

  const handleViewBooking = async (bookingId: string) => {
    if (!token || closingNotifications) return;

    try {
      setClosingNotifications(true);
      await markAllShopOwnerNotificationsRead(token);
      setNotifications([]);
      setUnreadCount(0);
      setNotificationError("");
      setIsNotificationOpen(false);
      router.push(`/shopowner/bookings?bookingId=${bookingId}`);
    } catch (error) {
      setNotificationError(
        error instanceof Error
          ? error.message
          : "Unable to open booking details.",
      );
    } finally {
      setClosingNotifications(false);
    }
  };

  const formatDate = (date: string) => {
    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return "";

    return value.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  };

  const formatTime = (date: string) => {
    const value = new Date(date);

    if (Number.isNaN(value.getTime())) return "";

    return value.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <header className="sticky top-4 z-40 mx-auto mt-4 w-[calc(100%-2rem)] max-w-7xl rounded-full border border-(--border) bg-(--navbar) shadow-sm backdrop-blur-md">
      <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
        <Link
          href="/shopowner/dashboard"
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

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="relative" ref={notificationRef}>
            <button
              type="button"
              onClick={openNotifications}
              aria-label={`Notifications, ${unreadCount} unread`}
              aria-expanded={isNotificationOpen}
              className="relative flex h-10 w-10 items-center justify-center rounded-2xl text-(--text-primary) transition hover:bg-(--surface-secondary) hover:text-(--primary)"
            >
              <Bell size={21} strokeWidth={2} />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {isNotificationOpen && (
              <div className="fixed left-1/2 top-24 z-50 w-[calc(100vw-2rem)] max-w-[400px] -translate-x-1/2 overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-14 sm:w-[min(90vw,400px)] sm:translate-x-0">
                <div className="flex items-center justify-between border-b border-(--border) px-4 py-4">
                  <div>
                    <h2 className="font-bold text-(--text-primary)">
                      Notifications
                    </h2>
                    <p className="mt-0.5 text-xs text-(--text-secondary)">
                      {unreadCount} unread
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeNotifications}
                    disabled={closingNotifications}
                    aria-label="Close notifications"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-(--text-secondary) transition hover:bg-(--surface-secondary) disabled:opacity-50"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="max-h-[min(65vh,420px)] overflow-y-auto">
                  {notificationError && (
                    <div className="m-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                      <AlertCircle size={17} className="mt-0.5 shrink-0" />
                      <p>{notificationError}</p>
                    </div>
                  )}

                  {loadingNotifications ? (
                    <div className="flex justify-center py-10">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-(--primary) border-t-transparent" />
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="flex flex-col items-center px-5 py-10 text-center">
                      <Inbox
                        size={30}
                        className="mb-3 text-(--text-secondary)"
                      />
                      <p className="text-sm font-semibold text-(--text-primary)">
                        No unread notifications
                      </p>
                      <p className="mt-1 text-xs text-(--text-secondary)">
                        New booking updates will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-(--border)">
                      {notifications.map((notification) => (
                        <div
                          key={notification._id}
                          className="flex gap-3 px-4 py-4"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                            <Bell size={19} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-(--text-primary)">
                              {notification.title}
                            </p>

                            <p className="mt-1 text-sm leading-5 text-(--text-secondary)">
                              {notification.message}
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-(--text-secondary)">
                              <span className="flex items-center gap-1">
                                <CalendarDays size={13} />
                                {formatDate(notification.createdAt)}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock3 size={13} />
                                {formatTime(notification.createdAt)}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                handleViewBooking(notification.bookingId)
                              }
                              className="mt-3 text-sm font-bold text-(--primary) transition hover:underline"
                            >
                              View details
                            </button>
                          </div>

                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-(--primary)" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-(--border) px-4 py-3">
                  <button
                    type="button"
                    onClick={closeNotifications}
                    disabled={closingNotifications}
                    className="w-full rounded-xl bg-(--primary) px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-(--primary-hover) disabled:opacity-50"
                  >
                    {closingNotifications
                      ? "Marking as read..."
                      : "Close and mark as read"}
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            aria-pressed={theme === "dark"}
            className="relative flex h-9 w-[68px] shrink-0 items-center rounded-full bg-(--surface-secondary) p-1 transition-colors duration-300"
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
                theme === "dark" ? "translate-x-7" : "translate-x-0"
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onLogout}
            aria-label="Logout"
            className="flex items-center gap-2 rounded-2xl px-2 py-2 text-sm font-semibold text-red-500 transition hover:bg-red-50 sm:px-4"
          >
            <LogOut size={18} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
