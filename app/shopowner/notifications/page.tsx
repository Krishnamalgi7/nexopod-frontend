
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CalendarDays,
  Clock3,
  RefreshCw,
  ArrowLeft,
  AlertCircle,
  Inbox,
} from "lucide-react";
import LoadingState from "@/components/common/LoadingState";
import { useShopOwnerAuthStore } from "@/stores/shopowner/authStore";
import {
  getShopOwnerNotifications,
  markShopOwnerNotificationRead,
  type ShopOwnerNotification,
} from "@/services/shopowner/notificationService";

const formatDate = (date: string) => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (date: string) => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "";
  }

  return parsedDate.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

export default function ShopOwnerNotificationsPage() {
  const router = useRouter();
  const token = useShopOwnerAuthStore((state) => state.token);
  const setToken = useShopOwnerAuthStore((state) => state.setToken);
  const logout = useShopOwnerAuthStore((state) => state.logout);

  const [notifications, setNotifications] = useState<
    ShopOwnerNotification[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [openingNotificationId, setOpeningNotificationId] = useState("");

  useEffect(() => {
    const savedToken = localStorage.getItem("shopOwnerToken");

    if (savedToken && !token) {
      setToken(savedToken);
    } else if (!savedToken && !token) {
      router.replace("/shopowner/login");
    }
  }, [token, setToken, router]);

  const handleUnauthorized = useCallback(() => {
    logout();
    router.replace("/shopowner/login");
  }, [logout, router]);

  const fetchNotifications = useCallback(
    async (showRefresh = false) => {
      if (!token) return;

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const data = await getShopOwnerNotifications(token);
        setNotifications(data.notifications || []);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load notifications.";

        if (
          message.toLowerCase().includes("unauthorized") ||
          message.toLowerCase().includes("token")
        ) {
          handleUnauthorized();
          return;
        }

        setError(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, handleUnauthorized],
  );

  useEffect(() => {
    if (token) {
      fetchNotifications();
    }
  }, [token, fetchNotifications]);

  useEffect(() => {
    const handleNewNotification = () => {
      fetchNotifications(true);
    };

    window.addEventListener(
      "shopowner-notification",
      handleNewNotification,
    );

    return () => {
      window.removeEventListener(
        "shopowner-notification",
        handleNewNotification,
      );
    };
  }, [fetchNotifications]);

  const handleNotificationClick = async (
    notification: ShopOwnerNotification,
  ) => {
    if (!token || openingNotificationId) return;

    setOpeningNotificationId(notification._id);

    try {
      await markShopOwnerNotificationRead(token, notification._id);

      setNotifications((previous) =>
        previous.filter((item) => item._id !== notification._id),
      );

      router.push("/shopowner/bookings");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to open this notification.",
      );
    } finally {
      setOpeningNotificationId("");
    }
  };

  return (
    <section className="mx-auto w-full max-w-4xl">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-(--border) bg-(--surface) text-(--text-primary) transition hover:bg-(--surface-secondary)"
          >
            <ArrowLeft size={19} />
          </button>

          <div>
            <h1 className="text-xl font-bold text-(--text-primary) sm:text-2xl">
              Notifications
            </h1>
            <p className="mt-1 text-sm text-(--text-secondary)">
              Stay updated on your store bookings
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchNotifications(true)}
          disabled={refreshing || loading}
          aria-label="Refresh notifications"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-(--border) bg-(--surface) text-(--text-primary) transition hover:bg-(--surface-secondary) disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={refreshing ? "animate-spin" : ""}
          />
        </button>
      </div>

      <div className="mb-5 flex items-center gap-2 rounded-2xl border border-(--border) bg-(--surface) px-4 py-3">
        <Bell size={18} className="text-(--primary)" />
        <p className="text-sm font-medium text-(--text-primary)">
          {notifications.length} unread{" "}
          {notifications.length === 1 ? "notification" : "notifications"}
        </p>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[250px] items-center justify-center">
          <LoadingState size={48} />
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-(--border) bg-(--surface) px-6 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-(--surface-secondary)">
            <Inbox size={30} className="text-(--text-secondary)" />
          </div>

          <h2 className="text-lg font-semibold text-(--text-primary)">
            You're all caught up!
          </h2>

          <p className="mt-2 max-w-sm text-sm leading-6 text-(--text-secondary)">
            New booking notifications will appear here when customers book
            services at your store.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <button
              key={notification._id}
              type="button"
              onClick={() => handleNotificationClick(notification)}
              disabled={openingNotificationId !== ""}
              className="flex w-full items-start gap-3 rounded-2xl border border-(--border) bg-(--surface) p-4 text-left transition hover:border-(--primary) hover:bg-(--surface-secondary) disabled:cursor-wait disabled:opacity-60 sm:gap-4 sm:p-5"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                <Bell size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-(--text-primary) sm:text-base">
                    {notification.title}
                  </h2>

                  {!notification.isRead && (
                    <span className="h-2 w-2 rounded-full bg-(--primary)" />
                  )}
                </div>

                <p className="mt-1 text-sm leading-6 text-(--text-secondary)">
                  {notification.message}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-(--text-secondary)">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays size={14} />
                    {formatDate(notification.createdAt)}
                  </span>

                  <span className="flex items-center gap-1.5">
                    <Clock3 size={14} />
                    {formatTime(notification.createdAt)}
                  </span>
                </div>
              </div>

              <span className="shrink-0 self-center text-xs font-semibold text-(--primary)">
                {openingNotificationId === notification._id
                  ? "Opening..."
                  : "View"}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
