"use client";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import API_BASE_URL from "@/services/common/api";
import LoadingState from "@/components/common/LoadingState";
import SearchBar from "@/components/common/SearchBar";
import ImageWithFallback from "@/components/common/ImageWithFallback";
import Navbar from "@/components/customer/Navbar";
import OlaStoreMap from "@/components/customer/OlaStoreMap";

interface StoreItem {
  _id: string;
  name: string;
  address?: string;
  addressLink?: string;
  services: string[];
  image?: unknown;
  images?: unknown[];
  distanceInMeters?: number;
  roadDistanceInMeters?: number | null;
  roadDurationInSeconds?: number | null;
  location?: {
    type: "Point";
    coordinates: [number, number];
  };
}

const serviceFilters = ["All Services", "Phone Charging", "Pick Me Later"];

const carouselImages = [
  "/caresoul1.png",
  "/caresoul2.png",
  "/caresoul3.png",
  "/caresoul4.png",
];

const getImageUri = (image: unknown): string | undefined => {
  if (typeof image === "string") {
    return image.startsWith("http") ? image : `${API_BASE_URL}${image}`;
  }

  if (image && typeof image === "object") {
    const item = image as Record<string, unknown>;
    const uri = item.path || item.url || item.uri || item.secure_url;

    if (typeof uri === "string") {
      return uri.startsWith("http") ? uri : `${API_BASE_URL}${uri}`;
    }
  }

  return undefined;
};

