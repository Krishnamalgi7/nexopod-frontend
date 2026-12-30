"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Store,
  Zap,
  CheckCircle2,
  RefreshCw,
  Clock3,
  Phone,
  MapPin,
  X,
  Copy,
} from "lucide-react";
import WeeklyScheduleModal from "@/components/common/WeeklyScheduleModal";
import LoadingState from "@/components/common/LoadingState";
import ConfirmationModal from "@/components/common/ConfirmationModal";

type StoreService = "Phone Charging" | "Pick Me Later";

interface DayTiming {
  isClosed: boolean;
  openTime?: string;
  closeTime?: string;
}

interface StoreData {
  _id: string;
  name: string;
  address?: string;
  addressLink?: string;
  contactNumber?: string;
  services: StoreService[];
  weeklyTimings?: Record<string, DayTiming>;
  timings?: string;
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

interface PhoneChargingBookingFormProps {
  mode: "customer" | "shopowner";
  storeId: string | null;
  token?: string | null;
}

function CreateBookingContent({
  mode,
  storeId,
  token,
}: PhoneChargingBookingFormProps) {
  const router = useRouter();
  const service: StoreService = "Phone Charging";

  const [store, setStore] = useState<StoreData | null>(null);
  const [scheduleVisible, setScheduleVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [slots, setSlots] = useState<ChargingSlot[]>([]);
  const [prices, setPrices] = useState<Record<number, number>>({});
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);

  const [duration, setDuration] = useState<number>(30);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [bookingPin, setBookingPin] = useState("");
  const [confirmBookingPin, setConfirmBookingPin] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);
  const [showBookingConfirmation, setShowBookingConfirmation] = useState(false);
  const [showBookingReview, setShowBookingReview] = useState(false);

  const [referenceCopied, setReferenceCopied] = useState(false);
  const handleCopyBookingReference = async () => {
    const reference = confirmedBooking?.bookingReference;

    if (!reference) return;

    try {
      await navigator.clipboard.writeText(reference);
      setReferenceCopied(true);
    } catch {
      setError("Unable to copy booking reference.");
    }
  };

  const [selectedDate] = useState(() => new Date());

  const formatDisplayDate = (date: Date) =>
    date.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  const selectedDayName = selectedDate
    .toLocaleDateString("en-US", { weekday: "long" })
    .toLowerCase();

  const isStoreClosed =
    store?.weeklyTimings?.[selectedDayName]?.isClosed === true;

  const selectedDayTiming = store?.weeklyTimings?.[selectedDayName];

  const parseTimeToMinutes = (time?: string) => {
    if (!time) return null;

    const match = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return null;

    let hour = Number(match[1]);
    const minute = Number(match[2]);

    if (hour < 1 || hour > 12 || minute > 59) return null;

    if (match[3].toUpperCase() === "AM" && hour === 12) hour = 0;
    if (match[3].toUpperCase() === "PM" && hour !== 12) hour += 12;

    return hour * 60 + minute;
  };

  const currentTimeParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(new Date(currentTime));

  const currentHour = Number(
    currentTimeParts.find((part) => part.type === "hour")?.value,
  );
  const currentMinute = Number(
    currentTimeParts.find((part) => part.type === "minute")?.value,
  );
  const currentPeriod = currentTimeParts.find(
    (part) => part.type === "dayPeriod",
  )?.value;

  const currentMinutes =
    ((currentHour % 12) + (currentPeriod === "PM" ? 12 : 0)) * 60 +
    currentMinute;

  const closingMinutes = parseTimeToMinutes(selectedDayTiming?.closeTime);
  const openingMinutes = parseTimeToMinutes(selectedDayTiming?.openTime);

  const isOutsideOperatingHours =
    openingMinutes === null ||
    closingMinutes === null ||
    currentMinutes < openingMinutes ||
    currentMinutes >= closingMinutes;

  const isDurationAllowed = (minutes: number) =>
    !isStoreClosed &&
    closingMinutes !== null &&
    currentMinutes + minutes <= closingMinutes;

