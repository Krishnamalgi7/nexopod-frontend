"use client";

import { useEffect, useRef, useState } from "react";
import { useCustomerTheme } from "@/components/customer/CustomerThemeProvider";

interface StoreItem {
  _id: string;
  name: string;
  address?: string;
  location?: {
    type: "Point";
    coordinates: [number, number];
  };
  distanceInMeters?: number;
}

interface CustomerLocation {
  latitude: number;
  longitude: number;
}

interface OlaStoreMapProps {
  stores: StoreItem[];
  customerLocation: CustomerLocation | null;
}

const MAP_STYLES = {
  light:
    "https://api.olamaps.io/styleEditor/v1/styleEdit/styles/224b755c-c401-4470-ae6c-5e5795dfd9a7/Nexo%20style%20white",
  dark: "https://api.olamaps.io/styleEditor/v1/styleEdit/styles/224b755c-c401-4470-ae6c-5e5795dfd9a7/Nexo%20style%20Dark",
};

async function getCleanMapStyle(styleUrl: string, apiKey: string) {
  const url = new URL(styleUrl);
  url.searchParams.set("api_key", apiKey);

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(`Unable to fetch map style: HTTP ${response.status}`);
  }

  const style = await response.json();

  // Remove only the invalid 3D model layer.
  style.layers = style.layers.filter(
    (layer: { id: string }) => layer.id !== "3d_model_data",
  );

  return style;
}

export default function OlaStoreMap({
  stores,
  customerLocation,
}: OlaStoreMapProps) {
  const { theme } = useCustomerTheme();

  // Ola Maps SDK expects a style URL string.
  const currentMapStyle = MAP_STYLES[theme];

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState("");
const cleanStyleRef = useRef<any>(null);

  // Initialize Ola Maps.
  useEffect(() => {
    let cancelled = false;

    const initializeMap = async () => {
      const apiKey = process.env.NEXT_PUBLIC_OLAMAPS_API_KEY;

      if (!apiKey) {
        setMapError("Ola Maps API key is missing.");
        return;
      }

      if (!mapContainerRef.current) return;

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

        const map = await olaMaps.init({
          style: currentMapStyle,
          container: mapContainerRef.current,
          center,
          zoom: 13,
        });

        if (cancelled) {
          map.remove();
          return;
        }

        mapRef.current = map;
        // Replace the provider style with a version that excludes
        // the invalid 3D model layer.
        const cleanStyle = await getCleanMapStyle(currentMapStyle, apiKey);

        if (cancelled) {
          map.remove();
          return;
        }

        map.setStyle(cleanStyle);

        setMapReady(true);
        setMapError("");
      } catch (error) {
        console.error("Ola Maps initialization failed:", error);
        setMapError("Unable to load the map. Please try again later.");
      }
    };

    initializeMap();

    return () => {
      cancelled = true;

      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];

      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Change map style when the customer switches themes.
  useEffect(() => {
  if (!mapRef.current || !mapReady) return;

  const apiKey = process.env.NEXT_PUBLIC_OLAMAPS_API_KEY;

  if (!apiKey) return;

  let cancelled = false;

  const updateMapStyle = async () => {
    try {
      const cleanStyle = await getCleanMapStyle(
        currentMapStyle,
        apiKey,
      );

      if (cancelled || !mapRef.current) return;

      cleanStyleRef.current = cleanStyle;
      mapRef.current.setStyle(cleanStyle);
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
  useEffect(() => {
    if (!mapRef.current || !customerLocation) return;

    mapRef.current.setCenter([
      customerLocation.longitude,
      customerLocation.latitude,
    ]);
  }, [customerLocation, mapReady]);

  // Display only NexoPod store markers.
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    let cancelled = false;

    const updateMarkers = async () => {
      try {
        const { OlaMaps } = await import("olamaps-web-sdk");

        if (cancelled || !mapRef.current) return;

        markersRef.current.forEach((marker) => marker.remove());
        markersRef.current = [];

        stores.forEach((store) => {
          const coordinates = store.location?.coordinates;

          if (
            !coordinates ||
            coordinates.length !== 2 ||
            !coordinates.every(Number.isFinite)
          ) {
            return;
          }

          const popupContent = [
            store.name,
            store.address || "",
            store.distanceInMeters !== undefined
              ? `${(store.distanceInMeters / 1000).toFixed(2)} km away`
              : "",
          ]
            .filter(Boolean)
            .join(" · ");

          const popup = new OlaMaps.Popup({
            offset: [0, -25],
          }).setText(popupContent);

          const marker = new OlaMaps.Marker({
            color: "#0D9488",
          })
            .setLngLat(coordinates)
            .setPopup(popup)
            .addTo(mapRef.current);

          markersRef.current.push(marker);
        });
      } catch (error) {
        console.error("Unable to add store markers:", error);
      }
    };

    updateMarkers();

    return () => {
      cancelled = true;

      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
    };
  }, [mapReady, stores]);

  return (
    <section className="relative mb-12 overflow-hidden rounded-3xl border border-(--border) bg-(--surface)">
      {mapError ? (
        <div className="flex h-[360px] items-center justify-center px-5 text-center text-sm text-red-500">
          {mapError}
        </div>
      ) : (
        <div className="relative">
          <div
            ref={mapContainerRef}
            className="h-[360px] w-full sm:h-[420px]"
          />

          {!mapReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-(--surface-secondary)">
              <p className="text-sm text-(--text-secondary)">Loading map...</p>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center gap-2 border-t border-(--border) px-5 py-3 text-xs text-(--text-secondary) sm:px-6">
        <span className="h-3 w-3 rounded-full bg-teal-600" />
        NexoPod stores
      </div>
    </section>
  );
}