export default function UserHomePage() {
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [nearbyStores, setNearbyStores] = useState<StoreItem[]>([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const [selectedService, setSelectedService] = useState("All Services");
  const [activeSlide, setActiveSlide] = useState(0);

  const [customerLocation, setCustomerLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const fetchStores = useCallback(async () => {
    setStoresLoading(true);

    if (!navigator.geolocation) {
      console.error("Geolocation is not supported by this browser.");
      setStoresLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setCustomerLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });

        try {
          const params = new URLSearchParams({
            latitude: String(position.coords.latitude),
            longitude: String(position.coords.longitude),
            radius: "5",
          });

          const response = await fetch(
            `${API_BASE_URL}/api/public/stores/nearby?${params.toString()}`,
          );

          const result = await response.json();

          if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to fetch nearby stores.");
          }

          setNearbyStores(result.data || []);
        } catch (error) {
          console.error("Failed to fetch nearby stores:", error);
          setNearbyStores([]);
        } finally {
          setStoresLoading(false);
        }
      },
      (error) => {
        console.error("Location permission/error:", error.message);
        setNearbyStores([]);
        setStoresLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      },
    );
  }, []);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  // Search stores by name or physical address.
  useEffect(() => {
    const query = searchQuery.trim();

    // Empty search uses the existing nearby-store results.
    if (!query) {
      setStores([]);
      setSearchLoading(false);
      return;
    }

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setSearchLoading(true);

      try {
        const params = new URLSearchParams({
          search: query,
          service: selectedService === "All Services" ? "all" : selectedService,
          page: "1",
          limit: "50",
        });

        const response = await fetch(
          `${API_BASE_URL}/api/public/stores?${params.toString()}`,
          { signal: controller.signal },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to search stores.");
        }

        setStores(result.data || []);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Store search failed:", error);
          setStores([]);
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
  }, [searchQuery, selectedService]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % carouselImages.length);
    }, 3000);

    return () => window.clearInterval(timer);
  }, []);

  const filteredStores = useMemo(() => {
    const sourceStores = searchQuery.trim() ? stores : nearbyStores;

    return sourceStores.filter((store) => {
      const matchesService =
        selectedService === "All Services" ||
        store.services?.includes(selectedService);

      return matchesService;
    });
  }, [stores, nearbyStores, searchQuery, selectedService]);

  const goToAllStores = () => {
    router.push("/customer/all-stores");
  };

  const goToStoreDetails = (storeId: string) => {
    router.push(
      `/customer/store-details?storeId=${encodeURIComponent(storeId)}`,
    );
  };

  const changeSlide = (direction: number) => {
    setActiveSlide(
      (current) =>
        (current + direction + carouselImages.length) % carouselImages.length,
    );
  };

  return (
    <main className="relative isolate min-h-screen w-full overflow-x-clip bg-(--background)">
      {/* Premium soft abstract background */}
      <div className="pointer-events-none absolute -left-70 -top-20 h-[350px] w-[450px] rounded-full bg-(--primary)/20 blur-[100px]" />

      <div className="pointer-events-none absolute -right-40 top-[25%] h-[350px] w-[300px] rounded-full bg-(--primary)/15 blur-[120px]" />

      <div className="pointer-events-none absolute -bottom-30 left-[25%] h-[350px] w-[300px] rounded-full bg-(--primary)/10 blur-[110px]" />

      {/* Floating Top Navbar */}
      <Navbar />

      <div className="mx-auto max-w-7xl px-6 py-8 lg:px-10 lg:py-10">
        {/* Welcome */}
        <div className="mb-5 flex items-center justify-between ml-17">
          <div>
            <h1 className="text-2xl font-bold">
              <span className="text-(--text-primary)">Welcome to </span>
              <span className="text-(--primary)">NexoPod</span>
            </h1>
            <p className="flex items-center gap-2 text-sm text-(--text-secondary) mt-2 ml-3">
              <MapPin size={17} className="text-(--primary)" />
              Discover stores around you.
            </p>
          </div>
        </div>

        {/* Search and filter */}
        <section className="mb-5 flex w-full flex-row items-center justify-center gap-2 sm:gap-3">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by store name, area, street or PIN code..."
            inputType="text"
            iconSize={21}
            iconPosition="inline"
            className="h-14 min-w-0 w-full flex-1 rounded-3xl border border-(--border) bg-(--surface) px-4 shadow-sm transition focus-within:border-(--primary) sm:max-w-[350px] lg:max-w-[950px]"
            inputClassName="ml-3 h-full w-full py-3 text-sm text-(--text-primary)"
            onClear={
              searchQuery || selectedService !== "All Services"
                ? () => {
                    setSearchQuery("");
                    setSelectedService("All Services");
                  }
                : undefined
            }
          />

          <button
            type="button"
            onClick={() => setFilterVisible(true)}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-(--primary) text-white shadow-sm transition hover:bg-(--primary-hover) sm:w-auto sm:gap-2 sm:rounded-3xl sm:px-7"
          >
            <SlidersHorizontal size={19} />
          </button>

          {(searchQuery || selectedService !== "All Services") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedService("All Services");
              }}
              aria-label="Reset search and filters"
              title="Reset search and filters"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-(--border) bg-(--surface) text-(--text-secondary) shadow-sm transition hover:border-[#00BFA5] hover:bg-(--surface-secondary) hover:text-(--primary)"
            >
              <RotateCcw size={20} />
            </button>
          )}
        </section>

        {/* Nearby stores map */}
        <OlaStoreMap
          stores={filteredStores}
          customerLocation={customerLocation}
        />

        {/* Nearby stores */}
        <section className="pb-12">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold text-(--text-primary)">
                Nearby Stores
              </h2>
              <p className="mt-1 text-sm text-(--text-secondary)">
                Explore stores and their available services
              </p>
            </div>

            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold text-(--primary)">
                {filteredStores.length} stores
              </span>
              <button
                type="button"
                onClick={goToAllStores}
                className="flex items-center gap-1 text-sm font-bold text-(--primary) transition hover:text-(--primary-hover)"
              >
                View All
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {(searchQuery.trim() ? searchLoading : storesLoading) ? (
            <div className="flex min-h-40 items-center justify-center rounded-2xl border border-(--border) bg-(--surface)">
              <LoadingState size={100} />
            </div>
          ) : filteredStores.length === 0 ? (
            <div className="rounded-2xl border border-(--border) bg-(--surface) py-12 text-center text-sm text-(--text-secondary)">
              No stores found.
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filteredStores.map((store) => {
                const storeImage =
                  getImageUri(store.image) || getImageUri(store.images?.[0]);

                const distance =
                  store.roadDistanceInMeters ?? store.distanceInMeters;

                return (
                  <button
                    key={store._id}
                    type="button"
                    onClick={() => goToStoreDetails(store._id)}
                    className="group flex w-full items-center gap-3 rounded-2xl border border-(--border) bg-(--surface) p-3 text-left shadow-sm transition hover:shadow-md sm:gap-5 sm:p-4"
                  >
                    {/* Store Image */}
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-(--surface-secondary) sm:h-32 sm:w-32">
                      {storeImage ? (
                        <ImageWithFallback
                          src={storeImage}
                          alt={store.name}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <MapPin size={32} className="text-(--primary)" />
                        </div>
                      )}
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

                      {typeof distance === "number" && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-(--primary) sm:text-sm">
                          <MapPin size={15} />
                          {distance < 1000
                            ? `${Math.round(distance)} m away`
                            : `${(distance / 1000).toFixed(1)} km away`}
                        </p>
                      )}

                      <p className="mt-2 text-xs font-semibold text-(--text-secondary) sm:text-sm">
                        Available Services
                      </p>

                      <div className="mt-2 flex flex-wrap gap-1.5 sm:gap-2">
                        {store.services?.length ? (
                          store.services.map((service) => (
                            <span
                              key={service}
                              className="rounded-full bg-(--surface-secondary) px-2.5 py-1.5 text-[10px] font-medium text-(--text-primary) sm:px-3 sm:text-xs"
                            >
                              {service}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-(--text-secondary)">
                            No services listed
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Navigation Arrow */}
                    <ChevronRight
                      size={22}
                      className="shrink-0 text-(--text-primary) transition group-hover:translate-x-1"
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={goToAllStores}
              className="flex items-center gap-2 rounded-xl  px-7 py-3 text-sm font-bold text-(--primary) transition hover:bg-(--surface-secondary)"
            >
              View All Stores
              <ChevronRight size={18} />
            </button>
          </div>
        </section>
      </div>

      {/* Promotional carousel */}
      <section className="relative mb-12 overflow-hidden rounded-3xl">
        <div className="relative aspect-[2/1] w-full overflow-hidden rounded-3xl bg-(--surface-secondary) lg:mx-auto lg:aspect-[3/1] lg:max-w-4xl xl:max-w-5xl">
          <div
            className="flex h-full transition-transform duration-700 ease-in-out"
            style={{
              transform: `translateX(-${activeSlide * 100}%)`,
            }}
          >
            {carouselImages.map((image, index) => (
              <div key={image} className="h-full w-full shrink-0">
                <ImageWithFallback
                  src={image}
                  alt={`NexoPod promotion ${index + 1}`}
                  className="h-full w-full object-contain lg:object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex justify-center gap-2">
          {carouselImages.map((image, index) => (
            <button
              key={image}
              type="button"
              aria-label={`Go to slide ${index + 1}`}
              onClick={() => setActiveSlide(index)}
              className={`h-2 rounded-full transition-all ${
                activeSlide === index
                  ? "w-7 bg-(--primary)"
                  : "w-2 bg-(--border)"
              }`}
            />
          ))}
        </div>
      </section>

      {/* Service filter modal */}
      {filterVisible &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed left-0 top-0 z-[9999] flex h-dvh w-screen items-center justify-center overflow-y-auto bg-(--text-primary)/40 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setFilterVisible(false);
              }
            }}
          >
            <div className="w-[calc(100vw-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-(--surface) p-5 shadow-2xl sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold text-(--text-primary)">
                  Filter Stores
                </h2>

                <button
                  type="button"
                  aria-label="Close filter"
                  onClick={() => setFilterVisible(false)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--background) text-(--text-secondary) hover:bg-(--surface-secondary)"
                >
                  <X size={19} />
                </button>
              </div>

              <p className="mb-5 text-sm text-(--text-secondary)">
                Choose a service to discover matching stores.
              </p>

              <div className="space-y-3">
                {serviceFilters.map((service) => {
                  const active = selectedService === service;

                  return (
                    <button
                      key={service}
                      type="button"
                      onClick={() => setSelectedService(service)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-4 text-left transition ${
                        active
                          ? "border-[#00BFA5] bg-(--surface-secondary)"
                          : "border-(--border) bg-(--surface) hover:bg-(--surface-secondary)"
                      }`}
                    >
                      <span
                        className={`text-sm font-semibold ${
                          active
                            ? "text-(--primary-hover)"
                            : "text-(--text-primary)"
                        }`}
                      >
                        {service}
                      </span>

                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          active
                            ? "border-[#00A995] bg-[#00A995]"
                            : "border-(--border)"
                        }`}
                      >
                        {active && (
                          <span className="h-2 w-2 rounded-full bg-(--surface)" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-7 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedService("All Services");
                  }}
                  className="h-12 min-w-0 flex-1 rounded-xl border border-(--border) font-bold text-(--text-secondary) transition hover:bg-(--background)"
                >
                  Reset
                </button>

                <button
                  type="button"
                  onClick={() => setFilterVisible(false)}
                  className="h-12 min-w-0 flex-1 rounded-xl bg-[#00A995] font-bold text-white transition hover:bg-[#008F75]"
                >
                  Apply Filter
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </main>
  );
}
