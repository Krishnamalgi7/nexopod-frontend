"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Search,
  SlidersHorizontal,
  MapPin,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import API_BASE_URL from "@/services/common/api";
import ImageWithFallback from "@/components/common/ImageWithFallback";
import LoadingState from "@/components/common/LoadingState";
import SearchBar from "@/components/common/SearchBar";

interface StoreImage {
  type: string;
  path: string;
}

interface StoreItem {
  _id: string;
  name: string;
  addressLink?: string;
  services: string[];
  image?: StoreImage;
  images?: StoreImage[];
}

interface Pagination {
  totalStores: number;
  totalPages: number;
  currentPage: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

const serviceFilters = [
  { label: "All", value: "all" },
  { label: "Phone Charging", value: "Phone Charging" },
  { label: "Pick Me Later", value: "Pick Me Later" },
];

const getImageUrl = (image?: StoreImage) => {
  if (!image?.path) return undefined;

  return image.path.startsWith("http")
    ? image.path
    : `${API_BASE_URL}${image.path}`;
};

export default function AllStoresPage() {
  const router = useRouter();

  const [stores, setStores] = useState<StoreItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedService, setSelectedService] = useState("all");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          search: searchQuery.trim(),
          service: selectedService,
          page: String(page),
          limit: "10",
        });

        const response = await fetch(
          `${API_BASE_URL}/api/public/stores?${params.toString()}`,
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to fetch stores.");
        }

        if (!cancelled) {
          setStores(result.data || []);
          setPagination(result.pagination || null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load stores. Please try again.",
          );
          setStores([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, selectedService, page]);

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    setPage(1);
  };

  const handleServiceFilter = (service: string) => {
    setSelectedService(service);
    setPage(1);
  };

  return (
    <main className="min-h-screen bg-(--background) px-5 pb-10 pt-5 text-(--text-primary) sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-6xl">
        {/* Header */}
        <header className="flex items-center gap-4 py-3">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-(--surface) text-(--text-primary) shadow-sm transition hover:bg-(--surface-secondary)"
          >
            <ArrowLeft size={25} />
          </button>

          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">All Stores</h1>
            <p className="mt-1 text-sm text-(--text-secondary) sm:text-base">
              Discover stores and services
            </p>
          </div>
        </header>

        {/* Search */}
        <SearchBar
          value={searchQuery}
          onChange={handleSearch}
          placeholder="Search stores..."
          inputType="text"
          iconSize={23}
          iconPosition="inline"
          className="mt-8 flex h-[58px] items-center gap-3 rounded-2xl border border-(--border) bg-(--surface) px-5 shadow-sm"
          inputClassName="h-full text-base text-(--text-primary)"
          onClear={() => handleSearch("")}
        />

        {/* Service Filters */}
        <section className="mt-8">
          <div className="mb-4 flex items-center gap-3">
            <SlidersHorizontal size={23} className="text-[#164653]" />
            <h2 className="text-lg font-bold">Filter by Service</h2>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2">
            {serviceFilters.map((service) => {
              const active = selectedService === service.value;

              return (
                <button
                  key={service.value}
                  type="button"
                  onClick={() => handleServiceFilter(service.value)}
                  className={`shrink-0 rounded-full border px-6 py-3 text-sm font-semibold transition ${
                    active
                      ? "border-(--primary) bg-(--primary) text-(--text-primary-inverse)"
                      : "border-(--border) bg-(--surface) text-(--text-primary) hover:border-(--primary)"
                  }`}
                >
                  {service.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Store Results */}
        <section className="mt-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold sm:text-2xl">Explore Stores</h2>

            <span className="text-sm font-medium text-(--text-secondary)">
              {pagination?.totalStores ?? 0} Stores
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center">
              <LoadingState size={130} />
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-100 bg-(--surface) p-8 text-center">
              <p className="text-sm text-red-500">{error}</p>
              <button
                type="button"
                onClick={() => setPage((current) => current)}
                className="mt-3 font-semibold text-(--primary)"
              >
                Try again
              </button>
            </div>
          ) : stores.length === 0 ? (
            <div className="rounded-2xl border border-(--border) bg-(--surface) px-5 py-14 text-center">
              <MapPin size={38} className="mx-auto text-(--primary)" />
              <h3 className="mt-4 text-lg font-bold">No stores found</h3>
              <p className="mt-2 text-sm text-(--text-secondary)">
                Try another search or service filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
              {stores.map((store) => (
                <button
                  key={store._id}
                  type="button"
                  onClick={() =>
                    router.push(`/customer/store-details?storeId=${store._id}`)
                  }
                  className="group overflow-hidden rounded-[22px] border border-(--border) bg-(--surface) text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
                >
                  <ImageWithFallback
                    src={getImageUrl(store.image)}
                    alt={store.name}
                    className="h-28 w-full object-cover transition duration-300 group-hover:scale-[1.02] sm:h-48"
                  />

                  <div className="p-5">
                    <h3 className="truncate text-sm font-bold text-(--text-primary) sm:text-lg">
                      {store.name}
                    </h3>

                    <p className="mb-2 mt-3 text-xs font-medium text-(--text-secondary) sm:mb-3 sm:mt-4">
                      Available Services
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {store.services?.map((service) => (
                        <span
                          key={service}
                          className="rounded-full bg-(--surface-secondary) px-2.5 py-1.5 text-[10px] font-semibold text-(--text-primary) sm:px-4 sm:py-2 sm:text-xs"
                        >
                          {service}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Pagination */}
          {!loading && pagination && pagination.totalStores > 0 && (
            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                disabled={!pagination.hasPrevPage}
                onClick={() => setPage((current) => current - 1)}
                className="flex items-center gap-2 rounded-xl border border-(--border) bg-(--surface) px-4 py-3 text-sm font-semibold text-(--text-primary) transition hover:bg-(--surface-secondary) disabled:opacity-40"
              >
                <ChevronLeft size={18} />
                Previous
              </button>

              <span className="text-sm font-semibold">
                {pagination.currentPage} / {pagination.totalPages}
              </span>

              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
                className="flex items-center gap-2 rounded-xl border border-(--border) bg-(--surface) px-4 py-3 text-sm font-semibold text-(--text-primary) transition hover:bg-(--surface-secondary) disabled:opacity-40"
              >
                Next
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
