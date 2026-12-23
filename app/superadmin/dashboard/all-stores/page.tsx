"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Store, Search, ChevronLeft, ChevronRight } from "lucide-react";

import {
  getStores,
  type StoreItem,
  type PaginationData,
} from "@/services/superadmin/storeService";

import API_BASE_URL from "@/services/common/api";
import ImageWithFallback from "@/components/common/ImageWithFallback";
import LoadingState from "@/components/common/LoadingState";

export default function AllStoresPage() {
  const router = useRouter();

  const [stores, setStores] = useState<StoreItem[]>([]);
  const [pagination, setPagination] = useState<PaginationData | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStores = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getStores({
        search,
        status: "all",
        service: "all",
        page,
        limit: 10,
      });

      setStores(response.data);
      setPagination(response.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load stores.");
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <main className="relative min-h-screen bg-(--background) px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
              <Store size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-(--text-primary)">
                All Stores
              </h1>
              <p className="mt-1 text-sm text-(--text-secondary)">
                See all active stores & view its booking history.
              </p>
            </div>
          </div>
        </div>

        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-(--text-secondary)"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search stores by name or address..."
              className="w-full rounded-xl border border-(--border) bg-(--surface) py-3 pl-11 pr-4 text-sm text-(--text-primary) outline-none focus:border-(--primary)"
            />
          </div>

          <p className="text-sm text-(--text-secondary)">
            Total Stores: {pagination?.totalStores ?? 0}
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-(--border) bg-(--surface)">
          {loading ? (
            <div className="py-16">
              <LoadingState size={100} />
            </div>
          ) : error ? (
            <div className="py-16 text-center text-red-500">
              <p>{error}</p>
              <button
                onClick={fetchStores}
                className="mt-3 text-sm font-semibold underline"
              >
                Try Again
              </button>
            </div>
          ) : stores.length === 0 ? (
            <div className="py-16 text-center text-sm text-(--text-secondary)">
              No stores found.
            </div>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="grid grid-cols-1 gap-3 p-3 md:hidden">
                {stores.map((store) => (
                  <button
                    key={store._id}
                    type="button"
                    onClick={() =>
                      router.push(
                        `/superadmin/dashboard/all-stores/${store._id}/bookings`,
                      )
                    }
                    className="w-full rounded-xl border border-(--border) bg-(--surface) p-3 text-left transition active:scale-[0.99] hover:bg-(--surface-secondary)"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-(--border)">
                        <ImageWithFallback
                          src={
                            store.image?.path
                              ? `${API_BASE_URL}${store.image.path}`
                              : null
                          }
                          alt={store.name}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="break-words text-sm font-bold text-(--text-primary)">
                            {store.name}
                          </h3>

                          <span
                            className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${
                              store.isActive
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {store.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-(--text-secondary)">
                          {store.contactNumber || "No contact number"}
                        </p>

                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-(--text-secondary)">
                          {store.address || "Address not available"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-(--border) pt-3">
                      <div className="flex flex-wrap gap-1.5">
                        {store.services?.map((service) => (
                          <span
                            key={service}
                            className="rounded-full bg-(--surface-secondary) px-2.5 py-1 text-[10px] font-medium text-(--text-primary)"
                          >
                            {service}
                          </span>
                        ))}
                      </div>

                      <span className="shrink-0 text-xs font-semibold text-(--primary)">
                        View Bookings <span aria-hidden="true">→</span>
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-(--border) bg-(--surface-secondary) text-xs uppercase tracking-wider text-(--text-secondary)">
                    <tr>
                      <th className="px-6 py-4">Store</th>
                      <th className="px-6 py-4">Contact</th>
                      <th className="px-6 py-4">Address</th>
                      <th className="px-6 py-4">Services</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-(--border)">
                    {stores.map((store) => (
                      <tr
                        key={store._id}
                        onClick={() =>
                          router.push(
                            `/superadmin/dashboard/all-stores/${store._id}/bookings`,
                          )
                        }
                        className="cursor-pointer transition hover:bg-(--surface-secondary)"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-(--border)">
                              <ImageWithFallback
                                src={
                                  store.image?.path
                                    ? `${API_BASE_URL}${store.image.path}`
                                    : null
                                }
                                alt={store.name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <span className="font-semibold text-(--text-primary)">
                              {store.name}
                            </span>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-(--text-primary)">
                          {store.contactNumber}
                        </td>

                        <td className="max-w-xs px-6 py-4 text-(--text-secondary)">
                          {store.address}
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1">
                            {store.services?.map((service) => (
                              <span
                                key={service}
                                className="rounded-full bg-(--surface-secondary) px-2.5 py-1 text-xs font-medium text-(--text-primary)"
                              >
                                {service}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              store.isActive
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {store.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-right">
                          <span className="font-semibold text-(--primary)">
                            Booking history →
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="mt-5 flex items-center justify-between">
            <p className="text-sm text-(--text-secondary)">
              Page {pagination.currentPage} of {pagination.totalPages}
            </p>

            <div className="flex gap-2">
              <button
                disabled={!pagination.hasPrevPage}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-(--border) p-2 text-(--text-primary) disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-(--border) p-2 text-(--text-primary) disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
