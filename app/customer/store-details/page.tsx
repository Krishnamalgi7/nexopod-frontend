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

  Phone,
  Store,
  CircleExclamationPoint,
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

function parseStoreTime(value?: string): number | null {
  if (!value) return null;

  const match = value.trim().match(
    /^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i,
  );

  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3]?.toUpperCase();

  if (hours > 23 || minutes > 59) return null;

  if (period) {
    if (hours < 1 || hours > 12) return null;
    hours = (hours % 12) + (period === "PM" ? 12 : 0);
  }

  return hours * 60 + minutes;
}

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

  const todayTiming = weeklyTimings[today];

  if (!todayTiming) return null;

  return !todayTiming.isClosed;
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
  const isQrEntry = searchParams.get("source") === "qr";

  const [store, setStore] = useState<StoreItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
const [currentTime, setCurrentTime] = useState(() => new Date());

useEffect(() => {
  const timer = window.setInterval(() => {
    setCurrentTime(new Date());
  }, 30000);

  return () => window.clearInterval(timer);
}, []);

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

    const storeOpenStatus = store
  ? (() => {
      const today = new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        timeZone: "Asia/Kolkata",
      })
        .format(new Date())
        .toLowerCase();

      const timing = store.weeklyTimings?.[today];

      return timing ? !timing.isClosed : null;
    })()
  : null;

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
        : "/customer/create-booking/pick-me-later/options";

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
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-(--border) bg-(--surface) text-(--text-primary) shadow-sm transition hover:bg-(--surface-secondary)"
          >
            <ArrowLeft size={23} />
          </button>

                    <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-(--surface-secondary) text-(--primary)">
                <Store size={30} />
              </div>

              <h2 className="text-xl font-extrabold text-(--text-primary) sm:text-2xl">
                Store Details
              </h2>
            </div>

            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold ${
                storeOpenStatus === true
                  ? "bg-emerald-500/10 text-emerald-600"
                  : storeOpenStatus === false
                    ? "bg-red-500/10 text-red-600"
                    : "bg-gray-500/10 text-gray-500"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  storeOpenStatus === true
                    ? "bg-emerald-500"
                    : storeOpenStatus === false
                      ? "bg-red-500"
                      : "bg-gray-500"
                }`}
              />
              {storeOpenStatus === true
                ? "Open"
                : storeOpenStatus === false
                  ? "Closed"
                  : "Hours unavailable"}
            </span>
          </div>
        </header>

        {/* Store Image Carousel */}
        <section className="mt-4">
          <div className="relative mx-auto h-[200px] w-full max-w-[600px] overflow-hidden rounded-3xl border border-(--border) bg-(--surface) sm:h-[280px]">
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

        {/* Get Directions */}
        <div className="mt-4">
          <button
            type="button"
            disabled={!store.addressLink}
            onClick={() => {
              if (store.addressLink) {
                window.open(store.addressLink, "_blank", "noopener,noreferrer");
              }
            }}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-(--primary) px-4 py-3 text-sm font-bold text-(--surface) transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MapPin size={19} />
            Get Directions
            <ExternalLink size={16} />
          </button>
        </div>

        {/* Choose a Service */}
        {isQrEntry ? (
          <section className="mt-8">
            <div className="border-l-4 border-(--primary) pl-4">
              <h2 className="text-2xl font-bold text-(--text-primary) sm:text-2xl">
                Choose a Service
              </h2>
              <p className="mt-1 text-sm text-(--text-secondary) sm:text-base">
                Select one service to continue
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {store.services?.map((item) => {
                const isSelected = selectedService === item;
                const isPhoneCharging = item === "Phone Charging";

                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setSelectedService(item)}
                    aria-pressed={isSelected}
                    className={`flex min-h-[100px] w-full items-center gap-4 rounded-[22px] border bg-(--surface) p-4 text-left shadow-sm transition ${
                      isSelected
                        ? "border-2 border-(--primary)"
                        : "border-(--border) hover:border-(--primary)"
                    }`}
                  >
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

                      <p className="mt-1 text-sm leading-5 text-(--text-secondary)">
                        {isPhoneCharging
                          ? "Charge your phone while you relax"
                          : "Store now and collect later at your convenience"}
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
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleContinue}
              disabled={!selectedService}
              className={`mt-6 flex h-14 w-full items-center justify-center gap-3 rounded-full text-base font-bold text-white transition ${
                selectedService
                  ? "bg-(--primary) hover:bg-(--primary-hover)"
                  : "cursor-not-allowed bg-(--border)"
              }`}
            >
              Continue
              <ChevronRight size={23} />
            </button>

            <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-(--text-secondary)">
              <CircleExclamationPoint size={16} />
              You can select only one service at a time
            </p>
          </section>
        ) : (
         <section className="mt-8">
  <div className="border-l-4 border-(--primary) pl-4">
    <h2 className="text-2xl font-bold text-(--text-primary)">
      Choose a Service
    </h2>
    <p className="mt-1 text-sm text-(--text-secondary)">
      Select a service to see how the booking process works.
    </p>
  </div>

  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
    {store.services?.map((item) => {
      const isPhoneCharging = item === "Phone Charging";

      return (
        <button
          key={item}
          type="button"
          onClick={() => {
            if (!storeId) return;

            const metaPath = isPhoneCharging
              ? "/customer/booking-meta/phon-charging-meta"
              : "/customer/booking-meta/pick-me-later-meta";

            router.push(
              `${metaPath}?storeId=${encodeURIComponent(storeId)}`,
            );
          }}
          className="flex min-h-[100px] w-full items-center gap-4 rounded-[22px] border border-(--border) bg-(--surface) p-4 text-left shadow-sm transition hover:border-(--primary)"
        >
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

            <p className="mt-1 text-sm leading-5 text-(--text-secondary)">
              {isPhoneCharging
                ? "Charge your phone while you relax"
                : "Store now and collect later at your convenience"}
            </p>
          </div>

          <ChevronRight
            size={24}
            className="shrink-0 text-(--text-secondary)"
          />
        </button>
      );
    })}
  </div>

  <div className="mt-6 rounded-2xl border border-(--border) bg-(--surface) p-5 text-center">
    <p className="text-sm text-(--text-secondary)">
      To book a service, scan the store QR code at the shop.
    </p>

    <button
      type="button"
      onClick={() => router.push("/customer/qr-scanner")}
      className="mt-4 rounded-full bg-(--primary) px-6 py-3 text-sm font-bold text-white transition hover:bg-(--primary-hover)"
    >
      Scan QR Code
    </button>
  </div>
</section>
        )}

        {/* Store Details Card */}
        <section className="mt-8 rounded-3xl border border-(--border) bg-(--surface) p-5 shadow-sm sm:p-6">
          {/* Card Header */}
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-(--surface-secondary) text-(--primary)">
              <Store size={30} />
            </div>

            <h2 className="text-xl font-extrabold text-(--text-primary) sm:text-2xl">
              Store Details
            </h2>
          </div>

          {/* Store Information */}
          <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3 md:divide-x md:divide-(--border)">
            {/* Address */}
            <div className="flex min-w-0 items-start gap-3 md:pr-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                <MapPin size={21} />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-bold text-(--text-secondary)">
                  Address
                </p>
                <p className="mt-1 break-words text-sm font-medium text-(--text-primary)">
                  {store.address || "Address not available"}
                </p>
              </div>
            </div>

            {/* Contact Number */}
            <div className="flex min-w-0 items-start gap-3 md:px-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                <Phone size={21} />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-bold text-(--text-secondary)">
                  Contact Number
                </p>

                {store.contactNumber ? (
                  <a
                    href={`tel:${store.contactNumber}`}
                    className="mt-1 inline-block break-all text-sm font-medium text-(--text-primary) hover:text-(--primary)"
                  >
                    {store.contactNumber}
                  </a>
                ) : (
                  <p className="mt-1 text-sm text-(--text-secondary)">
                    Not available
                  </p>
                )}
              </div>
            </div>

            {/* Store Hours */}
            <div className="flex min-w-0 items-start gap-3 md:pl-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                <Clock size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-(--text-secondary)">
                  Store Hours
                </p>

                <button
                  type="button"
                  onClick={() => setScheduleVisible(true)}
                  className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-(--primary) hover:underline"
                >
                  View weekly schedule
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </div>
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