  useEffect(() => {
    if (isStoreClosed || isOutsideOperatingHours) {
      setSelectedSlot(null);
    }
  }, [isStoreClosed, isOutsideOperatingHours]);

  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const fetchStore = useCallback(async () => {
    if (!storeId) {
      setError("Store information is missing.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/public/stores/${storeId}`,
      );
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load store details.");
      }

      setStore(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load store.");
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  const fetchAvailability = useCallback(
    async (silent = false) => {
      if (!storeId || service !== "Phone Charging") return;

      if (!silent) setAvailabilityLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/public/stores/${storeId}/phone-charging/availability?date=${formatDate(selectedDate)}`,
          { cache: "no-store" },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load slot availability.",
          );
        }

        setSlots(result.data.slots || []);
        setPrices(result.data.prices || {});
        setSelectedSlot((current) => {
          const stillAvailable = result.data.slots?.some(
            (slot: ChargingSlot) =>
              slot.slotNumber === current && slot.isAvailable,
          );
          return stillAvailable ? current : null;
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load availability.",
        );
      } finally {
        if (!silent) setAvailabilityLoading(false);
      }
    },
    [storeId, service, selectedDate],
  );

  useEffect(() => {
    fetchStore();
  }, [fetchStore]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  useEffect(() => {
    if (service !== "Phone Charging" || !storeId) return;

    const interval = setInterval(() => {
      fetchAvailability(true);
    }, 10000);

    return () => clearInterval(interval);
  }, [service, storeId, fetchAvailability]);

  const handleConfirmBooking = async () => {
    if (!storeId || !selectedSlot) {
      setError("Please select an available charging slot.");
      return;
    }

    if (customerName.trim().length < 2) {
      setError("Please enter your name.");
      return;
    }

    if (!/^\d{10}$/.test(customerPhone)) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    if (!/^\d{4}$/.test(bookingPin)) {
      setError("Please enter a valid 4-digit PIN.");
      return;
    }

    if (bookingPin !== confirmBookingPin) {
      setError("PIN and Confirm PIN do not match.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const isShopOwner = mode === "shopowner";

      if (isShopOwner && !token) {
        throw new Error("Authentication required. Please log in again.");
      }

      const response = await fetch(
        isShopOwner
          ? `${process.env.NEXT_PUBLIC_API_URL}/api/shop-owners/bookings/phone-charging`
          : `${process.env.NEXT_PUBLIC_API_URL}/api/bookings/phone-charging`,
        {
          method: "POST",
                    headers: {
            "Content-Type": "application/json",
            ...(isShopOwner && token
              ? { Authorization: `Bearer ${token}` }
              : !isShopOwner
                ? {
                    Authorization: `Bearer ${
                      sessionStorage.getItem("storeQrAuthorizationToken") || ""
                    }`,
                  }
                : {}),
          },
          body: JSON.stringify({
            ...(isShopOwner ? {} : { storeId }),
            slotNumber: selectedSlot,
            durationMinutes: duration,
            customerName: customerName.trim(),
            customerPhone,
            pin: bookingPin,
          }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Booking unsuccessful.");
      }

      setConfirmedBooking({
        ...result.data,
        slotNumber: selectedSlot,
        durationMinutes: duration,
      });
      setShowBookingConfirmation(true);
      setShowBookingReview(false);
      await fetchAvailability(true);
    } catch (err) {
      setShowBookingReview(false);

      const message =
        err instanceof Error ? err.message : "Booking unsuccessful.";

      if (message === "This charging slot is already occupied.") {
        setError(
          "Sorry, this slot was just booked by another customer. Please select another available slot.",
        );
        await fetchAvailability(true);
      } else {
        setError(message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const getSlotCountdown = (slot: ChargingSlot) => {
    const nextEndTime = slot.bookedRanges
      .map((range) => new Date(range.serviceEndAt).getTime())
      .filter((endTime) => endTime > currentTime)
      .sort((a, b) => a - b)[0];

    if (!nextEndTime) return null;

    const remainingSeconds = Math.ceil((nextEndTime - currentTime) / 1000);

    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  const storeTiming = (() => {
    if (!store?.weeklyTimings) return "Store timings unavailable";

    const day = new Intl.DateTimeFormat("en-IN", {
      weekday: "long",
      timeZone: "Asia/Kolkata",
    })
      .format(new Date())
      .toLowerCase();

    const timing = store.weeklyTimings[day];

    if (!timing || timing.isClosed) return "Closed today";

    return `${timing.openTime || "--"} – ${timing.closeTime || "--"}`;
  })();

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-(--background)">
        <LoadingState size={120} />
      </main>
    );
  }

  if (error && !store) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center bg-(--background) px-4">
        <div className="text-center">
          <p className="font-semibold text-(--text-primary)">{error}</p>
          <button
            onClick={() => router.back()}
            className="mt-4 text-sm font-semibold text-(--primary)"
          >
            Go Back
          </button>
        </div>
      </main>
    );
  }

  if (!store || !service || !store.services?.includes(service)) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center bg-(--background)">
        <div className="text-center">
          <p className="font-semibold text-(--text-primary)">
            Booking details unavailable
          </p>
          <button
            onClick={() => router.back()}
            className="mt-4 text-sm font-semibold text-(--primary)"
          >
            Go Back
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-(--background) px-4 pb-28 pt-5 text-(--text-primary) sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <header className="mb-5 flex flex-col gap-4 rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm lg:flex-row lg:items-center lg:gap-5">
          {/* Store details */}
          <div className="flex shrink-0 items-center gap-3">
            <button
              onClick={() => router.back()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--background) text-(--text-primary) transition hover:bg-(--surface-secondary)"
              aria-label="Go back"
            >
              <ArrowLeft size={21} />
            </button>

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
              <Store size={25} />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-(--text-primary) sm:text-lg">
                {store.name}
              </h1>
              <p className="text-xs text-(--text-secondary)">{service}</p>
            </div>
          </div>

          <div className="hidden h-10 w-px shrink-0 bg-[#E7EDF1] lg:block" />

          {/* Contact number and store timings */}
          <div className="flex shrink-0 flex-wrap items-center gap-3 sm:gap-5">
            <div className="flex items-center gap-2">
              <Phone size={16} className="shrink-0 text-(--primary)" />
              <a
                href={`tel:+91${store.contactNumber || ""}`}
                className="whitespace-nowrap text-xs font-semibold text-(--text-primary) hover:text-(--primary)"
              >
                {store.contactNumber
                  ? `+91 ${store.contactNumber}`
                  : "Contact unavailable"}
              </a>
            </div>

            <button
              type="button"
              onClick={() => setScheduleVisible(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-3xl px-3 py-2 text-sm font-semibold text-(--primary) transition hover:underline cursor-pointer"
            >
              <Clock3 size={16} />
              Store Timings
            </button>
          </div>

          {/* Address gets the remaining width */}
          <div className="flex min-w-0 flex-1 items-start gap-2 border-t border-(--border) pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
            <MapPin size={17} className="mt-0.5 shrink-0 text-(--primary)" />
            <p className="text-xs leading-relaxed text-(--text-secondary)">
              {store.address || "Address unavailable"}
            </p>
          </div>
        </header>

        {/* Phone charging and pick me later booking content */}
        <div className="mx-auto w-full max-w-6xl space-y-5">
          {isStoreClosed ? (
            <section className="flex min-h-[55vh] flex-col items-center justify-center rounded-2xl border border-(--border) bg-(--surface) px-6 py-12 text-center shadow-sm">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF4E5] text-[#C58A36]">
                <Store size={30} />
              </div>

              <h2 className="mt-5 text-lg font-bold text-(--text-primary)">
                {service} is unavailable today.
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-6 text-(--text-secondary)">
                This store is closed today. Please visit when the store is open.
              </p>
            </section>
          ) : service === "Phone Charging" ? (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <section className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <CalendarDays size={25} className="text-(--primary)" />
                    <h2 className="font-bold text-(--text-primary)">
                      Today's Date
                    </h2>
                  </div>

                  <div className="mt-3 inline-flex rounded-xl bg-(--surface-secondary) px-4 py-2.5">
                    <span className="text-sm font-bold text-(--text-primary)">
                      {formatDisplayDate(selectedDate)}
                    </span>
                  </div>
                </section>

                <section className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <Clock3 size={25} className="text-(--primary)" />
                    <h2 className="font-bold text-(--text-primary)">
                      Store Timings
                    </h2>
                  </div>

                  <div className="mt-3 inline-flex rounded-xl bg-(--surface-secondary) px-4 py-2.5">
                    <span className="text-sm font-bold text-(--text-primary)">
                      {storeTiming}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-(--text-secondary)">
                    Phone Charging is available for today only.
                  </p>
                </section>
              </div>

              <section className="rounded-2xl border border-(--border) bg-(--surface) p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-bold">Select Charging Slot</h2>
                  <button
                    onClick={() => fetchAvailability()}
                    disabled={availabilityLoading}
                    aria-label="Refresh availability"
                    title="Refresh availability"
                    className="rounded-lg p-2 text-(--primary) transition hover:bg-(--surface-secondary) disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw
                      size={17}
                      className={availabilityLoading ? "animate-spin" : ""}
                    />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-3 text-xs text-(--text-secondary)">
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-(--primary)" />
                    Available
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-(--border)" />
                    Occupied
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded border-2 border-(--primary)" />
                    Selected
                  </span>
                </div>

                {isStoreClosed && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                    <p className="text-sm font-semibold text-red-700">
                      Shop is closed today.
                    </p>
                    <p className="mt-1 text-xs text-red-600">
                      Phone Charging is currently unavailable. Please visit on
                      an open day.
                    </p>
                  </div>
                )}

                {availabilityLoading ? (
                  <div className="flex justify-center py-10">
                    <LoadingState size={80} />
                  </div>
                ) : (
                  <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
                    {slots.map((slot) => {
                      const selected = selectedSlot === slot.slotNumber;

                      return (
                        <button
                          key={slot.slotNumber}
                          disabled={
                            isStoreClosed ||
                            isOutsideOperatingHours ||
                            !slot.isAvailable
                          }
                          onClick={() => setSelectedSlot(slot.slotNumber)}
                          className={`flex min-h-[76px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition ${
                            isStoreClosed ||
                            isOutsideOperatingHours ||
                            !slot.isAvailable
                              ? "cursor-not-allowed border-(--border) bg-(--background) text-(--text-secondary)"
                              : selected
                                ? "border-2 border-(--primary) bg-(--surface-secondary) text-(--text-primary)"
                                : "border-(--border) bg-(--surface) text-(--text-primary) hover:border-(--primary)"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--surface-secondary) text-(--primary)">
                              <Zap size={19} fill="currentColor" />
                            </div>

                            <div className="min-w-0">
                              <p className="font-bold">
                                Slot {slot.slotNumber}
                              </p>

                              <p
                                className={`text-sm font-serif ${
                                  selected
                                    ? "text-(--primary)"
                                    : slot.isAvailable
                                      ? "text-green-700"
                                      : "text-(--text-secondary)"
                                }`}
                              >
                                {isStoreClosed
                                  ? "Shop Closed"
                                  : isOutsideOperatingHours
                                    ? "Outside Hours"
                                    : selected
                                      ? "Selected"
                                      : slot.isOccupied
                                        ? "Occupied"
                                        : "Available"}
                              </p>

                              {slot.isOccupied && getSlotCountdown(slot) && (
                                <p className="mt-1 text-xs font-medium text-[#D97706]">
                                  Opens in {getSlotCountdown(slot)}
                                </p>
                              )}
                            </div>
                          </div>

                          {selected && (
                            <CheckCircle2
                              size={23}
                              className="shrink-0 fill-[#00A98F] text-white"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {!availabilityLoading && slots.length === 0 && !error && (
                  <p className="py-6 text-center text-sm text-(--text-secondary)">
                    No charging slots are available.
                  </p>
                )}

                {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
              </section>

              <section className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <Clock3 size={25} className="text-(--primary)" />
                  <h2 className="font-bold text-(--text-primary)">
                    Select Charging Duration
                  </h2>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[15, 30, 45, 60].map((minutes) => {
                    const allowed = isDurationAllowed(minutes);
                    const selected = duration === minutes;

                    return (
                      <button
                        key={minutes}
                        disabled={!allowed}
                        onClick={() => setDuration(minutes)}
                        className={`relative flex min-h-[50px] items-center justify-center rounded-xl border px-3 py-3 text-sm font-bold transition ${
                          !allowed
                            ? "cursor-not-allowed border-(--border) bg-(--background) text-(--text-secondary) opacity-60"
                            : selected
                              ? "border-(--primary) bg-(--primary) text-white shadow-sm"
                              : "border-(--border) bg-(--surface) text-(--text-primary) hover:border-(--primary)"
                        }`}
                      >
                        {minutes} min
                        {selected && (
                          <CheckCircle2
                            size={21}
                            className="absolute right-3 fill-white text-(--primary)"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-3 text-xs text-(--text-secondary)">
                  Durations that extend beyond the shop's closing time are
                  unavailable.
                </p>
              </section>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <section className="rounded-2xl border border-(--border) bg-(--surface) p-4 sm:p-5">
                  <h2 className="font-bold">Enter your details and set PIN</h2>

                  <div className="mt-4 space-y-3">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-(--text-primary)">
                        Customer Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        value={customerName}
                        onChange={(event) =>
                          setCustomerName(
                            event.target.value.replace(/[^a-zA-Z\s]/g, ""),
                          )
                        }
                        placeholder="Enter your name"
                        maxLength={100}
                        className="w-full rounded-xl border border-(--border) bg-(--surface) px-4 py-3 text-sm text-(--text-primary) outline-none placeholder:text-(--text-secondary) focus:border-(--primary)"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-(--text-primary)">
                        Phone Number <span className="text-red-500">*</span>
                      </label>
                      <div className="flex w-full overflow-hidden rounded-xl border border-(--border) bg-(--surface) focus-within:border-(--primary)">
                        <span className="flex items-center border-r border-(--border) bg-(--surface-secondary) px-4 text-sm font-semibold text-(--text-primary)">
                          +91
                        </span>

                        <input
                          value={customerPhone}
                          onChange={(event) =>
                            setCustomerPhone(
                              event.target.value
                                .replace(/\D/g, "")
                                .slice(0, 10),
                            )
                          }
                          placeholder="10-digit mobile number"
                          inputMode="numeric"
                          maxLength={10}
                          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-(--text-primary) outline-none placeholder:text-(--text-secondary)"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-(--text-primary)">
                        Create 4-digit PIN{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        autoComplete="new-password"
                        value={bookingPin}
                        onChange={(event) =>
                          setBookingPin(
                            event.target.value.replace(/\D/g, "").slice(0, 4),
                          )
                        }
                        placeholder="Enter 4-digit PIN"
                        maxLength={4}
                        className="w-full rounded-xl border border-(--border) bg-(--surface) px-4 py-3 text-sm text-(--text-primary) outline-none placeholder:text-(--text-secondary) focus:border-(--primary)"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-(--text-primary)">
                        Confirm 4-digit PIN{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        inputMode="numeric"
                        autoComplete="new-password"
                        value={confirmBookingPin}
                        onChange={(event) =>
                          setConfirmBookingPin(
                            event.target.value.replace(/\D/g, "").slice(0, 4),
                          )
                        }
                        placeholder="Re-enter 4-digit PIN"
                        maxLength={4}
                        className="w-full rounded-xl border border-(--border) bg-(--surface) px-4 py-3 text-sm text-(--text-primary) outline-none placeholder:text-(--text-secondary) focus:border-(--primary)"
                      />
                    </div>
                  </div>
                </section>

                {/* Booking summary section */}
                <section className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <CalendarDays size={25} className="text-(--primary)" />
                    <h2 className="font-bold text-(--text-primary)">
                      Booking Summary
                    </h2>
                  </div>

                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-3 border-b border-(--border) pb-3">
                      <span className="text-(--text-secondary)">Store</span>
                      <span className="text-right font-semibold">
                        {store.name}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-b border-(--border) pb-3">
                      <span className="text-(--text-secondary)">Service</span>
                      <span className="font-semibold">Phone Charging</span>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-b border-(--border) pb-3">
                      <span className="text-(--text-secondary)">
                        Charging Slot
                      </span>
                      <span className="font-semibold">
                        {selectedSlot ? `Slot ${selectedSlot}` : "Not selected"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-b border-(--border) pb-3">
                      <span className="text-(--text-secondary)">Duration</span>
                      <span className="font-semibold">{duration} min</span>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-b border-(--border) pb-3">
                      <span className="text-(--text-secondary)">Amount</span>
                      <span className="font-bold text-(--primary)">
                        {prices[duration] !== undefined
                          ? `₹${prices[duration]}`
                          : "Loading..."}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl bg-(--surface-secondary) px-4 py-3">
                      <span className="font-bold text-(--primary)">
                        Estimated End Time
                      </span>
                      <span className="font-bold text-(--primary)">
                        {new Date(
                          currentTime + duration * 60000,
                        ).toLocaleTimeString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: true,
                        })}
                      </span>
                    </div>
                  </div>
                </section>
              </div>

              <button
                type="button"
                onClick={() => setShowBookingReview(true)}
                disabled={
                  submitting ||
                  availabilityLoading ||
                  !selectedSlot ||
                  customerName.trim().length < 2 ||
                  customerPhone.length !== 10
                }
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-(--primary) px-6 py-4 font-bold text-white shadow-sm transition hover:bg-(--primary-hover) disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <LoadingState size={32} />
                    Confirming...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={21} />
                    Confirm Booking
                  </>
                )}
              </button>

              <p className="text-center text-xs text-(--text-secondary)">
                Charging starts immediately after booking confirmation.
              </p>
            </>
          ) : null}

          {confirmedBooking && (
            <section className="mt-5 rounded-2xl border border-(--border) bg-(--surface-secondary) p-5">
              <h2 className="font-bold text-(--primary)">Booking Confirmed</h2>
              <p>
                Please keep this booking reference safe. You will need it to
                collect your item.
              </p>
              <p>
                Booking Reference:{" "}
                <span>
                  {confirmedBooking.bookingReference || "Not available"}
                </span>
              </p>

              <p className="mt-2 text-sm text-(--text-primary)">
                Customer: {confirmedBooking.customerName || customerName}
              </p>

              <p className="mt-1 text-sm text-(--text-primary)">
                Phone: {confirmedBooking.customerPhone || customerPhone}
              </p>
              {service === "Phone Charging" && (
                <>
                  <p className="mt-2 text-sm text-(--text-primary)">
                    Charging Slot: {confirmedBooking.slotNumber}
                  </p>

                  <p className="mt-1 text-sm text-(--text-primary)">
                    Duration: {confirmedBooking.durationMinutes} minutes
                  </p>
                </>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Booking Review Confirmation */}
      {showBookingReview && (
        <ConfirmationModal
          title="Confirm Your Booking"
          description="Are you sure you want to confirm this phone charging booking?"
          confirmLabel="Yes, Confirm"
          cancelLabel="Cancel"
          confirmLoadingLabel="Confirming..."
          isLoading={submitting}
          onCancel={() => setShowBookingReview(false)}
          onConfirm={() => {
            void handleConfirmBooking();
          }}
        />
      )}

      {/* Booking Confirmation popup */}
      {showBookingConfirmation && confirmedBooking && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4 py-4"
          onClick={() => setShowBookingConfirmation(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-(--surface) p-5 shadow-xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowBookingConfirmation(false)}
              aria-label="Close booking confirmation"
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-(--text-secondary) transition hover:bg-(--surface-secondary) hover:text-(--text-primary)"
            >
              <X size={20} />
            </button>

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-(--surface-secondary)">
              <CheckCircle2 size={30} className="text-(--primary)" />
            </div>

            <h2 className="mt-4 text-center text-xl font-bold text-(--text-primary)">
              Booking Confirmed!
            </h2>

            {service === "Phone Charging" ? (
              <>
                <p className="mt-3 text-center text-sm leading-6 text-(--text-secondary)">
                  Your phone charging booking has been confirmed successfully.
                </p>

                <div className="mt-5 rounded-2xl border border-(--border) bg-(--surface-secondary) p-4 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-(--surface)">
                    <Zap size={25} className="text-(--primary)" />
                  </div>

                  <p className="text-base font-bold text-(--primary)">
                    Please hand over your phone to the shop owner.
                  </p>

                  <div className="mt-4 border-t border-(--border) pt-3">
                    <p className="text-xs font-medium text-(--text-secondary)">
                      Booking Reference
                    </p>
                    <div className="mt-2 flex items-center justify-center gap-3">
                      <p className="text-lg font-bold text-(--text-primary)">
                        {confirmedBooking.bookingReference || "Not available"}
                      </p>

                      <button
                        type="button"
                        onClick={handleCopyBookingReference}
                        disabled={!confirmedBooking.bookingReference}
                        className="flex items-center gap-1.5 rounded-lg border border-(--border) px-3 py-2 text-xs font-semibold text-(--primary) transition hover:bg-(--surface) disabled:opacity-50"
                      >
                        <Copy size={15} />
                        {referenceCopied ? "Copied!" : ""}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowBookingConfirmation(false)}
                  className="mt-4 w-full shrink-0 rounded-xl bg-(--primary) px-5 py-3 font-semibold text-white transition hover:bg-(--primary-hover)"
                >
                  Got it
                </button>
              </>
            ) : null}
          </div>
        </div>
      )}

      {/* Weekly Store Schedule Popup */}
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

export default function PhoneChargingBookingForm(
  props: PhoneChargingBookingFormProps,
) {
  return <CreateBookingContent {...props} />;
}
