"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Store,
  CalendarDays,
  Eye,
  ClipboardList,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  AlertCircle,
  Clock3,
  CheckCircle2,
  XCircle,
  ArrowLeft,
} from "lucide-react";

import {
  getStoreProfileReviewRequests,
  type StoreProfileReviewRequest,
  type StoreProfileReviewListResponse,
} from "@/services/superadmin/storeProfileReviewService";
import LoadingState from "@/components/common/LoadingState";
import SearchBar from "@/components/common/SearchBar";

type RequestStatus = "all" | "pending" | "approved" | "rejected";

const STATUS_TABS: {
  label: string;
  value: RequestStatus;
  icon: typeof ClipboardList;
}[] = [
  { label: "All Requests", value: "all", icon: ClipboardList },
  { label: "Pending", value: "pending", icon: Clock3 },
  { label: "Approved", value: "approved", icon: CheckCircle2 },
  { label: "Rejected", value: "rejected", icon: XCircle },
];

const PAGE_SIZE = 10;

export default function StoreRequestsPage() {
  const router = useRouter();

  const [activeStatus, setActiveStatus] = useState<RequestStatus>("all");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<StoreProfileReviewListResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => window.clearTimeout(timer);
  }, [search]);

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getStoreProfileReviewRequests({
        status: activeStatus,
        search: debouncedSearch,
        page,
        limit: PAGE_SIZE,
      });

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load store-profile requests.",
      );
    } finally {
      setLoading(false);
    }
  }, [activeStatus, debouncedSearch, page]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleStatusChange = (status: RequestStatus) => {
    setActiveStatus(status);
    setPage(1);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getRequestedChanges = (request: StoreProfileReviewRequest) => {
    const proposed = request.proposedProfile;
    const changes: string[] = [];

    if (proposed.name) changes.push("Store name");
    if (proposed.contactNumber) changes.push("Contact");
    if (proposed.addressLink) changes.push("Address");
    if (proposed.timings) changes.push("Store timings");
    if (proposed.services?.length) changes.push("Services");

    if (proposed.image) changes.push("Main image");

    if (proposed.images?.length) {
      changes.push(`Images (${proposed.images.length})`);
    }

    return changes.length ? changes.join(", ") : "Profile details";
  };

  const statusCounts = data?.statusCounts;

  return (
    <main className="min-h-screen bg-(--background) px-4 py-8 text-(--text-primary) sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <button
          type="button"
          onClick={() => router.push("/superadmin/dashboard")}
          className="mb-7 flex items-center gap-2 text-sm font-medium text-(--text-secondary) hover:text-(--primary)"
        >
          <ArrowLeft size={18} />
          Back to dashboard
        </button>

        {/* Heading */}
        <div className="mb-7">
          <div className="mb-2 flex items-center gap-2 text-(--primary)">
            <ClipboardList size={20} />
            <span className="text-sm font-semibold">Store Management</span>
          </div>

          <h1 className="text-2xl font-bold sm:text-3xl">Review Requests</h1>

          <p className="mt-2 text-sm text-(--text-secondary)">
            Manage store update requests submitted by shop owners.
          </p>
        </div>

        {/* Filters and Search */}
        <div className="mb-5 flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div className="flex flex-wrap gap-2">
            {STATUS_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeStatus === tab.value;
              const count = statusCounts?.[tab.value];

              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => handleStatusChange(tab.value)}
                  className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? "border-(--primary) bg-(--primary) text-white shadow-sm"
                      : "border-(--border) bg-(--surface) text-(--text-secondary) hover:border-(--primary) hover:bg-(--surface-secondary)"
                  }`}
                >
                  <Icon size={15} />
                  {tab.label}
                  {count !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        isActive
                          ? "bg-(--surface)/20 text-white"
                          : "bg-(--surface-secondary) text-(--text-secondary)"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by store name or ID..."
            className="w-full xl:max-w-xs"
            inputClassName="rounded-full border-(--border) py-3 pl-10 text-sm text-(--text-primary) placeholder:text-(--text-secondary) focus:border-(--primary) focus:ring-(--primary)/10"
          />
        </div>

        {/* Request Table */}
        <section className="overflow-hidden rounded-2xl border border-(--border) bg-(--surface) shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-(--surface-secondary)">
                <tr className="text-xs font-bold text-(--text-secondary)">
                  <th className="px-6 py-4">Store</th>
                  <th className="px-6 py-4">Requested Changes</th>
                  <th className="px-6 py-4">Requested On</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#edf2f1]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-16">
                      <LoadingState size={110} />
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-14 text-center">
                      <AlertCircle size={28} className="mx-auto text-red-500" />
                      <p className="mt-3 text-sm text-red-600">{error}</p>
                      <button
                        type="button"
                        onClick={loadRequests}
                        className="mt-4 rounded-lg bg-(--primary) px-4 py-2 text-sm font-semibold text-white hover:bg-(--primary-hover)"
                      >
                        Try Again
                      </button>
                    </td>
                  </tr>
                ) : data?.requests.length ? (
                  data.requests.map((request) => {
                    const storeName = request.storeId?.name || "Unknown Store";

                    return (
                      <tr
                        key={request._id}
                        className="transition hover:bg-(--surface-secondary)"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                              <Store size={20} />
                            </div>

                            <div>
                              <p className="font-semibold text-(--text-primary)">
                                {storeName}
                              </p>
                              <p className="mt-1 text-xs text-(--text-secondary)">
                                ID: {request.storeId?._id || "Unavailable"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="max-w-[260px] px-6 py-4">
                          <p className="text-sm text-(--text-primary)">
                            {getRequestedChanges(request)}
                          </p>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm text-(--text-primary)">
                            <CalendarDays
                              size={16}
                              className="shrink-0 text-(--text-secondary)"
                            />
                            {formatDate(request.createdAt)}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <StatusBadge status={request.status} />
                        </td>

                        <td className="px-6 py-4 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/superadmin/dashboard/stores/review/${request._id}`,
                              )
                            }
                            className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition ${
                              request.status === "pending"
                                ? "bg-(--primary) text-white hover:bg-(--primary-hover)"
                                : "border border-(--border) bg-(--surface) text-(--text-primary) hover:border-(--primary) hover:text-(--primary)"
                            }`}
                          >
                            <Eye size={15} />
                            {request.status === "pending" ? "Review" : "View"}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-16 text-center">
                      <ClipboardList
                        size={32}
                        className="mx-auto text-[#b4c6c3]"
                      />
                      <p className="mt-3 font-semibold text-(--text-secondary)">
                        No requests found
                      </p>
                      <p className="mt-1 text-sm text-[#9aa9aa]">
                        Try changing the filters or search term.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && !error && data && data.total > 0 && (
            <div className="flex flex-col justify-between gap-3 border-t border-(--border) px-5 py-4 sm:flex-row sm:items-center">
              <p className="text-sm text-(--text-secondary)">
                Showing{" "}
                <span className="font-semibold text-(--text-secondary)">
                  {(data.page - 1) * data.limit + 1}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-(--text-secondary)">
                  {Math.min(data.page * data.limit, data.total)}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-(--text-secondary)">
                  {data.total}
                </span>{" "}
                requests
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-(--border) text-(--text-secondary) transition hover:bg-(--surface-secondary) disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={18} />
                </button>

                <span className="px-2 text-sm font-semibold text-(--text-secondary)">
                  Page {data.page} of {Math.max(data.totalPages, 1)}
                </span>

                <button
                  type="button"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((current) => current + 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-(--border) text-(--text-secondary) transition hover:bg-(--surface-secondary) disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function StatusBadge({
  status,
}: {
  status: "pending" | "approved" | "rejected";
}) {
  const styles = {
    pending: "bg-orange-50 text-orange-600",
    approved: "bg-green-50 text-green-700",
    rejected: "bg-red-50 text-red-600",
  };

  const labels = {
    pending: "Pending Review",
    approved: "Approved",
    rejected: "Rejected",
  };

  const icons = {
    pending: Clock3,
    approved: CheckCircle2,
    rejected: XCircle,
  };

  const Icon = icons[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold ${styles[status]}`}
    >
      <Icon size={14} />
      {labels[status]}
    </span>
  );
}
