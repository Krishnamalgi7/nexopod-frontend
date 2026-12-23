"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  RefreshCw,
  ArrowLeft,
  ChevronDown,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import API_BASE_URL from "@/services/common/api";
import { useShopOwnerAuthStore } from "@/stores/shopowner/authStore";
// Super Admin authentication store.
import { useAuthStore } from "@/stores/superadmin/authStore";
import LoadingState from "@/components/common/LoadingState";
import SearchBar from "@/components/common/SearchBar";
import ImageWithFallback from "@/components/common/ImageWithFallback";
import useClickOutside from "@/hooks/common/useClickOutside";

interface Booking {
  _id: string;
  bookingReference?: string;
  service: "Phone Charging" | "Pick Me Later";
  startAt: string;
  endAt?: string;
  slotNumber?: number;
  durationMinutes?: number;
  phoneChargingAmount?: number;
  serviceEndAt?: string;
  status: "confirmed" | "completed" | "cancelled";

  customerId?: {
    _id: string;
    name: string;
  } | null;

  customerName?: string;
  customerPhone?: string;

  items?: {
    _id: string;
    name: string;
    collectionStatus?: "available" | "collected";
    collectedAt?: string | null;
    collectedByPickerSerialNumber?: number | null;
  }[];

  estimatedPayableAmount?: number;
  remainingItems?: number | null;
  remainingAmount?: number | null;
  itemPhotos?: {
    path: string;
    filename: string;
  }[];

  collections?: {
    collectorType: "picker" | "customer";
    pickerSerialNumber?: number | null;
    customerPhone?: string | null;
    itemIds: string[];
    itemCount: number;
    amount: number;
    collectedAt: string;
  }[];

  itemName?: string;
  itemQuantity?: number;

  assignPicker?: boolean;
  pickerName?: string;
  pickerPhone?: string;

  nextAction: {
    label: string;
    status: "in_progress" | "completed";
  } | null;

  pickers?: {
    serialNumber: number;
    pickerName: string;
    pickerPhone: string;
  }[];
}

type ServiceFilter = "all" | "Phone Charging" | "Pick Me Later";
type StatusFilter = "all" | "confirmed" | "completed";

// Shared Booking History component for Shop Owner and Super Admin.
interface BookingHistoryProps {
  role: "shopowner" | "superadmin";
  storeId?: string;
}

