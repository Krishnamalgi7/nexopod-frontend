"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useCustomerTheme } from "@/components/customer/CustomerThemeProvider";
import { useRouter } from "next/navigation";
import API_BASE_URL from "@/services/common/api";
import { MapPin } from "lucide-react";

interface StoreItem {
  _id: string;
  name: string;
  address?: string;
  addressLink?: string;
  services: string[];
  weeklyTimings?: Record<
    string,
    {
      isClosed: boolean;
      openTime?: string;
      closeTime?: string;
    }
  >;
  image?: unknown;
  images?: unknown[];
  location?: {
    type: "Point";
    coordinates: [number, number];
  };
  distanceInMeters?: number;
  roadDistanceInMeters?: number | null;
  roadDurationInSeconds?: number | null;
}

interface CustomerLocation {
  latitude: number;
  longitude: number;
}

interface OlaStoreMapProps {
  stores: StoreItem[];
  customerLocation: CustomerLocation | null;
  searchActive: boolean;
}

const MAP_STYLES = {
  light: "/api/ola-map-style?theme=light",
  dark: "/api/ola-map-style?theme=dark",
};

function getStoreOpenStatus(
  weeklyTimings?: StoreItem["weeklyTimings"],
): boolean | null {
  if (!weeklyTimings) return null;

  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "Asia/Kolkata",
  })
    .format(new Date())
    .toLowerCase();

  const timing = weeklyTimings[today];

  return timing ? !timing.isClosed : null;
}

async function getCleanMapStyle(styleUrl: string, apiKey: string) {
  const url = new URL(styleUrl);
  url.searchParams.set("api_key", apiKey);

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(`Unable to fetch map style: HTTP ${response.status}`);
  }

  const style = await response.json();

  // Remove all layers that reference the unavailable 3D model source layer.
  style.layers = style.layers.filter(
    (layer: { id?: string; "source-layer"?: string }) =>
      layer.id !== "3d_model_data" && layer["source-layer"] !== "3d_model",
  );

  return style;
}

