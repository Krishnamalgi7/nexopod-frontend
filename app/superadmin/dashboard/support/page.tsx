"use client";

import { useCallback, useEffect, useState } from "react";
import {
  LifeBuoy,
  CalendarDays,
  Clock3,
  Mail,
  Phone,
  UserRound,
  Image as ImageIcon,
  ChevronDown,
  RefreshCw,
  AlertCircle,
  X,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";

import API_BASE_URL from "@/services/common/api";
import {
  getSupportRequests,
  type SupportRequest,
  type SupportDateFilter,
} from "@/services/superadmin/supportService";
import LoadingState from "@/components/common/LoadingState";
import SearchBar from "@/components/common/SearchBar";
import useClickOutside from "@/hooks/common/useClickOutside";

const DATE_FILTERS: {
  label: string;
  value: SupportDateFilter;
}[] = [
  { label: "All time", value: "all" },
  { label: "Today", value: "today" },
  { label: "Last 7 days", value: "last7days" },
  { label: "This month", value: "month" },
  { label: "This year", value: "year" },
];

const getImageUrl = (path: string) =>
  path.startsWith("http") ? path : `${API_BASE_URL}${path}`;

const formatDate = (date: string) =>
  new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function SupportRequestsPage() {
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<SupportRequest | null>(
    null,
  );

  const [dateFilter, setDateFilter] = useState<SupportDateFilter>("all");

  const getTodayIST = () =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

  const [selectedDate, setSelectedDate] = useState(() => getTodayIST());
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const dateDropdownRef = useClickOutside<HTMLDivElement>(() =>
    setDateDropdownOpen(false),
  );
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const [hasNextPage, setHasNextPage] = useState(false);
  const [totalRequests, setTotalRequests] = useState(0);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);

    return () => window.clearTimeout(timer);
  }, [search]);

  const fetchRequests = useCallback(
    async (cursor: string | null = null, append = false) => {
      try {
        setError("");

        const result = await getSupportRequests({
          dateFilter,
          search: debouncedSearch,
          date:
            dateFilter === "today"
              ? selectedDate
              : dateFilter === "month"
                ? selectedDate.slice(0, 7)
                : dateFilter === "year"
                  ? selectedDate.slice(0, 4)
                  : undefined,
          cursor,
          limit: 20,
        });

        setRequests((current) =>
          append
            ? [
                ...current,
                ...result.data.requests.filter(
                  (request) =>
                    !current.some((item) => item._id === request._id),
                ),
              ]
            : result.data.requests,
        );

        setTotalRequests(result.data.totalRequests);
        setNextCursor(result.data.pagination.nextCursor);
        setHasNextPage(result.data.pagination.hasNextPage);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load Support requests.",
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    },
    [dateFilter, debouncedSearch, selectedDate],
  );

  useEffect(() => {
    setLoading(true);
    setRequests([]);
    setNextCursor(null);
    setHasNextPage(false);
    fetchRequests(null, false);
  }, [fetchRequests]);

  const handleLoadMore = () => {
    if (!nextCursor || !hasNextPage || loadingMore) return;

    setLoadingMore(true);
    fetchRequests(nextCursor, true);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchRequests(null, false);
  };

  const handleDateNavigation = (direction: -1 | 1) => {
    if (dateFilter === "month") {
      const [year, month] = selectedDate.slice(0, 7).split("-").map(Number);
      const date = new Date(Date.UTC(year, month - 1 + direction, 1));

      setSelectedDate(
        `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`,
      );
      return;
    }

    if (dateFilter === "year") {
      const year = Number(selectedDate.slice(0, 4)) + direction;
      setSelectedDate(`${year}-01-01`);
    }
  };

  const getDateFilterLabel = () => {
    if (dateFilter === "month") {
      const [year, month] = selectedDate.slice(0, 7).split("-").map(Number);

      return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(
        "en-IN",
        {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        },
      );
    }

    if (dateFilter === "year") {
      return selectedDate.slice(0, 4);
    }

    return "";
  };

  return (
    <main className="min-h-screen bg-(--background) px-4 py-8 text-(--text-primary) sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Heading */}
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-(--primary)">
              <LifeBuoy size={20} />
              <span className="text-sm font-semibold">Customer Management</span>
            </div>

            <h1 className="text-2xl font-bold sm:text-3xl">Support Requests</h1>

            <p className="mt-2 text-sm text-(--text-secondary)">
              View and manage support requests submitted by customers.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-(--border) bg-(--surface) px-4 py-2.5 text-sm font-semibold text-(--text-primary) transition hover:bg-(--surface-secondary) disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Summary and filters */}
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex shrink-0 items-center justify-between rounded-xl border border-(--border) bg-(--surface) px-4 py-2.5 lg:min-w-40">
            <div>
              <p className="text-xs font-medium text-(--text-secondary)">
                Total requests
              </p>
              <p className="text-xl font-bold tabular-nums">{totalRequests}</p>
            </div>
            <LifeBuoy size={19} className="text-(--primary)" />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row">
            <SearchBar
              value={search}
              onChange={setSearch}
              onClear={() => setSearch("")}
              placeholder="Search name, phone or email..."
              inputType="text"
              className="w-full min-w-0 flex-1"
              inputClassName="rounded-xl border-(--border) py-2.5 text-sm text-(--text-primary) placeholder:text-(--text-secondary) focus:border-(--primary) focus:ring-(--primary)/10"
            />

            <div
              ref={dateDropdownRef}
              className="relative z-20 w-full shrink-0 sm:w-48"
            >
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={dateDropdownOpen}
                onClick={() => setDateDropdownOpen((current) => !current)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-(--surface) px-3 py-2.5 text-sm font-medium text-(--text-primary) outline-none transition ${
                  dateDropdownOpen
                    ? "border-(--primary)"
                    : "border-(--border) hover:border-(--primary)"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <CalendarDays
                    size={16}
                    className="shrink-0 text-(--text-secondary)"
                  />
                  <span className="truncate">
                    {DATE_FILTERS.find((filter) => filter.value === dateFilter)
                      ?.label ?? "All time"}
                  </span>
                </span>

                <ChevronDown
                  size={15}
                  className={`shrink-0 text-(--text-secondary) transition-transform ${
                    dateDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {dateDropdownOpen && (
                <div
                  role="listbox"
                  aria-label="Filter requests by date"
                  className="absolute left-0 right-0 top-full z-50 mt-2 max-h-60 overflow-y-auto rounded-xl border border-(--border) bg-(--surface) p-1.5 shadow-xl"
                >
                  {DATE_FILTERS.map((filter) => {
                    const isSelected = dateFilter === filter.value;

                    return (
                      <button
                        key={filter.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setDateFilter(filter.value);
                          setDateDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition ${
                          isSelected
                            ? "bg-(--surface-secondary) font-semibold text-(--primary)"
                            : "text-(--text-primary) hover:bg-(--surface-secondary)"
                        }`}
                      >
                        {filter.label}

                        {isSelected && (
                          <span className="text-xs font-semibold">
                            Selected
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {(dateFilter === "month" || dateFilter === "year") && (
              <div className="flex w-full shrink-0 items-center justify-between gap-2 rounded-xl border border-(--border) bg-(--surface) px-2 py-1.5 sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleDateNavigation(-1)}
                  aria-label={
                    dateFilter === "month" ? "Previous month" : "Previous year"
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-(--text-secondary) transition hover:bg-(--surface-secondary) hover:text-(--primary)"
                >
                  <ChevronLeft size={18} />
                </button>

                <span className="min-w-28 text-center text-sm font-semibold text-(--text-primary)">
                  {getDateFilterLabel()}
                </span>

                <button
                  type="button"
                  onClick={() => handleDateNavigation(1)}
                  disabled={
                    dateFilter === "month"
                      ? selectedDate.slice(0, 7) >= getTodayIST().slice(0, 7)
                      : selectedDate.slice(0, 4) >= getTodayIST().slice(0, 4)
                  }
                  aria-label={
                    dateFilter === "month" ? "Next month" : "Next year"
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-(--text-secondary) transition hover:bg-(--surface-secondary) hover:text-(--primary) disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDebouncedSearch("");
                setDateFilter("all");
                setDateDropdownOpen(false);
              }}
              disabled={!search && dateFilter === "all"}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-(--border) bg-(--surface) px-4 py-2.5 text-sm font-semibold text-(--text-secondary) transition hover:border-(--primary) hover:bg-(--surface-secondary) hover:text-(--primary) disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        {/* Requests */}
        <section className="overflow-hidden rounded-xl border border-(--border) bg-(--surface) shadow-sm">
          <div className="flex items-center justify-between border-b border-(--border) px-4 py-3">
            <h2 className="font-bold">Customer requests</h2>
            <span className="text-xs text-(--text-secondary)">
              {requests.length} loaded
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center">
              <LoadingState size={70} />
            </div>
          ) : error ? (
            <div className="px-5 py-16 text-center">
              <AlertCircle size={32} className="mx-auto text-red-500" />
              <p className="mt-3 text-sm font-semibold text-(--text-primary)">
                {error}
              </p>
              <button
                type="button"
                onClick={handleRefresh}
                className="mt-4 rounded-xl bg-(--primary) px-5 py-2.5 text-sm font-semibold text-white"
              >
                Try again
              </button>
            </div>
          ) : requests.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <LifeBuoy size={34} className="mx-auto text-(--text-secondary)" />
              <p className="mt-3 font-semibold">No support requests found</p>
              <p className="mt-1 text-sm text-(--text-secondary)">
                Requests will appear here when customers contact Support.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-(--border)">
              {requests.map((request) => (
                <button
                  key={request._id}
                  type="button"
                  onClick={() => setSelectedRequest(request)}
                  className="flex w-full flex-col gap-2.5 px-4 py-3.5 text-left transition hover:bg-(--surface-secondary) sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold">{request.name}</h3>
                      <span className="rounded-full bg-(--surface-secondary) px-2.5 py-1 text-[11px] font-semibold text-(--text-secondary)">
                        New request
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-(--text-secondary)">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone size={13} />
                        {request.phone}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Mail size={13} />
                        {request.email}
                      </span>
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-(--text-secondary)">
                      {request.description}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <span className="inline-flex items-center gap-1.5 text-xs text-(--text-secondary)">
                      <Clock3 size={14} />
                      {formatDate(request.createdAt)}
                    </span>

                    <span className="text-sm font-semibold text-(--primary)">
                      View details
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {!loading && !error && hasNextPage && (
            <div className="border-t border-(--border) p-5 text-center">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="inline-flex items-center gap-2 rounded-xl border border-(--border) bg-(--surface) px-6 py-3 text-sm font-semibold text-(--text-primary) transition hover:border-(--primary) hover:text-(--primary) disabled:opacity-50"
              >
                {loadingMore && (
                  <RefreshCw size={15} className="animate-spin" />
                )}
                {loadingMore ? "Loading..." : "Load more requests"}
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Request details */}
      {selectedRequest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setSelectedRequest(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="support-request-title"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-(--border) bg-(--surface) shadow-2xl"
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-(--border) bg-(--surface) px-5 py-4">
              <div>
                <h2 id="support-request-title" className="text-lg font-bold">
                  Request details
                </h2>
                <p className="mt-1 text-xs text-(--text-secondary)">
                  Submitted {formatDate(selectedRequest.createdAt)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                aria-label="Close request details"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-(--surface-secondary) text-(--text-primary) transition hover:text-red-500"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-6 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <DetailField
                  icon={<UserRound size={16} />}
                  label="Customer name"
                  value={selectedRequest.name}
                />
                <DetailField
                  icon={<Phone size={16} />}
                  label="Phone number"
                  value={selectedRequest.phone}
                />
                <DetailField
                  icon={<Mail size={16} />}
                  label="Email address"
                  value={selectedRequest.email}
                />
                <DetailField
                  icon={<CalendarDays size={16} />}
                  label="Submitted on"
                  value={formatDate(selectedRequest.createdAt)}
                />
              </div>

              <div>
                <h3 className="mb-2 text-sm font-bold">Issue description</h3>
                <p className="whitespace-pre-wrap rounded-xl border border-(--border) bg-(--surface-secondary) p-4 text-sm leading-7 text-(--text-secondary)">
                  {selectedRequest.description}
                </p>
              </div>

              {selectedRequest.images?.length > 0 && (
                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <ImageIcon size={17} className="text-(--primary)" />
                    <h3 className="text-sm font-bold">
                      Attached images ({selectedRequest.images.length})
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {selectedRequest.images.map((image, index) => (
                      <a
                        key={`${image.path}-${index}`}
                        href={getImageUrl(image.path)}
                        target="_blank"
                        rel="noreferrer"
                        className="group relative aspect-square overflow-hidden rounded-xl border border-(--border) bg-(--surface-secondary)"
                      >
                        <img
                          src={getImageUrl(image.path)}
                          alt={`Support attachment ${index + 1}`}
                          className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                        />
                        <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white">
                          <ExternalLink size={15} />
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function DetailField({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-(--border) bg-(--surface) p-3">
      <div className="flex items-center gap-2 text-(--text-secondary)">
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="mt-2 break-words text-sm font-semibold text-(--text-primary)">
        {value}
      </p>
    </div>
  );
}
