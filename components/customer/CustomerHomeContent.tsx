"use client";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
  ExternalLink,
} from "lucide-react";
import API_BASE_URL from "@/services/common/api";
import SearchBar from "@/components/common/SearchBar";
import ImageWithFallback from "@/components/common/ImageWithFallback";
import Navbar from "@/components/customer/Navbar";
import OlaStoreMap from "@/components/customer/OlaStoreMap";
import useClickOutside from "@/hooks/common/useClickOutside";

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
  "/caresoulv11.png",
  "/caresoulv12.png",
  "/caresoulv13.png",
  "/caresoulv14.png",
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

  interface StorePagination {
    totalStores: number;
    totalPages: number;
    currentPage: number;
    limit: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  }

  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<StorePagination | null>(null);

  const [storesLoading, setStoresLoading] = useState(true);
  const [nearbyStoresError, setNearbyStoresError] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const [selectedService, setSelectedService] = useState("All Services");
  const [activeSlide, setActiveSlide] = useState(0);

  // Draggable Nearby Stores container
  const [sheetOffsetY, setSheetOffsetY] = useState(0);
  const [isSheetDragging, setIsSheetDragging] = useState(false);

  const dragStartY = useRef(0);
  const dragStartOffset = useRef(0);
  const sheetOffsetRef = useRef(0);

  const handleSheetPointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    event.currentTarget.setPointerCapture(event.pointerId);

    dragStartY.current = event.clientY;
    dragStartOffset.current = sheetOffsetRef.current;

    setIsSheetDragging(true);
  };

  const handleSheetPointerMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (!isSheetDragging) return;

    const deltaY = event.clientY - dragStartY.current;

    // Move the entire panel without changing its height.
    const nextOffset = Math.min(
      100,
      Math.max(-180, dragStartOffset.current + deltaY),
    );

    sheetOffsetRef.current = nextOffset;
    setSheetOffsetY(nextOffset);
  };

  const handleSheetPointerUp = () => {
    setIsSheetDragging(false);
  };

  const [customerLocation, setCustomerLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const [customerLocality, setCustomerLocality] = useState("Bengaluru");
  const [areaSearchOpen, setAreaSearchOpen] = useState(false);
  const [areaSearchQuery, setAreaSearchQuery] = useState("");
  const [searchedArea, setSearchedArea] = useState("");
  const [areaStores, setAreaStores] = useState<StoreItem[]>([]);
  const [areaSearchLoading, setAreaSearchLoading] = useState(false);
  const areaSearchRef = useClickOutside<HTMLDivElement>(() => {
    if (areaSearchOpen) {
      setAreaSearchOpen(false);
    }
  });

  const [locationResolved, setLocationResolved] = useState(false);
  const [showLocationPermissionPopup, setShowLocationPermissionPopup] =
    useState(false);
  const hasFetchedStores = useRef(false);

  // Fetch stores
  const fetchStores = useCallback(() => {
    setStoresLoading(true);

    if (!navigator.geolocation) {
      console.error("Geolocation is not supported by this browser.");
      setStoresLoading(false);
      setLocationResolved(true);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCustomerLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });

        setLocationResolved(true);
      },
      (error) => {
        console.error("Location permission/error:", error.message);

        if (error.code === error.PERMISSION_DENIED) {
          setShowLocationPermissionPopup(true);
        }

        setNearbyStores([]);
        setStoresLoading(false);
        setLocationResolved(true);
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
      },
    );
  }, []);

  // Resolve the customer's locality from the existing GPS coordinates.
  useEffect(() => {
    if (!customerLocation) return;

    const controller = new AbortController();

    const fetchLocationName = async () => {
      try {
        const params = new URLSearchParams({
          latitude: String(customerLocation.latitude),
          longitude: String(customerLocation.longitude),
        });

        const response = await fetch(
          `${API_BASE_URL}/api/public/stores/location-name?${params.toString()}`,
          { signal: controller.signal },
        );

        const result = await response.json();

        if (response.ok && result.success && result.data?.locality) {
          setCustomerLocality(result.data.locality);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Unable to resolve customer locality:", error);
        }
      }
    };

    fetchLocationName();

    return () => controller.abort();
  }, [customerLocation]);

  useEffect(() => {
    if (hasFetchedStores.current) return;

    hasFetchedStores.current = true;
    fetchStores();
  }, [fetchStores]);

  // Fetch nearby stores whenever the service or page changes.
  useEffect(() => {
    if (!customerLocation || searchQuery.trim()) return;

    const controller = new AbortController();

    const fetchNearbyStores = async () => {
      setStoresLoading(true);

      try {
        const params = new URLSearchParams({
          latitude: String(customerLocation.latitude),
          longitude: String(customerLocation.longitude),
          radius: "5",
          service: selectedService === "All Services" ? "all" : selectedService,
          page: String(currentPage),
          limit: "10",
        });

        const response = await fetch(
          `${API_BASE_URL}/api/public/stores/nearby?${params.toString()}`,
          { signal: controller.signal },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to fetch nearby stores.");
        }

        const nearbyData: StoreItem[] = result.data || [];
        setNearbyStoresError(false);
        setNearbyStores(nearbyData);
        setPagination(result.pagination || null);

        if (nearbyData.length > 0) {
          try {
            const roadResponse = await fetch(
              `${API_BASE_URL}/api/public/stores/nearby/road-distances`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  latitude: customerLocation.latitude,
                  longitude: customerLocation.longitude,
                  storeIds: nearbyData.map((store) => store._id),
                }),
                signal: controller.signal,
              },
            );

            const roadResult = await roadResponse.json();

            if (!roadResponse.ok || !roadResult.success) {
              throw new Error(
                roadResult.message || "Unable to calculate road distances.",
              );
            }

            type RoadDistanceItem = {
              _id: string;
              roadDistanceInMeters: number | null;
              roadDurationInSeconds: number | null;
            };

            const roadDistances = new Map<string, RoadDistanceItem>(
              (roadResult.data as RoadDistanceItem[]).map((item) => [
                item._id,
                item,
              ]),
            );

            const updatedStores = nearbyData.map((store) => {
              const road = roadDistances.get(store._id);

              return road
                ? {
                    ...store,
                    roadDistanceInMeters: road.roadDistanceInMeters,
                    roadDurationInSeconds: road.roadDurationInSeconds,
                  }
                : store;
            });

            setNearbyStores(updatedStores);

            sessionStorage.setItem(
              "nexopod-nearby-road-distances",
              JSON.stringify({
                latitude: customerLocation.latitude,
                longitude: customerLocation.longitude,
                stores: updatedStores.map((store) => ({
                  _id: store._id,
                  roadDistanceInMeters: store.roadDistanceInMeters,
                  roadDurationInSeconds: store.roadDurationInSeconds,
                })),
              }),
            );
          } catch (roadError) {
            if (roadError instanceof Error && roadError.name !== "AbortError") {
              console.error("Failed to calculate road distances:", roadError);
            }
          }
        }
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Failed to fetch nearby stores:", error);
          setNearbyStores([]);
          setPagination(null);
          setNearbyStoresError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setStoresLoading(false);
        }
      }
    };

    fetchNearbyStores();

    return () => controller.abort();
  }, [customerLocation, selectedService, currentPage, searchQuery]);

  // Search stores by name or physical address.
  useEffect(() => {
    const query = searchQuery.trim();

    // Empty search uses the existing nearby-store results.
    if (!query) {
      setStores([]);
      setPagination(null);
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
          page: String(currentPage),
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

        setStores(result.data || []);
        setPagination(result.pagination || null);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Store search failed:", error);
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
  }, [searchQuery, selectedService, currentPage]);

  // Search stores around the separately selected area.
  useEffect(() => {
    const area = searchedArea.trim();

    if (!area || searchQuery.trim()) {
      setAreaSearchLoading(false);
      return;
    }

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setAreaSearchLoading(true);

      try {
        const params = new URLSearchParams({
          search: area,
          service: selectedService === "All Services" ? "all" : selectedService,
          page: String(currentPage),
          limit: "10",
        });

        const response = await fetch(
          `${API_BASE_URL}/api/public/stores?${params.toString()}`,
          { signal: controller.signal },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to search this area.");
        }

        setAreaStores(result.data || []);
        setPagination(result.pagination || null);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Area store search failed:", error);
          setAreaStores([]);
          setPagination(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setAreaSearchLoading(false);
        }
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchedArea, searchQuery, selectedService, currentPage]);

  useEffect(() => {
    const query = areaSearchQuery.trim();

    const timer = window.setTimeout(() => {
      setSearchedArea(query);
      setCurrentPage(1);
    }, 400);

    return () => window.clearTimeout(timer);
  }, [areaSearchQuery]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % carouselImages.length);
    }, 3000);

    return () => window.clearInterval(timer);
  }, []);

  const filteredStores = searchQuery.trim()
    ? stores
    : searchedArea.trim()
      ? areaStores
      : nearbyStores;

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
      {/* Hero background */}
      <section className="relative z-20 -mb-[50px] overflow-visible pt-4">
        <div className="pointer-events-none absolute inset-x-0 top-0 bottom-[63px] sm:bottom-[72px] overflow-hidden bg-[#006c6b] bg-[url('/city_bg.png')] bg-cover bg-[position:center_45%]">
          <div className="absolute inset-0 bg-gradient-to-r from-[#005c5b]/40 via-transparent to-[#003f42]/20" />

          <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-b from-transparent to-(--background)" />
        </div>

        <div className="relative z-10">
          {/* Existing Navbar */}
          <Navbar />

          <div className="mx-auto max-w-7xl px-5 pb-3 pt-5 sm:px-8 sm:pb-7 sm:pt-6 lg:px-10">
            {/* Welcome */}
            <div className="mb-6">
              <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-4xl">
                Welcome to
                <br />
                <span className="text-[#19e3d0]">NexonPod</span>
              </h1>

              <div
                ref={areaSearchRef}
                className="mt-2 flex flex-wrap items-center gap-2 text-sm font-medium text-white/90 sm:text-base"
              >
                <MapPin size={18} className="shrink-0 text-[#19e3d0]" />

                <span>
                  {searchedArea
                    ? "Showing stores near:"
                    : "Your current location:"}
                </span>

                {!areaSearchOpen ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setAreaSearchQuery(searchedArea);
                        setAreaSearchOpen(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#006c6b] shadow-sm transition hover:bg-gray-100 sm:text-sm"
                    >
                      {searchedArea || customerLocality}
                      <span aria-hidden="true">⌄</span>
                    </button>

                    {searchedArea && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchedArea("");
                          setAreaSearchQuery("");
                          setAreaStores([]);
                          setAreaSearchOpen(false);
                          setCurrentPage(1);
                        }}
                        aria-label="Reset area search and return to my location"
                        title="Back to my location"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30"
                      >
                        <RotateCcw size={16} />
                      </button>
                    )}
                  </>
                ) : (
                  <div className="w-full max-w-sm space-y-2">
                    <div className="relative w-full min-w-0 max-w-[220px] sm:max-w-[280px] md:max-w-[320px]">
                      {/* Area input */}
                      <div className="relative flex items-center">
                        <Search
                          size={14}
                          className="pointer-events-none absolute left-3 text-gray-400"
                        />

                        <input
                          autoFocus
                          type="text"
                          value={areaSearchQuery}
                          onChange={(event) =>
                            setAreaSearchQuery(event.target.value)
                          }
                          placeholder="Enter area, e.g. Jayanagar"
                          className="h-8 w-full rounded-full border border-white/30 bg-white py-1 pl-8 pr-9 text-xs text-gray-900 shadow-sm outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-[#19e3d0] sm:h-9 sm:pl-9 sm:pr-10 sm:text-sm"
                        />

                        <button
                          type="button"
                          onClick={() => {
                            setAreaSearchQuery("");
                            setSearchedArea("");
                            setAreaStores([]);
                            setCurrentPage(1);
                            setAreaSearchOpen(false);
                          }}
                          aria-label="Clear area search"
                          className="absolute right-1.5 flex h-7 w-7 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 sm:right-2"
                        >
                          <X size={18} />
                        </button>
                      </div>

                      {/* Autocomplete dropdown directly below the area input */}
                      {areaSearchQuery.trim().length > 0 && (
                        <div className="absolute left-0 right-0 top-full z-[100] mt-2 max-h-64 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-2 text-gray-900 shadow-2xl">
                          <p className="px-3 py-2 text-xs font-semibold text-gray-500">
                            {areaSearchLoading
                              ? "Finding nearby shops..."
                              : `${areaStores.length} nearby shops`}
                          </p>

                          {areaSearchLoading ? (
                            <div className="px-3 py-5 text-center text-sm text-gray-500">
                              Searching nearby shops...
                            </div>
                          ) : areaStores.length > 0 ? (
                            <div className="space-y-1">
                              {areaStores.map((store) => (
                                <div
                                  key={store._id}
                                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-gray-100"
                                >
                                  {/* Shop name and address */}
                                  <button
                                    type="button"
                                    onClick={() => goToStoreDetails(store._id)}
                                    className="min-w-0 flex-1 text-left"
                                  >
                                    <p className="truncate text-sm font-semibold text-gray-800">
                                      {store.name}
                                    </p>

                                    {store.address && (
                                      <p className="mt-0.5 truncate text-xs text-gray-500">
                                        {store.address}
                                      </p>
                                    )}
                                  </button>

                                  {/* Open directions in Google Maps */}
                                  {(store.location?.coordinates ||
                                    store.address) && (
                                    <a
                                      href={
                                        store.location?.coordinates
                                          ? `https://www.google.com/maps/dir/?api=1&destination=${store.location.coordinates[1]},${store.location.coordinates[0]}`
                                          : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(store.address || "")}`
                                      }
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label={`Get directions to ${store.name}`}
                                      title="Get directions"
                                      onClick={(event) =>
                                        event.stopPropagation()
                                      }
                                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#009D87] transition hover:bg-[#009D87]/10"
                                    >
                                      <ExternalLink size={18} />
                                    </a>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            searchedArea.trim() && (
                              <p className="px-3 py-4 text-center text-sm text-gray-500">
                                No nearby shops found in this area.
                              </p>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

            </div>

            {/* Search and filters */}
            <section className="flex w-full items-center gap-2 sm:gap-3">
              <SearchBar
                value={searchQuery}
                onChange={(value) => {
                  setSearchQuery(value);
                  setCurrentPage(1);
                }}
                placeholder="Search by store name or PIN code..."
                inputType="text"
                iconSize={21}
                iconPosition="inline"
                className="h-14 min-w-0 w-full flex-1 rounded-full border border-(--border) bg-(--surface) px-5 shadow-lg backdrop-blur-md transition-colors duration-300 sm:h-[58px]"
                inputClassName="ml-3 h-full w-full py-3 text-sm text-(--text-primary) placeholder:text-(--text-secondary) transition-colors duration-300"
                onClear={
                  searchQuery || selectedService !== "All Services"
                    ? () => {
                        setSearchQuery("");
                        setSelectedService("All Services");
                        setCurrentPage(1);
                      }
                    : undefined
                }
              />

              <button
                type="button"
                onClick={() => setFilterVisible(true)}
                aria-label="Filter stores"
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#008f83] text-white shadow-lg transition hover:bg-[#00796f] sm:h-[58px] sm:w-[70px]"
              >
                <SlidersHorizontal size={22} />
              </button>

              {(searchQuery || selectedService !== "All Services") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedService("All Services");
                    setCurrentPage(1);
                  }}
                  aria-label="Reset search and filters"
                  title="Reset search and filters"
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white bg-white text-[#087d7b] shadow-lg sm:h-[58px]"
                >
                  <RotateCcw size={20} />
                </button>
              )}
            </section>
          </div>
        </div>
      </section>

      {/* Interactive map with draggable Nearby Stores panel */}
      <div className="relative z-10 isolate -mt-6">
        {locationResolved ? (
          <OlaStoreMap
            stores={filteredStores}
            customerLocation={customerLocation}
            searchActive={Boolean(searchQuery.trim() || searchedArea.trim())}
          />
        ) : (
          <section className="relative z-0 overflow-hidden rounded-none border-0 bg-transparent">
            <div className="relative">
              <div className="h-[560px] w-full sm:h-[590px] lg:h-[620px]" />

              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 bg-(--surface-secondary)">
                {/* Location pulse animation */}
                <div className="relative flex h-28 w-28 items-center justify-center">
                  <div className="absolute h-24 w-24 animate-[ping_2.4s_ease-out_infinite] rounded-full border border-teal-500/30" />

                  <div className="absolute h-16 w-16 animate-[ping_2.4s_ease-out_infinite] rounded-full border-2 border-teal-500/40 [animation-delay:0.6s]" />

                  <div className="absolute h-14 w-14 rounded-full bg-teal-500/15 shadow-[0_0_35px_rgba(20,184,166,0.25)]" />

                  <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-teal-600 shadow-[0_0_25px_rgba(20,184,166,0.55)]">
                    <MapPin
                      size={27}
                      strokeWidth={2.2}
                      className="text-white"
                    />
                  </div>
                </div>

                <div className="text-center">
                  <p className="text-sm font-semibold text-(--text-primary)">
                    Finding nearby stores
                  </p>
                  <p className="mt-1 text-xs text-(--text-secondary)">
                    Please wait while we locate NexonPod stores around you...
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        <section
          style={{ transform: `translateY(${sheetOffsetY}px)` }}
          className={`relative z-30 mx-auto -mt-20 flex w-[calc(100%-1.5rem)] max-w-[1180px] flex-col rounded-[2rem] border-0 bg-(--surface)/95 p-3 shadow-[0_12px_40px_rgba(10,60,65,0.18)] backdrop-blur-xl sm:-mt-24 sm:w-[calc(100%-2rem)] sm:p-5 ${
            isSheetDragging
              ? "transition-none"
              : "transition-transform duration-200 ease-out"
          }`}
        >
          {/* Draggable handle */}
          <div
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerUp}
            onPointerCancel={handleSheetPointerUp}
            className="mb-3 flex cursor-grab touch-none justify-center py-2 active:cursor-grabbing"
            role="button"
            aria-label="Drag nearby stores"
          >
            <span className="h-1.5 w-16 rounded-full bg-slate-400/80" />
          </div>

          {/* Header */}
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-(--text-primary) sm:text-2xl">
                Nearby Stores
              </h2>
              <p className="mt-1 text-xs text-(--text-secondary) sm:text-sm">
                Explore stores and their available services
              </p>
            </div>

            <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start">
              <span className="rounded-full bg-(--surface-secondary) px-4 py-2 text-xs font-semibold text-(--primary) sm:text-sm">
                {filteredStores.length} {filteredStores.length === 1 ? "store" : "stores"}
              </span>

              <button
                type="button"
                onClick={goToAllStores}
                className="flex items-center gap-1 rounded-full border border-(--border) px-4 py-2 text-xs font-bold text-(--primary) shadow-sm transition hover:bg-(--surface-secondary) sm:text-sm"
              >
                View All
                <ChevronRight size={17} />
              </button>
            </div>
          </div>

          {/* All stores remain visible */}
          <div className="flex flex-col gap-3 pb-3">
            {(
              searchQuery.trim()
                ? searchLoading
                : searchedArea.trim()
                  ? areaSearchLoading
                  : storesLoading
            ) ? (
              <div className="space-y-3">
                {[1, 2].map((item) => (
                  <div
                    key={item}
                    className="flex animate-pulse items-center gap-4 rounded-2xl border border-(--border) bg-(--surface) p-4"
                  >
                    <div className="h-20 w-20 shrink-0 rounded-xl bg-(--surface-secondary)" />

                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="h-4 w-2/3 rounded-full bg-(--surface-secondary)" />
                      <div className="h-3 w-full rounded-full bg-(--surface-secondary)" />
                      <div className="h-3 w-1/2 rounded-full bg-(--surface-secondary)" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredStores.length === 0 ? (
              <div className="rounded-2xl border border-(--border) bg-(--surface) py-12 text-center text-sm text-(--text-secondary)">
                {nearbyStoresError
                  ? "Unable to load nearby stores. Please try again."
                  : "No stores found."}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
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
                      className="group flex w-full shrink-0 items-center gap-3 rounded-2xl border border-(--border) bg-(--surface) p-3 text-left shadow-sm transition hover:shadow-md sm:gap-5 sm:p-4"
                    >
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-(--surface-secondary) sm:h-24 sm:w-24">
                        {storeImage ? (
                          <ImageWithFallback
                            src={storeImage}
                            alt={store.name}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <MapPin size={30} className="text-(--primary)" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-bold text-(--text-primary) sm:text-base">
                          {store.name}
                        </h3>

                        {store.address && (
                          <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-(--text-secondary)">
                            <MapPin size={14} className="mt-0.5 shrink-0" />
                            <span className="line-clamp-1 sm:line-clamp-2">
                              {store.address}
                            </span>
                          </p>
                        )}

                        {typeof distance === "number" && (
                          <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-(--primary)">
                            <MapPin size={14} />
                            {distance < 1000
                              ? `${Math.round(distance)} m away`
                              : `${(distance / 1000).toFixed(1)} km away`}
                          </p>
                        )}

                        <p className="mt-1.5 text-xs font-semibold text-(--text-secondary)">
                          Available Services
                        </p>

                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {store.services?.map((service) => (
                            <span
                              key={service}
                              className="rounded-full bg-(--surface-secondary) px-2.5 py-1 text-[10px] font-medium text-(--text-primary) sm:text-xs"
                            >
                              {service}
                            </span>
                          ))}
                        </div>
                      </div>

                      <ChevronRight
                        size={21}
                        className="shrink-0 text-(--text-primary) transition group-hover:translate-x-1"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Store Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="mb-6 flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={!pagination.hasPrevPage}
                onClick={() => setCurrentPage((page) => page - 1)}
                className="flex items-center gap-1 rounded-full border border-(--border) px-4 py-2 text-sm font-semibold text-(--primary) transition hover:bg-(--surface-secondary) disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={17} />
                Previous
              </button>

              <span className="text-sm font-semibold text-(--text-secondary)">
                Page {pagination.currentPage} of {pagination.totalPages}
              </span>

              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => setCurrentPage((page) => page + 1)}
                className="flex items-center gap-1 rounded-full border border-(--border) px-4 py-2 text-sm font-semibold text-(--primary) transition hover:bg-(--surface-secondary) disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={17} />
              </button>
            </div>
          )}

          {/* Bottom View All Stores button */}
          <div className="mt-4 flex flex-col items-center gap-2">
            <p className="text-center text-xs text-(--text-secondary) sm:text-sm">
              Click View All to browse more stores
            </p>

            <button
              type="button"
              onClick={goToAllStores}
              className="flex w-full max-w-md items-center justify-center gap-2 rounded-full bg-(--primary) px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-(--primary-hover)"
            >
              View All Stores
              <ChevronRight size={18} />
            </button>
          </div>
        </section>
      </div>

      {/* Promotional carousel */}
      <section className="relative mt-3 mb-12 overflow-hidden rounded-3xl">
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
                  alt={`NexonPod promotion ${index + 1}`}
                  className="h-full w-full object-contain lg:object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-center gap-2">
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

      {/* Location permission popup */}
      {showLocationPermissionPopup &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl bg-(--surface) p-6 text-center shadow-2xl">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-teal-500/10">
                <MapPin size={30} className="text-teal-600" />
              </div>

              <h2 className="text-xl font-bold text-(--text-primary)">
                Location Access Required
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-(--text-secondary)">
                Allow location access to discover NexonPod stores near you.
                Please enable location permission in your browser's site
                settings.
              </p>

              <button
                type="button"
                onClick={() => {
                  setShowLocationPermissionPopup(false);
                  fetchStores();
                }}
                className="mt-6 w-full rounded-xl bg-(--primary) px-5 py-3 text-sm font-bold text-white transition hover:bg-(--primary-hover)"
              >
                Try Again
              </button>

              <button
                type="button"
                onClick={() => setShowLocationPermissionPopup(false)}
                className="mt-2 w-full rounded-xl border border-(--border) px-5 py-3 text-sm font-semibold text-(--text-secondary)"
              >
                Maybe Later
              </button>
            </div>
          </div>,
          document.body,
        )}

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
                      onClick={() => {
                        setSelectedService(service);
                        setCurrentPage(1);
                      }}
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
                    setCurrentPage(1);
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