export default function OlaStoreMap({
  stores,
  customerLocation,
  searchActive,
}: OlaStoreMapProps) {
  const { theme } = useCustomerTheme();
  const router = useRouter();
  const pathname = usePathname();
  // Ola Maps SDK expects a style URL string.
  const currentMapStyle = MAP_STYLES[theme];

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const distanceTextRefs = useRef<Map<string, HTMLElement>>(new Map());
  const storeLabelRefs = useRef<Map<string, HTMLElement>>(new Map());
  const customerMarkerRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState("");
  // Allows the customer to retry map initialization.
  const [retryCount, setRetryCount] = useState(0);
  const cleanStyleRef = useRef<any>(null);
  const appliedStyleUrlRef = useRef("");

  const storesSignature = JSON.stringify(
    stores.map((store) => ({
      id: store._id,
      coordinates: store.location?.coordinates,
    })),
  );

  const storesRef = useRef(stores);

  useEffect(() => {
    storesRef.current = stores;
  }, [stores]);

  // Initialize Ola Maps.
  useEffect(() => {
    setMapReady(false);
    let cancelled = false;
    let loadTimedOut = false;
    let loadTimeout: ReturnType<typeof setTimeout> | undefined;

    // Start timeout before SDK initialization.
    loadTimeout = setTimeout(() => {
      loadTimedOut = true;
      setMapError("We are expiencing high traffic kindly browse the nearby stores below");
    }, 15000);

    const initializeMap = async () => {
      const apiKey = process.env.NEXT_PUBLIC_OLAMAPS_API_KEY;

      if (!apiKey) {
        if (loadTimeout) clearTimeout(loadTimeout);
        setMapError("Ola Maps API key is missing.");
        return;
      }

      if (!mapContainerRef.current) {
        if (loadTimeout) clearTimeout(loadTimeout);
        return;
      }

      try {
        const { OlaMaps } = await import("olamaps-web-sdk");

        if (cancelled || !mapContainerRef.current) return;

        const olaMaps = new OlaMaps({ apiKey });

        const firstStore = stores.find(
          (store) =>
            store.location?.coordinates?.length === 2 &&
            store.location.coordinates.every(Number.isFinite),
        );

        const center: [number, number] = customerLocation
          ? [customerLocation.longitude, customerLocation.latitude]
          : firstStore
            ? firstStore.location!.coordinates
            : [77.5946, 12.9716];

        const cleanStyleUrl = new URL(
          currentMapStyle,
          window.location.origin,
        ).toString();

        if (cancelled || !mapContainerRef.current) return;

        cleanStyleRef.current = cleanStyleUrl;

        const map = await olaMaps.init({
          style: cleanStyleUrl,
          container: mapContainerRef.current,
          center,
          zoom: 15,
        });

        if (cancelled) {
          map.remove();
          return;
        }

        mapRef.current = map;

        // Handle both cases: map loads before or after listener registration.
        let readyHandled = false;

        const handleMapReady = () => {
          if (cancelled || readyHandled || loadTimedOut) return;

          readyHandled = true;

          if (loadTimeout) clearTimeout(loadTimeout);

          appliedStyleUrlRef.current = currentMapStyle;
          setMapReady(true);
          setMapError("");
        };

        map.once("load", handleMapReady);

        // The load event may already have fired before the listener was added.
        if (map.loaded()) {
          handleMapReady();
        }
      } catch (error) {
        if (loadTimeout) clearTimeout(loadTimeout);

        console.error("Ola Maps initialization failed:", error);
        setMapError("Unable to load the map. Please try again later.");
      }
    };

    initializeMap();

    return () => {
      cancelled = true;

      if (loadTimeout) clearTimeout(loadTimeout);

      customerMarkerRef.current?.remove();
      customerMarkerRef.current = null;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];

      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [retryCount]);

  // Recalculate map dimensions when returning to the Home page.
  useEffect(() => {
    if (pathname !== "/customer/home" || !mapReady || !mapRef.current) {
      return;
    }

    const frameId = requestAnimationFrame(() => {
      mapRef.current?.resize();
    });

    return () => cancelAnimationFrame(frameId);
  }, [pathname, mapReady]);

  // Change map style when the customer switches themes.
  useEffect(() => {
    if (!mapRef.current || !mapReady) return;
    if (appliedStyleUrlRef.current === currentMapStyle) return;
    const apiKey = process.env.NEXT_PUBLIC_OLAMAPS_API_KEY;

    if (!apiKey) return;

    let cancelled = false;

    const updateMapStyle = async () => {
      try {
        const cleanStyleUrl = new URL(currentMapStyle, window.location.origin);

        cleanStyleUrl.searchParams.set("api_key", apiKey);

        if (cancelled || !mapRef.current) return;

        cleanStyleRef.current = cleanStyleUrl.toString();
        mapRef.current.setStyle(cleanStyleUrl.toString());
        appliedStyleUrlRef.current = currentMapStyle;
      } catch (error) {
        console.error("Unable to change Ola Maps theme:", error);
      }
    };

    updateMapStyle();

    return () => {
      cancelled = true;
    };
  }, [currentMapStyle, mapReady]);

  // Recenter the map when customer location becomes available.
  // Display and update the customer's current location.
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    let cancelled = false;

    const updateCustomerLocation = async () => {
      try {
        const { OlaMaps } = await import("olamaps-web-sdk");

        if (cancelled || !mapRef.current) return;

        // Remove the pointer if location is unavailable.
        if (!customerLocation) {
          customerMarkerRef.current?.remove();
          customerMarkerRef.current = null;
          return;
        }

        const coordinates: [number, number] = [
          customerLocation.longitude,
          customerLocation.latitude,
        ];

        // Create the customer pointer only once.
        if (!customerMarkerRef.current) {
          const markerElement = document.createElement("div");

          markerElement.style.width = "50px";
          markerElement.style.height = "50px";
          markerElement.style.borderRadius = "50%";
          markerElement.style.display = "flex";
          markerElement.style.alignItems = "center";
          markerElement.style.justifyContent = "center";
          markerElement.style.position = "relative";

          const pulse = document.createElement("div");
          pulse.style.position = "absolute";
          pulse.style.width = "100%";
          pulse.style.height = "100%";
          pulse.style.borderRadius = "50%";
          pulse.style.background = "rgba(66, 133, 244, 0.22)";
          pulse.style.animation =
            "customer-location-pulse 2s ease-out infinite";

          const glow = document.createElement("div");
          glow.style.position = "absolute";
          glow.style.width = "32px";
          glow.style.height = "32px";
          glow.style.borderRadius = "50%";
          glow.style.background = "rgba(66, 133, 244, 0.25)";
          glow.style.boxShadow = "0 0 12px 5px rgba(66, 133, 244, 0.35)";

          const innerDot = document.createElement("div");
          innerDot.style.position = "relative";
          innerDot.style.zIndex = "1";
          innerDot.style.width = "16px";
          innerDot.style.height = "16px";
          innerDot.style.borderRadius = "50%";
          innerDot.style.background = "#4285F4";
          innerDot.style.border = "2px solid white";
          innerDot.style.boxShadow = "0 1px 5px rgba(0,0,0,0.35)";

          markerElement.append(pulse, glow, innerDot);

          customerMarkerRef.current = new OlaMaps.Marker({
            element: markerElement,
            anchor: "center",
          })
            .setLngLat(coordinates)
            .addTo(mapRef.current);
        } else {
          // Update position when location changes.
          customerMarkerRef.current.setLngLat(coordinates);
        }

        // Keep the customer pointer centered in the visible map area,
        // accounting for the Nearby Stores panel covering the bottom.
        mapRef.current.setPadding({
          top: 0,
          right: 0,
          bottom: window.innerWidth < 640 ? 5 : 10,
          left: 0,
        });

        mapRef.current.setCenter(coordinates);
      } catch (error) {
        console.error("Unable to update customer location:", error);
      }
    };

    updateCustomerLocation();

    return () => {
      cancelled = true;
    };
  }, [customerLocation, mapReady]);

  // Display only NexonPod store markers.
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    let cancelled = false;

    const updateMarkers = async () => {
      try {
        const { OlaMaps } = await import("olamaps-web-sdk");

        if (cancelled || !mapRef.current) return;

        markersRef.current.forEach((marker) => marker.remove());
        markersRef.current = [];
        distanceTextRefs.current.clear();
        storeLabelRefs.current.clear();
        storesRef.current.forEach((store) => {
          const coordinates = store.location?.coordinates;

          if (
            !coordinates ||
            coordinates.length !== 2 ||
            !coordinates.every(Number.isFinite)
          ) {
            return;
          }

          // Resolve the store image URL.
          const imageValue = store.image;

          const imageObject =
            imageValue && typeof imageValue === "object"
              ? (imageValue as Record<string, unknown>)
              : null;

          const imagePath =
            typeof imageValue === "string"
              ? imageValue
              : typeof imageObject?.path === "string"
                ? imageObject.path
                : typeof imageObject?.url === "string"
                  ? imageObject.url
                  : typeof imageObject?.uri === "string"
                    ? imageObject.uri
                    : typeof imageObject?.secure_url === "string"
                      ? imageObject.secure_url
                      : undefined;

          const imageUrl = imagePath
            ? imagePath.startsWith("http")
              ? imagePath
              : `${API_BASE_URL}${imagePath}`
            : "/FallBack.png";

          // Format distance.
          const distance =
            (store.roadDistanceInMeters ?? store.distanceInMeters) !== undefined
              ? (store.roadDistanceInMeters ?? store.distanceInMeters)! < 1000
                ? `${Math.round(
                    store.roadDistanceInMeters ?? store.distanceInMeters!,
                  )} m away`
                : `${(
                    (store.roadDistanceInMeters ?? store.distanceInMeters!) /
                    1000
                  ).toFixed(1)} km away`
              : "";

          // Preview card.
          const preview = document.createElement("button");
          preview.type = "button";
          preview.className =
            "flex w-[230px] items-center gap-2 rounded-xl border border-gray-200 bg-white p-2 text-left shadow-lg transition hover:shadow-xl";

          // Store image.
          const image = document.createElement("img");
          image.src = imageUrl;
          image.alt = store.name;
          image.className = "h-10 w-10 shrink-0 rounded-lg object-cover";
          image.onerror = () => {
            image.src = "/FallBack.png";
          };

          // Store information.
          const information = document.createElement("div");
          information.className = "min-w-0 flex-1";

          const storeName = document.createElement("p");
          storeName.textContent = store.name;
          storeName.className = "truncate text-xs font-semibold text-gray-900";

          const distanceText = document.createElement("p");
          distanceText.textContent = distance;
          distanceText.className = "text-[10px] text-gray-500";
          distanceTextRefs.current.set(store._id, distanceText);

          const servicesText = document.createElement("p");
          servicesText.textContent = (store.services || []).join(" · ");
          servicesText.className =
            "mt-0.5 truncate text-[9px] font-medium text-teal-700";

          const statusText = document.createElement("p");
          const isOpen = getStoreOpenStatus(store.weeklyTimings);

          statusText.textContent =
            isOpen === null
              ? "Hours unavailable"
              : isOpen
                ? "● Open"
                : "● Closed";

          statusText.style.fontSize = "10px";
          statusText.style.fontWeight = "700";
          statusText.style.color =
            isOpen === null ? "#6B7280" : isOpen ? "#059669" : "#DC2626";

          information.append(storeName, statusText, distanceText, servicesText);

          // Right chevron.
          const chevron = document.createElement("span");
          chevron.textContent = "›";
          chevron.className = "shrink-0 text-xl font-semibold text-teal-600";

          preview.append(image, information, chevron);

          // Navigate to store details when preview is clicked.
          preview.addEventListener("click", (event) => {
            event.stopPropagation();

            router.push(
              `/customer/store-details?storeId=${encodeURIComponent(store._id)}`,
            );
          });

          const popup = new OlaMaps.Popup({
            offset: [0, -25],
            closeButton: false,
            closeOnClick: true,
            className: "nexopod-store-popup",
          }).setDOMContent(preview);

          popup.on("open", () => {
            const handleOutsideClick = (event: PointerEvent) => {
              const target = event.target;

              if (!(target instanceof Node)) return;

              // Keep the preview open when clicking the card or its marker.
              if (preview.contains(target) || markerElement.contains(target)) {
                return;
              }

              popup.remove();
            };

            document.addEventListener("pointerdown", handleOutsideClick);

            popup.once("close", () => {
              document.removeEventListener("pointerdown", handleOutsideClick);
            });
          });

          // Store marker with name label.
          const markerContainer = document.createElement("div");

          markerContainer.style.display = "flex";
          markerContainer.style.flexDirection = "column";
          markerContainer.style.alignItems = "center";
          markerContainer.style.cursor = "pointer";
          markerContainer.style.gap = "0px";

          // Store name label.
          const nameLabel = document.createElement("div");
          nameLabel.textContent = store.name;
          storeLabelRefs.current.set(store._id, nameLabel);
          nameLabel.style.color = theme === "dark" ? "#ffffff" : "#111827";
          nameLabel.style.fontSize = "12px";
          nameLabel.style.fontWeight = "700";
          nameLabel.style.whiteSpace = "nowrap";
          nameLabel.style.textShadow =
            theme === "dark"
              ? "0 1px 4px rgba(0,0,0,0.9)"
              : "0 1px 4px rgba(255,255,255,0.9)";
          nameLabel.style.marginBottom = "-20px";
          nameLabel.style.position = "relative";
          nameLabel.style.zIndex = "1";

          // Existing NexonPod marker image.
          const markerElement = document.createElement("img");
          markerElement.src = "/nexopod-marker.png";
          markerElement.alt = "NexonPod store";
          markerElement.style.width = "90px";
          markerElement.style.height = "90px";
          markerElement.style.objectFit = "contain";

          markerContainer.append(nameLabel, markerElement);

          const marker = new OlaMaps.Marker({
            element: markerContainer,
            anchor: "bottom",
          })
            .setLngLat(coordinates)
            .setPopup(popup)
            .addTo(mapRef.current);

          markersRef.current.push(marker);
        });

        // Fit the map to all searched store locations.
        if (searchActive) {
          const searchedCoordinates = storesRef.current
            .map((store) => store.location?.coordinates)
            .filter(
              (coordinates): coordinates is [number, number] =>
                !!coordinates &&
                coordinates.length === 2 &&
                coordinates.every(Number.isFinite),
            );

          if (searchedCoordinates.length === 1) {
            mapRef.current.setCenter(searchedCoordinates[0]);
            mapRef.current.setZoom(14);
          } else if (searchedCoordinates.length > 1) {
            const bounds = searchedCoordinates.reduce(
              (bounds, coordinates) => bounds.extend(coordinates),
              new OlaMaps.LngLatBounds(
                searchedCoordinates[0],
                searchedCoordinates[0],
              ),
            );

            mapRef.current.fitBounds(bounds, {
              padding: 60,
              maxZoom: 14,
              duration: 800,
            });
          }
        }

        // Return to the customer's location when search is cleared.
        else if (customerLocation) {
          mapRef.current.easeTo({
            center: [customerLocation.longitude, customerLocation.latitude],
            zoom: 14.5,
            duration: 800,
          });
        }
      } catch (error) {
        console.error("Unable to add store markers:", error);
      }
    };

    updateMarkers();

    return () => {
      cancelled = true;

      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      distanceTextRefs.current.clear();
      storeLabelRefs.current.clear();
    };
  }, [mapReady, storesSignature, searchActive]);

  // Update store label colors without rebuilding markers.
  useEffect(() => {
    storeLabelRefs.current.forEach((label) => {
      label.style.color = theme === "dark" ? "#ffffff" : "#111827";

      label.style.textShadow =
        theme === "dark"
          ? "0 1px 4px rgba(0,0,0,0.9)"
          : "0 1px 4px rgba(255,255,255,0.9)";
    });
  }, [theme]);

  // Update popup distances without rebuilding store markers.
  useEffect(() => {
    stores.forEach((store) => {
      const distanceText = distanceTextRefs.current.get(store._id);

      if (!distanceText) return;

      const distance = store.roadDistanceInMeters ?? store.distanceInMeters;

      if (distance === undefined || distance === null) {
        distanceText.textContent = "";
      } else if (distance < 1000) {
        distanceText.textContent = `${Math.round(distance)} m away`;
      } else {
        distanceText.textContent = `${(distance / 1000).toFixed(1)} km away`;
      }
    });
  }, [stores]);

  return (
    <section className="relative z-0 overflow-hidden rounded-none border-0 bg-transparent">
      {mapError ? (
        <div className="flex h-[360px] flex-col items-center justify-center gap-3 px-5 text-center">
          <p className="text-sm text-red-500">{mapError}</p>

          <button
            type="button"
            onClick={() => {
              setMapError("");
              setMapReady(false);
              setRetryCount((current) => current + 1);
            }}
            className="rounded-xl bg-(--primary) px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Retry
          </button>

          <p className="text-xs text-(--text-secondary)">
            Map is only pointing out the marker you can still browse the nearby stores below.
          </p>
        </div>
      ) : (
        <div className="relative">
          <div className="relative">
            <div
              ref={mapContainerRef}
              className="h-[560px] w-full sm:h-[590px] lg:h-[620px]"
            />

            {/* Map zoom controls */}
            <div className="absolute right-4 top-36 z-[100] flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  const map = mapRef.current;
                  if (!map) return;

                  map.easeTo({
                    zoom: map.getZoom() + 1,
                    duration: 300,
                  });
                }}
                className="flex h-10 w-10 items-center justify-center text-xl font-semibold text-gray-700 transition hover:bg-gray-100"
                aria-label="Zoom in"
              >
                +
              </button>

              <div className="h-px bg-gray-200" />

              <button
                type="button"
                onClick={() => mapRef.current?.zoomOut({ duration: 300 })}
                className="flex h-10 w-10 items-center justify-center text-xl font-semibold text-gray-700 transition hover:bg-gray-100"
                aria-label="Zoom out"
              >
                −
              </button>
            </div>
          </div>

          {!mapReady && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 bg-(--surface-secondary)">
              {/* Location pulse animation */}
              <div className="relative flex h-28 w-28 items-center justify-center">
                {/* Outer pulse */}
                <div className="absolute h-24 w-24 rounded-full border border-teal-500/30 animate-[ping_2.4s_ease-out_infinite]" />

                {/* Middle pulse */}
                <div className="absolute h-16 w-16 rounded-full border-2 border-teal-500/40 animate-[ping_2.4s_ease-out_infinite] [animation-delay:0.6s]" />

                {/* Inner glow */}
                <div className="absolute h-14 w-14 rounded-full bg-teal-500/15 shadow-[0_0_35px_rgba(20,184,166,0.25)]" />

                {/* Location pin */}
                <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-teal-600 shadow-[0_0_25px_rgba(20,184,166,0.55)]">
                  <MapPin size={27} strokeWidth={2.2} className="text-white" />
                </div>
              </div>

              {/* Loading text */}
              <div className="text-center">
                <p className="text-sm font-semibold text-(--text-primary)">
                  Finding nearby stores
                </p>
                <p className="mt-1 text-xs text-(--text-secondary)">
                  Please wait while we locate NexonPod stores around you...
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
