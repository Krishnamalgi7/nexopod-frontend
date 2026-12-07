"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";
import API_BASE_URL from "@/services/common/api";
import { useShopOwnerAuthStore } from "@/stores/shopowner/authStore";
import LoadingState from "@/components/common/LoadingState";
import SearchBar from "@/components/common/SearchBar";

interface Booking {
  _id: string;
  bookingReference?: string;
  service: "Phone Charging" | "Pick Me Later";
  startAt: string;
  endAt?: string;
  slotNumber?: number;
  durationMinutes?: number;
  serviceEndAt?: string;
  status: "confirmed" | "completed" | "cancelled";

  customerId?: {
    _id: string;
    name: string;
  } | null;

  customerName?: string;
  customerPhone?: string;

  items?: {
    name: string;
    quantity: number;
  }[];
  itemName?: string;
  itemQuantity?: number;

  assignPicker?: boolean;
  pickerName?: string;
  pickerPhone?: string;
  pickupPin?: string | null;
  pickerVerifiedAt?: string | null;

  nextAction: {
    label: string;
    status: "in_progress" | "completed";
  } | null;
}

type ServiceFilter = "all" | "Phone Charging" | "Pick Me Later";

export default function ShopOwnerBookingsPage() {
  const router = useRouter();
  const token = useShopOwnerAuthStore((state) => state.token);
  const setToken = useShopOwnerAuthStore((state) => state.setToken);
  const logout = useShopOwnerAuthStore((state) => state.logout);

  const [phoneBookings, setPhoneBookings] = useState<Booking[]>([]);
  const [pickMeLaterBookings, setPickMeLaterBookings] = useState<Booking[]>([]);
  const [selectedService, setSelectedService] = useState<ServiceFilter>("all");
  const [searchTerm, setSearchTerm] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [updatingBookingId, setUpdatingBookingId] = useState("");
  const [error, setError] = useState("");
  const [isStoreActive, setIsStoreActive] = useState<boolean | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasNextPage, setHasNextPage] = useState(false);

  const loadedCursors = useRef<string[]>([]);

  // Restore the Shop Owner token.
  useEffect(() => {
    const savedToken = localStorage.getItem("shopOwnerToken");

    if (savedToken && !token) {
      setToken(savedToken);
    } else if (!savedToken && !token) {
      router.replace("/shopowner/login");
    }
  }, [token, setToken, router]);

  // Handle expired authentication.
  const handleUnauthorized = useCallback(() => {
    logout();
    router.replace("/shopowner/login");
  }, [logout, router]);

  // Fetch store activation status.
  useEffect(() => {
    if (!token) return;

    const fetchStoreStatus = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/shop-owners/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const result = await response.json();

        if (response.status === 401) {
          handleUnauthorized();
          return;
        }

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to fetch store status.");
        }

        setIsStoreActive(result.data.store.isActive);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to fetch store status.",
        );
      }
    };

    fetchStoreStatus();
  }, [token, handleUnauthorized]);

  // Fetch bookings.
  const fetchBookings = useCallback(
    async (
      cursor: string | null = null,
      append = false,
      rememberCursor = false,
      service: ServiceFilter = selectedService,
    ) => {
      if (!token) return null;

      try {
        setError("");

        const cursorQuery = cursor
          ? `&cursor=${encodeURIComponent(cursor)}`
          : "";

        const searchQuery = searchTerm.trim()
          ? `&search=${encodeURIComponent(searchTerm.trim())}`
          : "";

        const response = await fetch(
          `${API_BASE_URL}/api/shop-owners/bookings?limit=20&service=${encodeURIComponent(service)}${searchQuery}${cursorQuery}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );

        const result = await response.json();

        if (response.status === 401) {
          handleUnauthorized();
          return null;
        }

        if (response.status === 403) {
          router.replace("/shopowner/profile");
          return null;
        }

        if (!response.ok) {
          throw new Error(result.message || "Unable to load bookings.");
        }

        const newPhoneBookings: Booking[] =
          result.data.phoneCharging?.bookings || [];

        const newPickMeLaterBookings: Booking[] =
          result.data.pickMeLater?.bookings || [];

        const mergeBookings = (previous: Booking[], incoming: Booking[]) => {
          if (!append) return incoming;

          const unique = new Map(
            previous.map((booking) => [booking._id, booking]),
          );

          incoming.forEach((booking) => unique.set(booking._id, booking));

          return Array.from(unique.values());
        };

        setPhoneBookings((previous) =>
          mergeBookings(previous, newPhoneBookings),
        );

        setPickMeLaterBookings((previous) =>
          mergeBookings(previous, newPickMeLaterBookings),
        );

        const responseNextCursor = result.data.pagination?.nextCursor || null;

        setNextCursor(responseNextCursor);
        setHasNextPage(result.data.pagination?.hasNextPage || false);

        if (!append) {
          loadedCursors.current = [];
        } else if (rememberCursor && cursor) {
          loadedCursors.current = [...loadedCursors.current, cursor];
        }

        return responseNextCursor;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to connect to server.",
        );
        return null;
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [token, selectedService, searchTerm, handleUnauthorized, router],
  );

  // Initial fetch and filter changes.
  useEffect(() => {
    if (!token) return;

    setLoading(true);
    fetchBookings(null, false, false, selectedService);
  }, [token, selectedService, fetchBookings]);

  // Reload all currently loaded pages.
  const refreshLoadedBookings = async () => {
    setRefreshing(true);

    const pagesToReload = loadedCursors.current.length + 1;
    let cursor: string | null = null;

    for (let page = 0; page < pagesToReload; page++) {
      const next = await fetchBookings(
        cursor,
        page > 0,
        page > 0,
        selectedService,
      );

      if (!next) break;
      cursor = next;
    }

    setRefreshing(false);
  };

  const handleLoadMore = () => {
    if (!hasNextPage || loadingMore || !nextCursor) return;

    setLoadingMore(true);
    fetchBookings(nextCursor, true, true);
  };

  const handleUpdateStatus = async (
    bookingId: string,
    status: "in_progress" | "completed",
  ) => {
    if (!token) return;

    try {
      setUpdatingBookingId(bookingId);
      setError("");

      const response = await fetch(
        `${API_BASE_URL}/api/shop-owners/bookings/${bookingId}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        },
      );

      const result = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Unable to update booking.");
      }

      await refreshLoadedBookings();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update booking.",
      );
    } finally {
      setUpdatingBookingId("");
    }
  };

  const formatBookingDate = (date: string) =>
    new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    });

  const getStatusLabel = (status: Booking["status"]) => {
    if (status === "cancelled") return "Cancelled";
    if (status === "completed") return "Completed";
    return "Confirmed";
  };

  const bookings =
    selectedService === "Phone Charging"
      ? phoneBookings
      : selectedService === "Pick Me Later"
        ? pickMeLaterBookings
        : [...phoneBookings, ...pickMeLaterBookings];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7 pb-8">
      {/* Page heading */}

      {/* Bookings Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/shopowner/dashboard")}
            aria-label="Back to Dashboard"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-(--border) bg-(--surface) text-(--primary) shadow-sm"
          >
            <ArrowLeft size={21} strokeWidth={2.2} />
          </button>

          <div className="min-w-0">
            <h1 className="text-xl font-extrabold text-(--text-primary)">
              Bookings
            </h1>
            <p className="mt-1 text-sm text-(--text-secondary)">
              Manage your store bookings
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={refreshLoadedBookings}
          disabled={refreshing || loading}
          aria-label="Refresh bookings"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-(--surface) text-(--primary) disabled:opacity-50"
        >
          <RefreshCw size={25} className={refreshing ? "animate-spin" : ""} />
        </button>
      </div>

      {/* Booking Search */}
      <SearchBar
        value={searchTerm}
        onChange={setSearchTerm}
        placeholder="Search reference, customer, phone or service"
        iconSize={19}
        className="w-full"
        inputClassName="h-12 rounded-2xl border-(--border) bg-(--surface) py-3 pl-11 text-sm text-(--text-primary) focus:border-(--primary) focus:ring-(--primary)/10"
      />

      {/* Store Inactive Notice */}
      {isStoreActive === false && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="font-bold text-amber-800">Store currently inactive</p>
          <p className="mt-1 text-sm text-amber-700">
            Booking status actions are disabled until your store is active.
          </p>
          <button
            onClick={() => router.push("/shopowner/profile")}
            className="mt-2 text-sm font-bold text-amber-800 underline"
          >
            Go to Profile
          </button>
        </div>
      )}

      {/* Service Filters */}
      <section className="rounded-full border border-(--border) bg-(--surface-secondary) p-1">
        <div className="grid grid-cols-3 gap-1">
          {(["all", "Phone Charging", "Pick Me Later"] as const).map(
            (service) => (
              <button
                key={service}
                onClick={() => setSelectedService(service)}
                className={`flex min-h-10 items-center justify-center rounded-full px-1 text-xs font-bold transition sm:text-sm ${
                  selectedService === service
                    ? "bg-(--primary) text-white shadow-sm"
                    : "text-(--text-secondary)"
                }`}
              >
                {service === "all" ? "All" : service}
              </button>
            ),
          )}
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{error}</p>
          <button
            onClick={() => fetchBookings()}
            className="mt-2 font-bold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Booking list */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold text-(--text-primary)">
              Customer Bookings
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center rounded-3xl border border-(--border) bg-(--surface)">
            <LoadingState size={110} />
          </div>
        ) : bookings.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center rounded-3xl border border-(--border) bg-(--surface) px-5 text-center shadow-sm">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-(--surface-secondary) text-(--primary)">
              <CalendarDays size={30} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-(--text-primary)">
              No bookings yet
            </h3>
            <p className="mt-2 max-w-sm text-sm text-(--text-secondary)">
              New customer bookings will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((booking, index) => {
              const action = booking.nextAction;
              const isUpdating = updatingBookingId === booking._id;

              const statusStyle =
                booking.status === "cancelled"
                  ? "bg-red-50 text-red-700"
                  : booking.status === "completed"
                    ? "bg-green-50 text-green-700"
                    : "bg-amber-50 text-amber-700";

              return (
                <article
                  key={booking._id}
                  className="rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm transition hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-(--text-primary)">
                        {booking.service}
                      </h3>

                      <p className="mt-1 text-sm text-(--text-secondary)">
                        {booking.customerName ||
                          booking.customerId?.name ||
                          "Customer"}
                      </p>

                      <p className="mt-1 text-xs font-semibold text-(--primary)">
                        Ref: {booking.bookingReference || "Not available"}
                      </p>

                      {booking.customerPhone && (
                        <p className="mt-1 text-sm font-medium text-(--text-secondary)">
                          {booking.customerPhone}
                        </p>
                      )}
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusStyle}`}
                    >
                      {getStatusLabel(booking.status)}
                    </span>
                  </div>

                  <div className="my-4 h-px bg-(--border)" />

                  <p className="text-xs font-medium text-[#94A3B8]">
                    BOOKING DATE & TIME
                  </p>

                  <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                    {formatBookingDate(booking.startAt)}
                  </p>

                  {booking.service === "Phone Charging" && (
                    <div className="mt-4 space-y-3 rounded-xl border border-(--border) bg-(--surface-secondary) p-4">
                      <h4 className="text-sm font-bold text-(--text-primary)">
                        Phone Charging Details
                      </h4>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs font-medium text-(--text-secondary)">
                            CHARGING SLOT
                          </p>
                          <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                            {booking.slotNumber
                              ? `Slot ${booking.slotNumber}`
                              : "Not available"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-(--text-secondary)">
                            DURATION
                          </p>
                          <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                            {booking.durationMinutes
                              ? `${booking.durationMinutes} minutes`
                              : "Not available"}
                          </p>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-(--text-secondary)">
                          SERVICE END TIME
                        </p>
                        <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                          {booking.serviceEndAt
                            ? formatBookingDate(booking.serviceEndAt)
                            : "Not available"}
                        </p>
                      </div>
                    </div>
                  )}

                  {booking.service === "Pick Me Later" && (
                    <div className="mt-4 space-y-3 rounded-xl border border-(--border) bg-(--surface-secondary) p-4">
                      <h4 className="text-sm font-bold text-(--text-primary)">
                        Pick Me Later Details
                      </h4>

                      <div>
                        <p className="text-xs font-medium text-(--text-secondary)">
                          COLLECTION DATE & TIME
                        </p>
                        <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                          {booking.endAt
                            ? formatBookingDate(booking.endAt)
                            : "Not available"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-(--text-secondary)">
                          ITEMS
                        </p>

                        <div className="mt-1 space-y-1">
                          {(booking.items?.length
                            ? booking.items
                            : booking.itemName
                              ? [
                                  {
                                    name: booking.itemName,
                                    quantity: booking.itemQuantity || 1,
                                  },
                                ]
                              : []
                          ).map((item, index) => (
                            <p
                              key={`${item.name}-${index}`}
                              className="text-sm font-semibold text-(--text-primary)"
                            >
                              {item.name} × {item.quantity}
                            </p>
                          ))}

                          {!booking.items?.length && !booking.itemName && (
                            <p className="text-sm font-semibold text-(--text-primary)">
                              Not available
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-(--text-secondary)">
                          COLLECTION METHOD
                        </p>
                        <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                          {booking.assignPicker
                            ? "Assigned Picker"
                            : "Customer Collection"}
                        </p>
                      </div>

                      {booking.assignPicker && (
                        <>
                          <div>
                            <p className="text-xs font-medium text-(--text-secondary)">
                              PICKER
                            </p>
                            <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                              {booking.pickerName || "Not available"}
                            </p>
                            <p className="text-sm text-(--text-secondary)">
                              {booking.pickerPhone || ""}
                            </p>
                          </div>

                          <div className="rounded-lg border border-dashed border-(--primary) bg-(--surface) p-3">
                            <p className="text-xs font-semibold text-(--text-secondary)">
                              PICKUP PIN
                            </p>
                            <p className="mt-1 text-xl font-extrabold tracking-[0.2em] text-(--primary)">
                              {booking.pickupPin || "Unavailable"}
                            </p>
                            <p className="mt-1 text-xs text-(--text-secondary)">
                              {booking.pickerVerifiedAt
                                ? "Picker verified"
                                : "Waiting for picker verification"}
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {booking.service === "Pick Me Later" ? (
                    <div className="mt-4 rounded-xl bg-(--surface-secondary) py-3 text-center">
                      <span className="text-sm font-semibold text-(--text-secondary)">
                        {booking.status === "cancelled"
                          ? "Booking cancelled"
                          : booking.status === "completed"
                            ? "Collection time reached"
                            : "Awaiting collection time"}
                      </span>
                    </div>
                  ) : action ? (
                    <button
                      onClick={() =>
                        handleUpdateStatus(booking._id, action.status)
                      }
                      disabled={
                        isStoreActive !== true || Boolean(updatingBookingId)
                      }
                      className="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-(--primary) text-sm font-bold text-white transition hover:bg-(--primary-hover) disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isUpdating ? <LoadingState size={32} /> : action.label}
                    </button>
                  ) : (
                    <div className="mt-4 rounded-xl bg-(--surface-secondary) py-3 text-center">
                      <span className="text-sm font-semibold text-(--text-secondary)">
                        {booking.status === "cancelled"
                          ? "Booking cancelled"
                          : "Booking successfulll"}
                      </span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {hasNextPage && !loading && (
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#B8EDE3] bg-white font-bold text-(--primary) transition hover:bg-[#E4F7F3] disabled:opacity-50"
          >
            {loadingMore ? (
              <>
                <LoadingState size={32} />
                Loading...
              </>
            ) : (
              "Load More Bookings"
            )}
          </button>
        )}
      </section>
    </div>
  );
}