export default function BookingHistory({ role, storeId }: BookingHistoryProps) {
  const router = useRouter();
  // Shop Owner authentication.
  const shopOwnerToken = useShopOwnerAuthStore((state) => state.token);
  const setShopOwnerToken = useShopOwnerAuthStore((state) => state.setToken);
  const shopOwnerLogout = useShopOwnerAuthStore((state) => state.logout);

  // Super Admin authentication.
  const superAdminToken = useAuthStore((state) => state.token);
  const superAdminClearSession = useAuthStore((state) => state.clearSession);

  // Select the active role's token.
  const token = role === "shopowner" ? shopOwnerToken : superAdminToken;

  const [phoneBookings, setPhoneBookings] = useState<Booking[]>([]);
  const [pickMeLaterBookings, setPickMeLaterBookings] = useState<Booking[]>([]);
  const [selectedService, setSelectedService] = useState<ServiceFilter>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>("all");

  type DateFilter = "all" | "today" | "last7days" | "month" | "year";

  const getISTDate = () =>
    new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });

  const [selectedDateFilter, setSelectedDateFilter] =
    useState<DateFilter>("all");

  const [selectedDate, setSelectedDate] = useState(getISTDate());

  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(
    null,
  );
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);

  const dateDropdownRef = useClickOutside<HTMLDivElement>(() => {
    setIsDateDropdownOpen(false);
  });

  const statusDropdownRef = useClickOutside<HTMLDivElement>(() => {
    setIsStatusDropdownOpen(false);
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [updatingBookingId, setUpdatingBookingId] = useState("");
  const [error, setError] = useState("");
  const [isStoreActive, setIsStoreActive] = useState<boolean | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasNextPage, setHasNextPage] = useState(false);

  const loadedCursors = useRef<string[]>([]);

  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  const photoPreviewRef = useClickOutside<HTMLDivElement>(() => {
    setSelectedPhoto(null);
  });

  // Restore the Shop Owner token only when the active role is Shop Owner.
  useEffect(() => {
    if (role !== "shopowner") return;

    const savedToken = sessionStorage.getItem("shopOwnerToken");

    if (savedToken && !shopOwnerToken) {
      setShopOwnerToken(savedToken);
    } else if (!savedToken && !shopOwnerToken) {
      router.replace("/shopowner/login");
    }
  }, [role, shopOwnerToken, setShopOwnerToken, router]);

  // Clear the correct authentication session when the token expires.
  const handleUnauthorized = useCallback(() => {
    if (role === "shopowner") {
      shopOwnerLogout();
      router.replace("/shopowner/login");
    } else {
      superAdminClearSession();
      router.replace("/superadmin/login");
    }
  }, [role, shopOwnerLogout, superAdminClearSession, router]);

  // Fetch store activation status.
  useEffect(() => {
    // Only Shop Owner needs the store activation check.
    if (role !== "shopowner" || !token) return;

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
  }, [role, token, handleUnauthorized]);

  // Fetch bookings.
  const fetchBookings = useCallback(
    async (
      cursor: string | null = null,
      append = false,
      rememberCursor = false,
      service: ServiceFilter = selectedService,
      status: StatusFilter = selectedStatus,
      dateFilter: DateFilter = selectedDateFilter,
      date: string = selectedDate,
    ) => {
      // A Super Admin booking request requires a valid store ID.
      if (!token || (role === "superadmin" && !storeId)) return null;

      try {
        setError("");

        const cursorQuery = cursor
          ? `&cursor=${encodeURIComponent(cursor)}`
          : "";

        const searchQuery = searchTerm.trim()
          ? `&search=${encodeURIComponent(searchTerm.trim())}`
          : "";

        const dateQuery = `&dateFilter=${dateFilter}&date=${encodeURIComponent(date)}`;

        const response = await fetch(
          // Use the correct booking endpoint for the active role.
          `${
            role === "shopowner"
              ? `${API_BASE_URL}/api/shop-owners/bookings`
              : `${API_BASE_URL}/api/stores/${storeId}/bookings`
          }?limit=20&service=${encodeURIComponent(service)}&status=${encodeURIComponent(status)}${dateQuery}${searchQuery}${cursorQuery}`,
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

        // Only Shop Owner is redirected to the profile page on a 403 response.
        if (role === "shopowner" && response.status === 403) {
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
    // Recreate the fetch callback when role or store changes.
    [
      role,
      storeId,
      token,
      selectedService,
      selectedStatus,
      searchTerm,
      selectedDateFilter,
      selectedDate,
      handleUnauthorized,
      router,
    ],
  );

  // Initial fetch and filter changes.
  useEffect(() => {
    if (!token) return;

    setLoading(true);
    fetchBookings(null, false, false, selectedService, selectedStatus);
  }, [token, selectedService, selectedStatus, fetchBookings]);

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
        selectedStatus,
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

    // Booking status updates are available only to Shop Owners.
    if (role !== "shopowner" || !token) return;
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
    return "In Progress";
  };

  const handleDateNavigation = (direction: -1 | 1) => {
    if (selectedDateFilter === "last7days") return;

    if (direction === 1) {
      const currentDate = getISTDate();

      const currentPeriod =
        selectedDateFilter === "today"
          ? currentDate
          : selectedDateFilter === "month"
            ? currentDate.slice(0, 7)
            : currentDate.slice(0, 4);

      if (selectedDate >= currentPeriod) return;
    }

    const [year, month = 1, day = 1] = selectedDate.split("-").map(Number);

    let nextDate = "";

    if (selectedDateFilter === "today") {
      const date = new Date(Date.UTC(year, month - 1, day + direction));
      nextDate = date.toISOString().slice(0, 10);
    } else if (selectedDateFilter === "month") {
      const date = new Date(Date.UTC(year, month - 1 + direction, 1));
      nextDate = `${date.getUTCFullYear()}-${String(
        date.getUTCMonth() + 1,
      ).padStart(2, "0")}`;
    } else {
      nextDate = String(year + direction);
    }

    setSelectedDate(nextDate);
  };

  const getDateFilterLabel = () => {
    if (selectedDateFilter === "last7days") return "Past 7 Days";

    const [year, month, day] = selectedDate.split("-").map(Number);

    if (selectedDateFilter === "today") {
      return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(
        "en-IN",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        },
      );
    }

    if (selectedDateFilter === "month") {
      return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(
        "en-IN",
        {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        },
      );
    }

    return String(year);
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
            // Navigate to the correct dashboard based on the active role.
            onClick={() =>
              // Return each role to its original parent page.
              router.push(
                role === "shopowner"
                  ? "/shopowner/dashboard"
                  : "/superadmin/dashboard/all-stores",
              )
            }
            aria-label={
              role === "shopowner" ? "Back to Dashboard" : "Back to Store"
            }
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-(--border) bg-(--surface) text-(--primary) shadow-sm mt-6"
          >
            <ArrowLeft size={21} strokeWidth={2.2} />
          </button>

          <div className="min-w-0 mt-6">
            <h1 className="text-xl font-extrabold text-(--text-primary)">
              {role === "shopowner" ? "Bookings" : "Store Booking History"}
            </h1>
            {/* Keep the original description for each dashboard role. */}
            <p className="mt-1 text-sm text-(--text-secondary)">
              {role === "shopowner"
                ? "Manage your store bookings"
                : "View all bookings for this store"}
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

      {/* Booking Search and Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <SearchBar
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Search reference, customer, phone or service"
            iconSize={19}
            className="w-full"
            inputClassName="h-12 rounded-2xl border-(--border) bg-(--surface) py-3 pl-11 text-sm text-(--text-primary) focus:border-(--primary) focus:ring-(--primary)/10"
          />
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div ref={dateDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setIsDateDropdownOpen((current) => !current)}
              aria-expanded={isDateDropdownOpen}
              aria-haspopup="listbox"
              className="flex h-12 items-center gap-2 rounded-xl border border-(--border) bg-(--surface) px-3 text-sm font-semibold text-(--text-primary) shadow-sm transition hover:bg-(--surface-secondary)"
            >
              <CalendarDays size={18} className="text-(--primary)" />

              <span>
                {
                  {
                    all: "All Bookings",
                    today: "Today",
                    last7days: "Past 7 Days",
                    month: "Month",
                    year: "Year",
                  }[selectedDateFilter]
                }
              </span>

              <ChevronDown
                size={16}
                className={`transition-transform duration-200 ${
                  isDateDropdownOpen ? "rotate-180" : "rotate-0"
                }`}
              />
            </button>

            {isDateDropdownOpen && (
              <div
                role="listbox"
                aria-label="Filter bookings by date"
                className="absolute left-0 z-30 mt-2 w-44 overflow-hidden rounded-xl border border-(--border) bg-(--surface) p-1 shadow-lg"
              >
                {[
                  { label: "All Bookings", value: "all" },
                  { label: "Today", value: "today" },
                  { label: "Past 7 Days", value: "last7days" },
                  { label: "Month", value: "month" },
                  { label: "Year", value: "year" },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={selectedDateFilter === option.value}
                    onClick={() => {
                      const filter = option.value as DateFilter;

                      setSelectedDateFilter(filter);

                      if (filter === "today") {
                        setSelectedDate(getISTDate());
                      } else if (filter === "month") {
                        setSelectedDate(getISTDate().slice(0, 7));
                      } else if (filter === "year") {
                        setSelectedDate(getISTDate().slice(0, 4));
                      }

                      setIsDateDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition ${
                      selectedDateFilter === option.value
                        ? "bg-(--surface-secondary) font-bold text-(--primary)"
                        : "text-(--text-primary) hover:bg-(--surface-secondary)"
                    }`}
                  >
                    {option.label}

                    {selectedDateFilter === option.value && (
                      <span className="text-(--primary)">✓</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedDateFilter !== "all" &&
            selectedDateFilter !== "last7days" && (
              <div className="flex h-12 items-center gap-2 rounded-xl border border-(--border) bg-(--surface) px-2">
                <button
                  type="button"
                  onClick={() => handleDateNavigation(-1)}
                  aria-label="Previous period"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-(--text-secondary) transition hover:bg-(--surface-secondary)"
                >
                  <ChevronLeft size={19} />
                </button>

                <span className="min-w-28 text-center text-sm font-semibold text-(--text-primary)">
                  {getDateFilterLabel()}
                </span>

                <button
                  type="button"
                  onClick={() => handleDateNavigation(1)}
                  disabled={
                    selectedDate >=
                    (selectedDateFilter === "today"
                      ? getISTDate()
                      : selectedDateFilter === "month"
                        ? getISTDate().slice(0, 7)
                        : getISTDate().slice(0, 4))
                  }
                  aria-label="Next period"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-(--text-secondary) transition hover:bg-(--surface-secondary)"
                >
                  <ChevronRight size={19} />
                </button>
              </div>
            )}

          <div ref={statusDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setIsStatusDropdownOpen((current) => !current)}
              aria-expanded={isStatusDropdownOpen}
              aria-haspopup="listbox"
              className="flex h-12 items-center gap-2 rounded-xl border border-(--border) bg-(--surface) px-3 text-sm font-semibold text-(--text-primary) shadow-sm transition hover:bg-(--surface-secondary)"
            >
              <span>
                {selectedStatus === "all"
                  ? "All Status"
                  : selectedStatus === "confirmed"
                    ? "In Progress"
                    : "Completed"}
              </span>

              <ChevronDown
                size={16}
                className={`transition-transform duration-200 ${
                  isStatusDropdownOpen ? "rotate-180" : "rotate-0"
                }`}
              />
            </button>

            {isStatusDropdownOpen && (
              <div
                role="listbox"
                aria-label="Filter bookings by status"
                className="absolute right-0 z-30 mt-2 w-44 origin-top-right overflow-hidden rounded-xl border border-(--border) bg-(--surface) p-1 shadow-lg"
              >
                {[
                  { label: "All Status", value: "all" },
                  { label: "In Progress", value: "confirmed" },
                  { label: "Completed", value: "completed" },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={selectedStatus === option.value}
                    onClick={() => {
                      setSelectedStatus(option.value as StatusFilter);
                      setIsStatusDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition ${
                      selectedStatus === option.value
                        ? "bg-(--surface-secondary) font-bold text-(--primary)"
                        : "text-(--text-primary) hover:bg-(--surface-secondary)"
                    }`}
                  >
                    {option.label}

                    {selectedStatus === option.value && (
                      <span className="text-(--primary)">✓</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedStatus("all");
              setSelectedDateFilter("all");
              setSelectedDate(getISTDate());
              setIsDateDropdownOpen(false);
              setIsStatusDropdownOpen(false);
            }}
            disabled={selectedStatus === "all" && selectedDateFilter === "all"}
            aria-label="Reset all booking filters"
            title="Reset all filters"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-(--border) bg-(--surface) text-(--primary) transition hover:bg-(--surface-secondary) disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw size={17} />
          </button>
        </div>
      </div>

      {/* Show the activation notice only in the Shop Owner dashboard. */}
      {role === "shopowner" && isStoreActive === false && (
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
            <div className="hidden min-w-[1200px] grid-cols-[1.35fr_1fr_1.1fr_1.1fr_0.7fr_0.55fr_0.7fr_0.7fr_32px] items-center gap-3 rounded-xl border border-(--border) bg-(--surface-secondary) px-4 py-3 text-xs font-semibold text-(--text-secondary) md:grid">
              <span>Ref. & Service</span>
              <span>Customer</span>
              <span>Booking Date & Time</span>
              <span>Collection Date & Time</span>
              <span>Items / Slot</span>
              <span>Total</span>
              <span>Remaining</span>
              <span>Status</span>
              <span />
            </div>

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
                  className={`overflow-hidden rounded-2xl border bg-(--surface) shadow-sm transition-all duration-200 ${
                    expandedBookingId === booking._id
                      ? "border-(--primary) shadow-md"
                      : "border-(--border) hover:border-(--primary)/30"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedBookingId((current) =>
                        current === booking._id ? null : booking._id,
                      )
                    }
                    aria-expanded={expandedBookingId === booking._id}
                    className="flex w-full flex-col gap-3 p-4 text-left transition hover:bg-(--surface-secondary) md:hidden"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-(--text-primary)">
                          {booking.bookingReference || "Reference unavailable"}
                        </p>
                        <p className="mt-1 text-xs text-(--text-secondary)">
                          {booking.service}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle}`}
                      >
                        {getStatusLabel(booking.status)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-3 gap-y-3 border-t border-(--border) pt-3">
                      <div className="min-w-0">
                        <p className="text-xs text-(--text-secondary)">
                          Customer
                        </p>
                        <p className="mt-1 truncate text-sm font-semibold text-(--text-primary)">
                          {booking.customerName ||
                            booking.customerId?.name ||
                            "Customer"}
                        </p>
                        <p className="mt-1 truncate text-xs text-(--text-secondary)">
                          {booking.customerPhone || "Phone unavailable"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-(--text-secondary)">
                          Booking Date & Time
                        </p>
                        <p className="mt-1 text-sm text-(--text-primary)">
                          {formatBookingDate(booking.startAt)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-(--text-secondary)">
                          Items / Slot
                        </p>
                        <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                          {booking.service === "Phone Charging"
                            ? booking.slotNumber
                              ? `Slot ${booking.slotNumber}`
                              : "—"
                            : `${booking.items?.length || (booking.itemName ? 1 : 0)} items`}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-(--text-secondary)">
                          Collection Date & Time
                        </p>
                        <p className="mt-1 text-sm text-(--text-primary)">
                          {booking.service === "Pick Me Later" && booking.endAt
                            ? formatBookingDate(booking.endAt)
                            : "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-(--text-secondary)">
                          Amount
                        </p>
                        <p className="mt-1 text-sm font-extrabold text-(--primary)">
                          {booking.service === "Phone Charging"
                            ? booking.phoneChargingAmount != null
                              ? `₹${booking.phoneChargingAmount}`
                              : "—"
                            : booking.estimatedPayableAmount != null
                              ? `₹${booking.estimatedPayableAmount}`
                              : "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-(--text-secondary)">
                          Remaining Amount
                        </p>
                        <p className="mt-1 text-sm font-extrabold text-(--primary)">
                          {booking.service === "Pick Me Later" &&
                          booking.remainingAmount != null
                            ? `₹${booking.remainingAmount}`
                            : "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-(--text-secondary)">
                          Collection Method
                        </p>
                        <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                          {booking.assignPicker
                            ? "Assigned Picker"
                            : "Self Collection"}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-end border-t border-(--border) pt-2">
                      <ChevronDown
                        size={19}
                        className={`text-(--text-secondary) transition-transform duration-200 ${
                          expandedBookingId === booking._id
                            ? "rotate-180"
                            : "rotate-0"
                        }`}
                      />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedBookingId((current) =>
                        current === booking._id ? null : booking._id,
                      )
                    }
                    aria-expanded={expandedBookingId === booking._id}
                    className="hidden w-full min-w-[1200px] grid-cols-[1.35fr_1fr_1.1fr_1.1fr_0.7fr_0.55fr_0.7fr_0.7fr_32px] items-center gap-3 p-4 text-left transition hover:bg-(--surface-secondary) md:grid"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-(--text-primary)">
                        {booking.bookingReference || "Reference unavailable"}
                      </p>
                      <p className="mt-1 text-xs text-(--text-secondary)">
                        {booking.service}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-(--text-primary)">
                        {booking.customerName ||
                          booking.customerId?.name ||
                          "Customer"}
                      </p>
                      <p className="mt-1 text-xs text-(--text-secondary)">
                        {booking.customerPhone || "Phone unavailable"}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-(--text-primary)">
                        {formatBookingDate(booking.startAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-(--text-primary)">
                        {booking.service === "Pick Me Later" && booking.endAt
                          ? formatBookingDate(booking.endAt)
                          : "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-(--text-primary)">
                        {booking.service === "Phone Charging"
                          ? booking.slotNumber
                            ? `Slot ${booking.slotNumber}`
                            : "—"
                          : `${booking.items?.length || (booking.itemName ? 1 : 0)} items`}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm font-extrabold text-(--primary)">
                        {booking.service === "Phone Charging"
                          ? booking.phoneChargingAmount != null
                            ? `₹${booking.phoneChargingAmount}`
                            : "—"
                          : booking.estimatedPayableAmount != null
                            ? `₹${booking.estimatedPayableAmount}`
                            : "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm font-extrabold text-(--primary)">
                        {booking.service === "Pick Me Later" &&
                        booking.remainingAmount != null
                          ? `₹${booking.remainingAmount}`
                          : "—"}
                      </p>
                    </div>

                    <div>
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyle}`}
                      >
                        {getStatusLabel(booking.status)}
                      </span>
                    </div>

                    <ChevronDown
                      size={19}
                      className={`shrink-0 text-(--text-secondary) transition-transform duration-200 ${
                        expandedBookingId === booking._id
                          ? "rotate-180"
                          : "rotate-0"
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
                      expandedBookingId === booking._id
                        ? "grid-rows-[1fr]"
                        : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div
                        className={`border-t border-(--border) p-3 transition-opacity duration-200 sm:p-4 ${
                          expandedBookingId === booking._id
                            ? "opacity-100"
                            : "opacity-0"
                        }`}
                      >
                        {booking.service === "Phone Charging" && (
                          <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
                            {/* Booking Details */}
                            <div className="rounded-xl border border-(--border) bg-(--surface-secondary) p-4">
                              <h4 className="text-sm font-bold text-(--text-primary)">
                                Booking Details
                              </h4>

                              <div className="mt-4">
                                <p className="text-xs text-(--text-secondary)">
                                  BOOKING REFERENCE
                                </p>
                                <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                                  {booking.bookingReference || "Not available"}
                                </p>
                              </div>

                              <div className="mt-4">
                                <p className="text-xs text-(--text-secondary)">
                                  CUSTOMER
                                </p>
                                <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                                  {booking.customerName ||
                                    booking.customerId?.name ||
                                    "Customer"}
                                </p>
                              </div>
                            </div>

                            {/* Phone Charging Details */}
                            <div className="rounded-xl border border-(--border) bg-(--surface-secondary) p-4">
                              <h4 className="text-sm font-bold text-(--text-primary)">
                                Phone Charging Details
                              </h4>

                              <div className="mt-4 grid grid-cols-2 gap-4">
                                <div>
                                  <p className="text-xs text-(--text-secondary)">
                                    CHARGING SLOT
                                  </p>
                                  <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                                    {booking.slotNumber
                                      ? `Slot ${booking.slotNumber}`
                                      : "Not available"}
                                  </p>
                                </div>

                                <div>
                                  <p className="text-xs text-(--text-secondary)">
                                    DURATION
                                  </p>
                                  <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                                    {booking.durationMinutes
                                      ? `${booking.durationMinutes} minutes`
                                      : "Not available"}
                                  </p>
                                </div>

                                <div>
                                  <p className="text-xs text-(--text-secondary)">
                                    TOTAL AMOUNT
                                  </p>
                                  <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                                    {booking.phoneChargingAmount != null
                                      ? `₹${booking.phoneChargingAmount}`
                                      : "—"}
                                  </p>
                                </div>
                              </div>

                              <div className="mt-4">
                                <p className="text-xs text-(--text-secondary)">
                                  SERVICE END TIME
                                </p>
                                <p className="mt-1 text-sm font-semibold text-(--text-primary)">
                                  {booking.serviceEndAt
                                    ? formatBookingDate(booking.serviceEndAt)
                                    : "Not available"}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {booking.service === "Pick Me Later" && (
                          <div className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-[1fr_0.8fr_1.5fr]">
                            {/* Booking Details */}
                            <div className="rounded-xl border border-(--border) bg-(--surface-secondary) p-4">
                              <h4 className="text-sm font-bold text-(--text-primary)">
                                Booking Details
                              </h4>

                              <div className="mt-4 space-y-4">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-sm text-(--text-secondary)">
                                    Collection Method
                                  </p>
                                  <p className="text-sm font-semibold text-(--text-primary)">
                                    {booking.assignPicker
                                      ? "Assigned Picker"
                                      : "Customer Collection"}
                                  </p>
                                </div>

                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-sm text-(--text-secondary)">
                                    Total Amount
                                  </p>
                                  <p className="text-lg font-extrabold text-(--primary)">
                                    ₹{booking.estimatedPayableAmount ?? 0}
                                  </p>
                                </div>

                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-sm text-(--text-secondary)">
                                    Remaining Amount
                                  </p>
                                  <p className="text-lg font-extrabold text-(--primary)">
                                    ₹{booking.remainingAmount ?? 0}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Items */}
                            <div className="rounded-xl border border-(--border) bg-(--surface-secondary) p-3">
                              <h4 className="text-sm font-bold text-(--text-primary)">
                                Items (
                                {booking.items?.length ||
                                  (booking.itemName ? 1 : 0)}
                                )
                              </h4>

                              <div className="mt-4 space-y-1.5">
                                {(booking.items?.length
                                  ? booking.items
                                  : booking.itemName
                                    ? [{ name: booking.itemName }]
                                    : []
                                ).map((item, index) => (
                                  <p
                                    key={`${item.name}-${index}`}
                                    className="flex items-start gap-2 text-sm text-(--text-primary)"
                                  >
                                    <span className="text-(--primary)">•</span>
                                    {item.name}
                                  </p>
                                ))}

                                {!booking.items?.length &&
                                  !booking.itemName && (
                                    <p className="text-sm text-(--text-secondary)">
                                      No items available.
                                    </p>
                                  )}
                              </div>
                            </div>

                            {/* Uploaded Item Photos */}
                            <div className="rounded-xl border border-(--border) bg-(--surface-secondary) p-3">
                              <h4 className="text-sm font-bold text-(--text-primary)">
                                Uploaded Photos (
                                {booking.itemPhotos?.length || 0})
                              </h4>

                              {booking.itemPhotos?.length ? (
                                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                  {booking.itemPhotos.map((photo, index) => (
                                    <button
                                      key={`${photo.filename}-${index}`}
                                      type="button"
                                      onClick={() =>
                                        setSelectedPhoto(
                                          `${API_BASE_URL}${photo.path}`,
                                        )
                                      }
                                      className="overflow-hidden rounded-xl border border-(--border) text-left"
                                    >
                                      <ImageWithFallback
                                        src={`${API_BASE_URL}${photo.path}`}
                                        alt={`Uploaded item ${index + 1}`}
                                        className="h-28 w-full object-cover transition-transform hover:scale-105"
                                      />
                                    </button>
                                  ))}
                                </div>
                              ) : (
                                <p className="mt-3 text-sm text-(--text-secondary)">
                                  No photos uploaded.
                                </p>
                              )}
                            </div>

                            {/* Collection History */}
                            <div className="rounded-xl border border-(--border) bg-(--surface-secondary) p-3">
                              <h4 className="text-sm font-bold text-(--text-primary)">
                                Collection History (
                                {booking.collections?.length || 0})
                              </h4>

                              <div className="mt-3 space-y-3">
                                {(() => {
                                  const collections = booking.collections || [];

                                  const pendingItems = booking.items?.length
                                    ? booking.items.filter(
                                        (item) =>
                                          item.collectionStatus !== "collected",
                                      )
                                    : booking.itemName
                                      ? [{ name: booking.itemName }]
                                      : [];

                                  return (
                                    <>
                                      {collections.map((collection, index) => {
                                        const collectedItems = (
                                          booking.items || []
                                        ).filter((item) =>
                                          collection.itemIds.includes(item._id),
                                        );

                                        const collectionPicker =
                                          booking.pickers?.find(
                                            (picker) =>
                                              picker.serialNumber ===
                                              collection.pickerSerialNumber,
                                          );

                                        return (
                                          <div
                                            key={`${collection.collectedAt}-${index}`}
                                            className="flex items-start gap-3"
                                          >
                                            <div className="mt-1 flex shrink-0 flex-col items-center">
                                              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-(--primary) bg-(--primary) text-white">
                                                <span className="text-xs">
                                                  ✓
                                                </span>
                                              </span>

                                              {(index <
                                                collections.length - 1 ||
                                                pendingItems.length > 0) && (
                                                <span className="mt-1 h-6 w-px bg-(--border)" />
                                              )}
                                            </div>

                                            <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
                                              <div className="min-w-0">
                                                <p className="text-sm font-bold text-(--text-primary)">
                                                  Collection {index + 1}
                                                </p>

                                                <p className="mt-1 text-xs text-(--text-secondary)">
                                                  {collectedItems
                                                    .map((item) => item.name)
                                                    .join(", ") ||
                                                    "Items unavailable"}
                                                  {" · "}₹{collection.amount}
                                                  {" · "}
                                                  {formatBookingDate(
                                                    collection.collectedAt,
                                                  )}
                                                </p>
                                              </div>

                                              <div className="shrink-0 text-right">
                                                <p className="text-xs font-semibold text-(--text-primary)">
                                                  {collection.collectorType ===
                                                  "customer"
                                                    ? booking.customerName ||
                                                      "Customer"
                                                    : collectionPicker?.pickerName ||
                                                      "Picker"}
                                                </p>

                                                <p className="mt-1 text-xs text-(--text-secondary)">
                                                  {collection.collectorType ===
                                                  "customer"
                                                    ? collection.customerPhone ||
                                                      booking.customerPhone ||
                                                      "Mobile unavailable"
                                                    : collectionPicker?.pickerPhone ||
                                                      "Mobile unavailable"}
                                                </p>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}

                                      {pendingItems.length > 0 && (
                                        <div className="flex items-start gap-3">
                                          <div className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-(--primary) text-(--primary)">
                                            <span className="text-xs">◷</span>
                                          </div>

                                          <div className="min-w-0">
                                            <p className="text-sm font-bold text-(--text-primary)">
                                              Pending Collection
                                            </p>

                                            <p className="mt-1 text-xs text-(--text-secondary)">
                                              {pendingItems
                                                .map((item) => item.name)
                                                .join(", ")}
                                            </p>
                                          </div>
                                        </div>
                                      )}

                                      {collections.length === 0 &&
                                        pendingItems.length === 0 && (
                                          <p className="text-sm text-(--text-secondary)">
                                            No collection records available.
                                          </p>
                                        )}
                                    </>
                                  );
                                })()}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Show booking status actions only for Shop Owners. */}
                        {role === "shopowner" &&
                          booking.service !== "Pick Me Later" &&
                          action && (
                            <button
                              onClick={() =>
                                handleUpdateStatus(booking._id, action.status)
                              }
                              disabled={
                                isStoreActive !== true ||
                                Boolean(updatingBookingId)
                              }
                              className="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-(--primary) text-sm font-bold text-white transition hover:bg-(--primary-hover) disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {isUpdating ? (
                                <LoadingState size={32} />
                              ) : (
                                action.label
                              )}
                            </button>
                          )}
                      </div>
                    </div>
                  </div>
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

      {selectedPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div
            ref={photoPreviewRef}
            className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-(--surface) p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setSelectedPhoto(null)}
              aria-label="Close photo preview"
              className="absolute right-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-2xl text-white hover:bg-black"
            >
              ×
            </button>

            <ImageWithFallback
              src={selectedPhoto}
              alt="Uploaded item preview"
              className="max-h-[82vh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
