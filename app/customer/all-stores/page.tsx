"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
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
  address?: string;
  addressLink?: string;
  services: string[];
  image?: StoreImage;
  images?: StoreImage[];
  distanceInMeters?: number;
  roadDistanceInMeters?: number | null;
  roadDurationInSeconds?: number | null;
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
  const [nearbyStores, setNearbyStores] = useState<StoreItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedService, setSelectedService] = useState("all");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [locationError, setLocationError] = useState("");
  const [locationAttempt, setLocationAttempt] = useState(0);
  const [customerLocation, setCustomerLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  // Request customer location automatically when this page opens.
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser.");
      setLoading(false);

      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCustomerLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied. Please allow location access."
            : error.code === error.POSITION_UNAVAILABLE
              ? "Your current location is unavailable."
              : "Unable to get your location. Please try again.";

        setLocationError(message);
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      },
    );
  }, [locationAttempt]);

  // Fetch all stores sorted by straight-line distance.
  useEffect(() => {
    if (!customerLocation || searchQuery.trim()) return;

    let cancelled = false;

    const fetchStores = async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          latitude: String(customerLocation.latitude),
          longitude: String(customerLocation.longitude),
          service: selectedService,
          page: String(page),
          limit: "10",
        });

        const response = await fetch(
          `${API_BASE_URL}/api/public/stores?${params.toString()}`,
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to fetch nearby stores.");
        }

        if (!cancelled) {
          const nearbyData: StoreItem[] = result.data || [];

          // Display stores immediately with initial distances.
          const cachedData = sessionStorage.getItem(
            "nexopod-nearby-road-distances",
          );

          let updatedStores = nearbyData;

          if (cachedData) {
            try {
              const cached = JSON.parse(cachedData);

              const sameLocation =
                Math.abs(cached.latitude - customerLocation.latitude) < 0.001 &&
                Math.abs(cached.longitude - customerLocation.longitude) < 0.001;

              if (sameLocation && Array.isArray(cached.stores)) {
                type CachedRoadDistance = {
                  _id: string;
                  roadDistanceInMeters: number | null;
                  roadDurationInSeconds: number | null;
                };

                const roadDistances = new Map<string, CachedRoadDistance>(
                  (cached.stores as CachedRoadDistance[]).map(
                    (store) => [store._id, store] as const,
                  ),
                );

                updatedStores = nearbyData.map((store) => {
                  const road = roadDistances.get(store._id);

                  return road
                    ? {
                        ...store,
                        roadDistanceInMeters: road.roadDistanceInMeters,
                        roadDurationInSeconds: road.roadDurationInSeconds,
                      }
                    : store;
                });
              }
            } catch (error) {
              console.error("Failed to read cached road distances:", error);
            }
          }

          setNearbyStores(updatedStores);
          setStores(updatedStores);
          setPagination(result.pagination || null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load nearby stores.",
          );
          setNearbyStores([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchStores();

    return () => {
      cancelled = true;
    };
  }, [customerLocation, selectedService, page, searchQuery]);

  // Search stores by name or physical address.
  useEffect(() => {
    const query = searchQuery.trim();

    // Restore nearby stores when search is cleared.
    if (!query) {
      setStores(nearbyStores);
      setSearchLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          search: query,
          service: selectedService,
          page: String(page),
          limit: "10",
          ...(customerLocation && {
            latitude: String(customerLocation.latitude),
            longitude: String(customerLocation.longitude),
          }),
        });

        const response = await fetch(
          `${API_BASE_URL}/api/public/stores?${params.toString()}`,
          { signal: controller.signal },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to search stores.");
        }

        const searchData: StoreItem[] = result.data || [];
        let updatedStores = searchData;

        const cachedData = sessionStorage.getItem(
          "nexopod-nearby-road-distances",
        );

        if (cachedData && customerLocation) {
          try {
            const cached = JSON.parse(cachedData);

            const sameLocation =
              Math.abs(cached.latitude - customerLocation.latitude) < 0.001 &&
              Math.abs(cached.longitude - customerLocation.longitude) < 0.001;

            if (sameLocation && Array.isArray(cached.stores)) {
              type CachedRoadDistance = {
                _id: string;
                roadDistanceInMeters: number | null;
                roadDurationInSeconds: number | null;
              };

              const roadDistances = new Map<string, CachedRoadDistance>(
                (cached.stores as CachedRoadDistance[]).map((store) => [
                  store._id,
                  store,
                ]),
              );

              updatedStores = searchData.map((store) => {
                const road = roadDistances.get(store._id);

                return road
                  ? {
                      ...store,
                      roadDistanceInMeters: road.roadDistanceInMeters,
                      roadDurationInSeconds: road.roadDurationInSeconds,
                    }
                  : store;
              });
            }
          } catch (error) {
            console.error("Failed to read cached road distances:", error);
          }
        }

        setStores(updatedStores);
        setPagination(result.pagination || null);
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError(err.message || "Unable to search stores.");
          setStores([]);
          setPagination(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearchLoading(false);
        }
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, selectedService, page, customerLocation]);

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
          placeholder="Search by store name, area, street or PIN code..."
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
              {pagination?.totalStores ?? stores.length} Stores
            </span>
          </div>

          {loading && !searchQuery.trim() ? (
            <div className="flex min-h-64 items-center justify-center">
              <LoadingState size={130} />
            </div>
          ) : searchLoading ? (
            <div className="flex min-h-64 items-center justify-center">
              <LoadingState size={130} />
            </div>
          ) : locationError || error ? (
            <div className="rounded-2xl border border-red-100 bg-(--surface) p-8 text-center">
              <p className="text-sm text-red-500">{locationError || error}</p>
              <button
                type="button"
                onClick={() => {
                  setLocationError("");
                  setError("");
                  setLoading(true);

                  setCustomerLocation(null);
                  setLocationAttempt((current) => current + 1);
                }}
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
            <div className="flex flex-col gap-4">
              {stores.map((store) => (
                <button
                  key={store._id}
                  type="button"
                  onClick={() =>
                    router.push(`/customer/store-details?storeId=${store._id}`)
                  }
                  className="group flex w-full items-center gap-3 rounded-2xl border border-(--border) bg-(--surface) p-3 text-left shadow-sm transition hover:shadow-md sm:gap-5 sm:p-4"
                >
                  {/* Store Image */}
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl sm:h-32 sm:w-32">
                    <ImageWithFallback
                      src={getImageUrl(store.image)}
                      alt={store.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>

                  {/* Store Information */}
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold text-(--text-primary) sm:text-lg">
                      {store.name}
                    </h3>

                    {store.address && (
                      <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-(--text-secondary) sm:text-sm">
                        <MapPin size={15} className="mt-0.5 shrink-0" />
                        <span className="line-clamp-2">{store.address}</span>
                      </p>
                    )}

                    {typeof (
                      store.roadDistanceInMeters ?? store.distanceInMeters
                    ) === "number" && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-(--primary) sm:text-sm">
                        <MapPin size={15} />
                        {(store.roadDistanceInMeters ??
                          store.distanceInMeters)! < 1000
                          ? `${Math.round(store.roadDistanceInMeters ?? store.distanceInMeters!)} m away`
                          : `${(
                              (store.roadDistanceInMeters ??
                                store.distanceInMeters!) / 1000
                            ).toFixed(1)} km away`}
                      </p>
                    )}

                    <p className="mb-2 mt-2 text-xs font-medium text-(--text-secondary) sm:text-sm">
                      Available Services
                    </p>

                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {store.services?.map((service) => (
                        <span
                          key={service}
                          className="rounded-full bg-(--surface-secondary) px-2.5 py-1.5 text-[10px] font-semibold text-(--text-primary) sm:px-3 sm:text-xs"
                        >
                          {service}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Navigation Arrow */}
                  <ChevronRight
                    size={22}
                    className="shrink-0 text-(--text-primary) transition group-hover:translate-x-1"
                  />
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
