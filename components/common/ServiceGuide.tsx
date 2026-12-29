"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BatteryCharging,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock3,
  ExternalLink,
  MapPin,
  Package,
  Phone,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Store,
  Zap,
} from "lucide-react";
import WeeklyScheduleModal from "@/components/common/WeeklyScheduleModal";
import LoadingState from "@/components/common/LoadingState";

interface DayTiming {
  isClosed: boolean;
  openTime?: string;
  closeTime?: string;
}

interface ChargingSlot {
  slotNumber: number;
  isOccupied: boolean;
  isAvailable: boolean;
  bookedRanges: {
    startAt: string;
    serviceEndAt: string;
  }[];
}

interface StoreData {
  name: string;
  address?: string;
  contactNumber?: string;
  services: string[];
  weeklyTimings?: Record<string, DayTiming>;
}


interface Props {
  storeId: string | null;
  service: "Phone Charging" | "Pick Me Later";
  steps: {
    title: string;
    body: string;
    points?: string[];
    example?: React.ReactNode;
  }[];
  notes: string[];
  icons: React.ComponentType<{ size?: number }>[];
  prices?: Record<number, number>;
}

export default function ServiceGuide({ storeId, service, prices = {} }: Props) {
  const router = useRouter();

  const [store, setStore] = useState<StoreData | null>(null);
  const [loading, setLoading] = useState(true);
    const [scheduleVisible, setScheduleVisible] = useState(false);

  // Phone charging slot availability
  const [chargingSlots, setChargingSlots] = useState<ChargingSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [lastSlotsUpdated, setLastSlotsUpdated] = useState<Date | null>(null);
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [refreshingSlots, setRefreshingSlots] = useState(false);

  useEffect(() => {
    if (service !== "Phone Charging" || !storeId) return;

    let active = true;

    const fetchSlots = async (showLoading = false) => {
      if (showLoading && active) setSlotsLoading(true);
      if (active) setSlotsError("");

      try {
        const date = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Kolkata",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date());

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/public/stores/${storeId}/phone-charging/availability?date=${date}`,
          { cache: "no-store" },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load charging availability.",
          );
        }

        if (active) {
          setChargingSlots(result.data.slots || []);
          setLastSlotsUpdated(new Date());
        }
      } catch (error) {
        if (active) {
          setSlotsError(
            error instanceof Error
              ? error.message
              : "Unable to load charging availability.",
          );
        }
      } finally {
        if (active) {
          setSlotsLoading(false);
          setRefreshingSlots(false);
        }
      }
    };

    void fetchSlots(true);

    const refreshInterval = setInterval(() => {
      void fetchSlots();
    }, 10000);

    const countdownInterval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => {
      active = false;
      clearInterval(refreshInterval);
      clearInterval(countdownInterval);
    };
  }, [service, storeId]);

  const refreshChargingSlots = async () => {
    if (!storeId) return;

    setRefreshingSlots(true);

    try {
      const date = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/public/stores/${storeId}/phone-charging/availability?date=${date}`,
        { cache: "no-store" },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to refresh availability.");
      }

      setChargingSlots(result.data.slots || []);
      setLastSlotsUpdated(new Date());
      setSlotsError("");
    } catch (error) {
      setSlotsError(
        error instanceof Error
          ? error.message
          : "Unable to refresh availability.",
      );
    } finally {
      setRefreshingSlots(false);
    }
  };

  const getSlotCountdown = (slot: ChargingSlot) => {
    const nextEndTime = slot.bookedRanges
      .map((range) => new Date(range.serviceEndAt).getTime())
      .filter((endTime) => endTime > currentTime)
      .sort((a, b) => a - b)[0];

    if (!nextEndTime) return null;

    const remainingSeconds = Math.ceil(
      (nextEndTime - currentTime) / 1000,
    );

    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  useEffect(() => {
    if (!storeId) {
      setLoading(false);
      return;
    }

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/public/stores/${storeId}`)
      .then((res) => res.json())
      .then((result) => {
        if (result.success) {
          setStore(result.data);
        }
      })
      .catch(() => setStore(null))
      .finally(() => setLoading(false));
  }, [storeId]);

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <LoadingState size={120} />
      </main>
    );
  }

  if (!store || !store.services?.includes(service)) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4">
        <p className="font-semibold">
          This service is unavailable for this store.
        </p>

        <button
          onClick={() => router.back()}
          className="font-semibold text-(--primary)"
        >
          Go back
        </button>
      </main>
    );
  }

  const isPhoneCharging = service === "Phone Charging";

      const serviceInfo = isPhoneCharging
    ? {
        description:
          "Charge your phone safely at our partner stores with a simple and quick booking.",
        highlights: [
          { icon: BatteryCharging, label: "Safe" },
          { icon: ShieldCheck, label: "Reliable" },
          { icon: Clock3, label: "Quick" },
        ],
        features: [
          {
            icon: BatteryCharging,
            title: "Convenient phone charging",
            description: "Leave your phone with the store while it charges.",
          },
          {
            icon: ShieldCheck,
            title: "Safe and reliable",
            description: "Your phone stays with the store during charging.",
          },
          {
            icon: Clock3,
            title: "Flexible duration",
            description: "Choose a 15, 30, 45 or 60-minute duration.",
          },
          {
            icon: CheckCircle2,
            title: "Easy collection",
            description: "Collect your phone using your booking reference.",
          },
        ],
        requirements: [
          "Be physically present at the store.",
          "Scan the QR code displayed at the store.",
          "Choose an available slot and duration.",
          "Save your booking reference for pickup.",
        ],
      }
    : {
        description:
          "Need somewhere to keep your belongings while you're out? Leave your items at a participating Nexonpod store and collect them later.",
        highlights: [
          { icon: Package, label: "Convenient storage" },
          { icon: ShieldCheck, label: "Secure" },
          { icon: Clock3, label: "Flexible pickup" },
        ],
        features: [
          {
            icon: Package,
            title: "Store your belongings",
            description: "Leave your bags and other belongings at the store.",
          },
          {
            icon: Camera,
            title: "Item photos",
            description: "Upload a photo for each item so it can be identified.",
          },
          {
            icon: CalendarDays,
            title: "Flexible collection",
            description: "Choose a collection date and time within store hours.",
          },
          {
            icon: ShieldCheck,
            title: "Secure collection",
            description: "Use your booking reference and 4-digit pickup PIN.",
          },
        ],
        requirements: [
          "Be physically present at the store.",
          "Scan the QR code displayed at the store.",
          "Provide the required item details and photos.",
          "Keep your pickup PIN and booking reference safe.",
        ],
      };

  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "Asia/Kolkata",
  })
    .format(new Date())
    .toLowerCase();

  const timing = store.weeklyTimings?.[today];

  const todayLabel = !timing
    ? "Timings unavailable"
    : timing.isClosed
      ? "Closed today"
      : `Open today ${timing.openTime ?? "--"} to ${timing.closeTime ?? "--"}`;

  const scan = () => {
    router.push(`/customer/qr-scanner?service=${encodeURIComponent(service)}`);
  };

  return (
    <main className="min-h-screen bg-(--background) px-4 py-5 text-(--text-primary) sm:px-6 sm:py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Store information */}
        <header className="rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => router.back()}
                aria-label="Go back"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--background) transition hover:bg-(--surface-secondary)"
              >
                <ArrowLeft size={20} />
              </button>

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                <Store size={25} />
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-base font-bold sm:text-lg">
                  {store.name}
                </h1>
                <p className="text-xs text-(--text-secondary)">{service}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pl-1 text-xs font-semibold">
              {store.contactNumber && (
                <a
                  href={`tel:+91${store.contactNumber}`}
                  className="flex items-center gap-2"
                >
                  <Phone size={15} className="text-(--primary)" />
                  +91 {store.contactNumber}
                </a>
              )}

              <button
                onClick={() => setScheduleVisible(true)}
                className="flex items-center gap-2 text-(--primary) hover:underline"
              >
                <Clock3 size={15} />
                {todayLabel}
              </button>
            </div>
          </div>

                    {store.address && (
            <div className="mt-4 flex flex-col gap-3 border-t border-(--border) pt-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-sm leading-6 text-(--text-secondary)">
                <MapPin
                  size={18}
                  className="mt-0.5 shrink-0 text-(--primary)"
                />
                {store.address}
              </p>

              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${store.name}, ${store.address}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full border border-(--primary)/30 bg-(--surface-secondary) px-4 py-2 text-sm font-bold text-(--primary) transition hover:bg-(--primary)/10 sm:self-center"
              >
                <ExternalLink size={16} />
                Get Directions
              </a>
            </div>
          )}
        </header>

                        {/* Service-specific introduction */}
        {isPhoneCharging ? (
          <section className="relative overflow-hidden rounded-3xl border border-(--border) bg-(--surface-secondary) p-5 shadow-sm sm:p-8">
            <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-(--primary)/10" />

            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-(--surface) text-(--primary) shadow-sm sm:h-32 sm:w-32">
                <BatteryCharging size={64} strokeWidth={1.5} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-widest text-(--primary)">
                  Nexonpod Phone Charging
                </p>

                <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Power up while you're out.
                </h2>

                <p className="mt-3 max-w-xl text-sm leading-6 text-(--text-secondary) sm:text-base">
                  {serviceInfo.description}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {["15 min", "30 min", "45 min", "60 min"].map((duration) => (
                    <span
                      key={duration}
                      className="rounded-full border border-(--border) bg-(--surface) px-3 py-1.5 text-xs font-bold"
                    >
                      {duration}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="relative overflow-hidden rounded-3xl border border-(--border) bg-(--surface-secondary) p-5 shadow-sm sm:p-8">
            <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-(--primary)/10" />

            <div className="relative grid items-center gap-6 sm:grid-cols-[1fr_auto]">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-(--primary)">
                  NexonPod Pick Me Later
                </p>

                <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Leave it. Explore. Pick it up.
                </h2>

                <p className="mt-3 max-w-xl text-sm leading-6 text-(--text-secondary) sm:text-base">
                  {serviceInfo.description}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {["Item photos", "Flexible pickup", "Secure collection"].map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-(--border) bg-(--surface) px-3 py-1.5 text-xs font-bold"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-3xl bg-(--surface) text-(--primary) shadow-sm sm:mx-0 sm:h-36 sm:w-36">
                <Package size={76} strokeWidth={1.4} />
              </div>
            </div>
          </section>
        )}

               {/* QR booking banner */}
        <section className="flex flex-col gap-4 rounded-3xl bg-(--primary) p-5 text-white shadow-md sm:flex-row sm:items-center sm:gap-5 sm:p-6">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <QrCode size={34} />
          </div>

          <div className="hidden h-16 w-px shrink-0 bg-white/40 sm:block" />

          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-extrabold sm:text-2xl">
              Scan QR Code at the Store
            </h2>

            <p className="mt-1 text-sm leading-6 text-white/90 sm:text-base">
              Open the scanner and scan the QR code displayed at the store to book.
            </p>
          </div>

          <button
            type="button"
            onClick={scan}
            className="flex shrink-0 items-center justify-center gap-3 rounded-full bg-white px-6 py-3.5 text-sm font-extrabold text-(--primary) shadow-sm transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <QrCode size={21} />
            Open Scanner
            <span className="text-xl">→</span>
          </button>
        </section>

        {/* Live Phone Charging Availability */}
        {isPhoneCharging && (
          <section className="rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold">
                  Today's Slot Availability
                </h2>

                <p className="mt-1 text-sm text-(--text-secondary)">
                  Check all 6 charging slots before visiting the store.
                </p>
              </div>

              <button
                type="button"
                onClick={refreshChargingSlots}
                disabled={refreshingSlots || slotsLoading}
                aria-label="Refresh charging slot availability"
                className="flex items-center gap-2 rounded-xl border border-(--border) px-3 py-2 text-sm font-semibold text-(--primary) transition hover:bg-(--surface-secondary) disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={refreshingSlots ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-3 text-xs text-(--text-secondary)">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Available
              </span>

              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                Occupied
              </span>

              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-gray-400" />
                Unavailable
              </span>
            </div>

            {slotsLoading ? (
              <div className="flex justify-center py-8">
                <LoadingState size={65} />
              </div>
            ) : slotsError ? (
              <div className="mt-4 rounded-xl bg-(--surface-secondary) p-4 text-center">
                <p className="text-sm text-(--text-secondary)">
                  {slotsError}
                </p>
                <button
                  type="button"
                  onClick={refreshChargingSlots}
                  className="mt-2 text-sm font-bold text-(--primary)"
                >
                  Try again
                </button>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {chargingSlots
                  .slice()
                  .sort((a, b) => a.slotNumber - b.slotNumber)
                  .map((slot) => {
                    const countdown = getSlotCountdown(slot);

                    const occupied = slot.isOccupied;
                    const available = slot.isAvailable && !occupied;

                    return (
                      <div
                        key={slot.slotNumber}
                        className={`rounded-xl border p-3 sm:p-4 ${
                          available
                            ? "border-emerald-200 bg-emerald-50/60"
                            : occupied
                              ? "border-amber-200 bg-amber-50/60"
                              : "border-(--border) bg-(--background)"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-extrabold">
                            Slot {String(slot.slotNumber).padStart(2, "0")}
                          </p>

                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                              available
                                ? "bg-emerald-500"
                                : occupied
                                  ? "bg-amber-500"
                                  : "bg-gray-400"
                            }`}
                          />
                        </div>

                        <p
                          className={`mt-2 text-sm font-bold ${
                            available
                              ? "text-emerald-700"
                              : occupied
                                ? "text-amber-700"
                                : "text-(--text-secondary)"
                          }`}
                        >
                          {available
                            ? "Available"
                            : occupied
                              ? "Occupied"
                              : "Unavailable"}
                        </p>

                        {occupied && (
                          <p className="mt-1 text-xs font-semibold text-amber-700">
                            {countdown
                              ? `Opens in ${countdown}`
                              : "Waiting for update"}
                          </p>
                        )}

                        {available && (
                          <p className="mt-1 text-xs text-emerald-700">
                            Ready for booking
                          </p>
                        )}

                        {!available && !occupied && (
                          <p className="mt-1 text-xs text-(--text-secondary)">
                            Not bookable
                          </p>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}

            {lastSlotsUpdated && (
              <p className="mt-3 text-right text-xs text-(--text-secondary)">
                Last updated:{" "}
                {lastSlotsUpdated.toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </p>
            )}

            <div className="mt-4 rounded-xl bg-(--surface-secondary) p-3">
              <p className="text-sm leading-6 text-(--text-secondary)">
                Availability is for viewing only. Visit the store and use
                <span className="font-bold text-(--primary)">
                  {" "}QR Scanner
                </span>
                {" "}to make your actual booking.
              </p>
            </div>
          </section>
        )}
        
        {/* How it works */}
        <section>
          <div className="mb-4">
            <h2 className="text-xl font-extrabold">How it works</h2>
            <p className="mt-1 text-sm text-(--text-secondary)">
              Three simple steps to get started.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                number: "01",
                icon: Store,
                title: "Visit the store",
                description: "Come to this NexonPod partner store.",
              },
              {
                number: "02",
                icon: QrCode,
                title: "Scan the QR code",
                description: "Scan the QR code displayed at the store.",
              },
              {
                number: "03",
                icon: CheckCircle2,
                title: "Complete your booking",
                description: isPhoneCharging
                  ? "Choose your charging slot and duration."
                  : "Add your items and collection details.",
              },
            ].map((step) => {
              const StepIcon = step.icon;

              return (
                <div
                  key={step.number}
                  className="flex items-start gap-3 rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                    <StepIcon size={22} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-(--primary)">
                      STEP {step.number}
                    </p>
                    <h3 className="mt-1 text-sm font-bold">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm leading-5 text-(--text-secondary)">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* About this service */}
        <section>
          <div className="mb-4">
            <h2 className="text-xl font-bold">About this service</h2>
            <p className="mt-1 text-sm text-(--text-secondary)">
              Here's what you can expect when using {service}.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {serviceInfo.features.map((feature) => {
              const FeatureIcon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="flex gap-4 rounded-2xl border border-(--border) bg-(--surface) p-4"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                    <FeatureIcon size={21} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-sm font-bold">{feature.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-(--text-secondary)">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Phone charging prices */}
        {isPhoneCharging && Object.keys(prices).length > 0 && (
          <section>
            <h2 className="mb-1 text-xl font-bold">Charging prices</h2>
            <p className="mb-4 text-sm text-(--text-secondary)">
              Choose your preferred charging duration when booking.
            </p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[15, 30, 45, 60].map((minutes) => (
                <div
                  key={minutes}
                  className="rounded-2xl border border-(--border) bg-(--surface) p-4 text-center"
                >
                  <Clock3 size={21} className="mx-auto text-(--primary)" />
                  <p className="mt-2 text-sm font-semibold">
                    {minutes} minutes
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-(--primary)">
                    {prices[minutes] !== undefined
                      ? `₹${prices[minutes]}`
                      : "—"}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Pick Me Later pricing */}
        {!isPhoneCharging && (
          <section className="rounded-2xl border border-(--border) bg-(--surface) p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                <Package size={22} />
              </div>

              <div>
                <h2 className="text-lg font-bold">Simple pricing</h2>
                <p className="text-sm text-(--text-secondary)">
                  Pay according to the number of items stored.
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-(--surface-secondary) p-4">
              <div>
                <p className="text-sm font-semibold">Storage charge</p>
                <p className="text-xs text-(--text-secondary)">Per item</p>
              </div>

              <p className="text-2xl font-extrabold text-(--primary)">
                ₹15
                <span className="ml-1 text-sm font-medium text-(--text-secondary)">
                  / item
                </span>
              </p>
            </div>
          </section>
        )}

        {/* Important information */}
        <section className="rounded-2xl border border-(--border) bg-(--surface) p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={21} className="text-(--primary)" />
            <h2 className="text-lg font-bold">Before you book</h2>
          </div>

          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {serviceInfo.requirements.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-sm leading-6 text-(--text-secondary)"
              >
                <CheckCircle2
                  size={17}
                  className="mt-0.5 shrink-0 text-(--primary)"
                />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {scheduleVisible && (
        <WeeklyScheduleModal
          storeName={store.name}
          weeklyTimings={store.weeklyTimings}
          onClose={() => setScheduleVisible(false)}
        />
      )}
    </main>
  );
}
