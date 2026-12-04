"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Clock,
  Image as ImageIcon,
  ExternalLink,
  Zap,
  CalendarClock,
  CircleCheck,
  Circle,
  X,
  LoaderCircle,
  Phone,
} from "lucide-react";
import API_BASE_URL from "@/services/common/api";
import ImageWithFallback from "@/components/common/ImageWithFallback";
import WeeklyScheduleModal from "@/components/common/WeeklyScheduleModal";
import LoadingState from "@/components/common/LoadingState";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

interface DayTiming {
  isClosed: boolean;
  openTime?: string;
  closeTime?: string;
}

interface StoreImage {
  path?: string;
  url?: string;
  uri?: string;
  secure_url?: string;
}

interface StoreItem {
  _id: string;
  name: string;
  contactNumber?: string;
  address?: string;
  addressLink?: string;
  timings?: string;
  weeklyTimings?: Record<string, DayTiming>;
  services: string[];
  image?: string | StoreImage;
  images?: (string | StoreImage)[];
}

const getImageUrl = (image?: string | StoreImage): string | undefined => {
  if (typeof image === "string") {
    return image.startsWith("http") ? image : `${API_BASE_URL}${image}`;
  }

  if (image && typeof image === "object") {
    const path = image.path || image.url || image.uri || image.secure_url;

    if (path) {
      return path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
    }
  }

  return undefined;
};

function StoreDetailsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const storeId = searchParams.get("storeId");
  const initialService = searchParams.get("service");

  const [store, setStore] = useState<StoreItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeImage, setActiveImage] = useState(0);
  const [scheduleVisible, setScheduleVisible] = useState(false);
  const [selectedService, setSelectedService] = useState<string | null>(
    initialService,
  );

  useEffect(() => {
    if (!storeId) {
      setError("Store information is missing.");
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchStore = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/public/stores/${storeId}`,
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load store details.");
        }

        if (!cancelled) {
          setStore(result.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load store details.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchStore();

    return () => {
      cancelled = true;
    };
  }, [storeId]);

  const todayWeekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "Asia/Kolkata",
  })
    .format(new Date())
    .toLowerCase();

  const todayTiming = store?.weeklyTimings?.[todayWeekday];

  const isStoreClosedToday =
    !!store &&
    (!todayTiming ||
      todayTiming.isClosed ||
      !todayTiming.openTime ||
      !todayTiming.closeTime);

  const storeImages = store
    ? [store.image, ...(store.images || [])]
        .map(getImageUrl)
        .filter((uri): uri is string => Boolean(uri))
        .filter((uri, index, array) => array.indexOf(uri) === index)
    : [];

  const goToPreviousImage = () => {
    setActiveImage((current) => Math.max(0, current - 1));
  };

  const goToNextImage = () => {
    setActiveImage((current) => Math.min(storeImages.length - 1, current + 1));
  };

  const handleContinue = () => {
    if (!selectedService || !storeId) return;

    const bookingPath =
      selectedService === "Phone Charging"
        ? "/customer/create-booking/phone-charging"
        : "/customer/create-booking/pick-me-later";

    router.push(`${bookingPath}?storeId=${encodeURIComponent(storeId)}`);
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-(--background)">
        <LoadingState size={120} />
      </main>
    );
  }

  if (!store) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-(--background) px-5 text-center">
        <h2 className="text-xl font-bold text-(--text-primary)">
          {error || "Store not found"}
        </h2>
        <button
          type="button"
          onClick={() => router.back()}
          className="mt-5 rounded-full bg-(--primary) hover:bg-(--primary-hover) px-6 py-3 font-semibold text-white"
        >
          Go Back
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-(--background) px-4 pb-10 pt-3 text-(--text-primary) sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        {/* Header */}
        <header className="flex items-center gap-4 py-3">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--surface) text-(--text-primary) shadow-sm"
          >
            <ArrowLeft size={21} />
          </button>

          <h1 className="text-lg font-bold sm:text-xl">Store Details</h1>
        </header>

        {/* Store Image Carousel */}
        <section className="mt-4">
          <div className="relative mx-auto h-[250px] w-full max-w-[600px] overflow-hidden rounded-3xl border border-(--border) bg-(--surface) sm:h-[280px]">
            {storeImages.length > 0 ? (
              <ImageWithFallback
                key={storeImages[activeImage]}
                src={storeImages[activeImage]}
                alt={`${store.name} image ${activeImage + 1}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center">
                <ImageIcon size={44} className="text-(--primary)" />
                <p className="mt-2 text-sm text-(--text-secondary)">
                  No store images available
                </p>
              </div>
            )}

            {activeImage > 0 && (
              <button
                type="button"
                onClick={goToPreviousImage}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white"
              >
                <ChevronLeft size={27} />
              </button>
            )}

            {activeImage < storeImages.length - 1 && (
              <button
                type="button"
                onClick={goToNextImage}
                aria-label="Next image"
                className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white"
              >
                <ChevronRight size={27} />
              </button>
            )}

            {storeImages.length > 0 && (
              <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-4 py-2 text-sm font-semibold text-white">
                {activeImage + 1} / {storeImages.length}
              </span>
            )}
          </div>

          {storeImages.length > 1 && (
            <div className="mt-4 flex justify-center gap-2">
              {storeImages.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`Show image ${index + 1}`}
                  onClick={() => setActiveImage(index)}
                  className={`h-2.5 rounded-full transition-all ${
                    activeImage === index
                      ? "w-11 bg-(--primary)"
                      : "w-2.5 bg-(--border)"
                  }`}
                />
              ))}
            </div>
          )}
        </section>

        {isStoreClosedToday && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#F2D3A0] bg-[#FFF8E8] p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCECCF] text-[#B7791F]">
              <Clock size={20} />
            </div>

            <div>
              <p className="text-sm font-bold text-[#946117]">
                This store is closed today.
              </p>
              <p className="mt-1 text-xs leading-5 text-[#9A752F]">
                This store is closed today. Please check the weekly schedule for
                operating hours.
              </p>
            </div>
          </div>
        )}

        {/* Store Information Card */}
        <section className="mt-5 rounded-3xl border border-(--border) bg-(--surface) p-5 shadow-sm sm:p-6">
          <h2 className="text-xl font-bold text-(--text-primary) sm:text-2xl">
            {store.name}
          </h2>

          <div className="mt-5 space-y-5">
            {/* Store Address */}
            {store.address && (
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                  <MapPin size={19} />
                </div>

                <div className="min-w-0 pt-0.5">
                  <p className="text-sm font-semibold text-(--text-primary)">
                    Address
                  </p>
                  <p className="mt-1 text-sm leading-5 text-(--text-secondary)">
                    {store.address}
                  </p>
                </div>
              </div>
            )}

            {/* Contact Number */}
            {store.contactNumber && (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                  <Phone size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-(--text-primary)">
                    Contact Number
                  </p>
                  <a
                    href={`tel:${store.contactNumber}`}
                    className="mt-1 inline-block text-sm font-medium text-(--primary) hover:underline"
                  >
                    {store.contactNumber}
                  </a>
                </div>
              </div>
            )}

            {/* Weekly Schedule */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                <Clock size={19} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-(--text-primary)">
                  Store Hours
                </p>
                <button
                  type="button"
                  onClick={() => setScheduleVisible(true)}
                  className="mt-1 text-sm font-medium text-(--primary) hover:underline"
                >
                  View weekly schedule
                </button>
              </div>

              <ChevronRight size={19} className="text-(--text-secondary)" />
            </div>
          </div>

          {/* Store Location Button */}
          <div className="mt-5 border-t border-(--border) pt-4">
            <button
              type="button"
              disabled={!store.addressLink}
              onClick={() => {
                if (store.addressLink) {
                  window.open(
                    store.addressLink,
                    "_blank",
                    "noopener,noreferrer",
                  );
                }
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-(--surface-secondary) px-4 py-3 text-sm font-semibold text-(--primary) transition hover:bg-(--border) disabled:opacity-50"
            >
              View Store Location
              <ExternalLink size={17} />
            </button>
          </div>
        </section>

        {/* Choose a Service */}
        <section className="mt-8">
          <h2 className="text-xl font-bold sm:text-2xl">Choose a Service</h2>

          <p className="mt-1 text-sm text-(--text-secondary) sm:text-base">
            Select one service to continue
          </p>

          <div className="mt-5 space-y-4">
            {store.services?.map((item) => {
              const isSelected = selectedService === item;
              const isPhoneCharging = item === "Phone Charging";

              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setSelectedService(item)}
                  className={`w-full rounded-[20px] border bg-(--surface) p-4 text-left transition ${
                    isSelected
                      ? "border-2 border-(--primary)"
                      : "border border-(--border)"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-(--surface-secondary) text-(--primary)">
                      {isPhoneCharging ? (
                        <Zap size={39} />
                      ) : (
                        <CalendarClock size={39} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-(--text-primary) sm:text-lg">
                        {item}
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-(--text-secondary) sm:text-base">
                        {isPhoneCharging
                          ? "Charge your phone while you relax"
                          : "Store now and collect later"}
                      </p>
                    </div>

                    {isSelected ? (
                      <CircleCheck
                        size={27}
                        className="shrink-0 text-(--primary)"
                      />
                    ) : (
                      <Circle
                        size={27}
                        className="shrink-0 text-(--text-secondary)"
                      />
                    )}
                  </div>

                  {isSelected && (
                    <span className="mt-3 inline-block rounded-full bg-(--surface-secondary) px-3 py-1 text-xs font-semibold text-(--primary)">
                      Selected
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleContinue}
            disabled={!selectedService}
            className={`mt-5 h-14 w-full rounded-2xl text-base font-bold text-white transition ${
              selectedService
                ? "bg-(--primary) hover:bg-(--primary-hover)"
                : "cursor-not-allowed bg-(--border)"
            }`}
          >
            Continue →
          </button>

          <p className="mt-4 text-center text-sm text-(--text-secondary)">
            You can select only one service at a time
          </p>
        </section>
      </div>

      {/* Weekly Schedule Modal */}
      {scheduleVisible && store && (
        <WeeklyScheduleModal
          storeName={store.name}
          weeklyTimings={store.weeklyTimings}
          onClose={() => setScheduleVisible(false)}
        />
      )}
    </main>
  );
}

export default function StoreDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-(--background)">
          Loading store details...
        </div>
      }
    >
      <StoreDetailsContent />
    </Suspense>
  );
}
