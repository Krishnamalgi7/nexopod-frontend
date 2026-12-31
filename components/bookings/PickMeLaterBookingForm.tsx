"use client";
import { Suspense, useCallback, useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Store,
  CalendarClock,
  CheckCircle2,
  Clock3,
  ChevronLeft,
  ChevronRight,
  Phone,
  MapPin,
  X,
  ImagePlus,
  UserRound,
  Trash2,
  Package,
  Camera,
} from "lucide-react";
import WeeklyScheduleModal from "@/components/common/WeeklyScheduleModal";
import LoadingState from "@/components/common/LoadingState";
import ConfirmationModal from "@/components/common/ConfirmationModal";
import ImageWithFallback from "@/components/common/ImageWithFallback";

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

interface TimePickerProps {
  label: string;
  value: string;
  openTime: string;
  closeTime: string;
  minimumTime?: number;
  onChange: (value: string) => void;
}

function CustomTimePicker({
  label,
  value,
  openTime,
  closeTime,
  minimumTime,
  onChange,
}: TimePickerProps) {
  const [openPicker, setOpenPicker] = useState<"hour" | "minute" | null>(null);

  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      if (
        pickerRef.current &&
        !pickerRef.current.contains(event.target as Node)
      ) {
        setOpenPicker(null);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, []);

  const toMinutes = (time: string) => {
    const match = time.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);

    if (!match) return NaN;

    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const period = match[3]?.toUpperCase();

    if (hours > 23 || minutes > 59) return NaN;

    if (period) {
      if (hours < 1 || hours > 12) return NaN;
      hours = (hours % 12) + (period === "PM" ? 12 : 0);
    }

    return hours * 60 + minutes;
  };

  const openingMinutes = toMinutes(openTime);
  const closingMinutes = toMinutes(closeTime);
  const lastAvailableMinutes = closingMinutes - 5;

  const availableTimes: number[] = [];

  const firstAvailableMinutes = Math.ceil(openingMinutes / 5) * 5;

  for (
    let minutes = firstAvailableMinutes;
    minutes <= lastAvailableMinutes;
    minutes += 5
  ) {
    if (minimumTime === undefined || minutes >= minimumTime) {
      availableTimes.push(minutes);
    }
  }

  const selectedMinutes = value ? toMinutes(value) : availableTimes[0];

  const selectedTime = availableTimes.includes(selectedMinutes)
    ? selectedMinutes
    : availableTimes[0];

  const availableHours = [
    ...new Set(availableTimes.map((minutes) => Math.floor(minutes / 60))),
  ];

  const hourValue = Math.floor(selectedTime / 60);
  const minuteValue = selectedTime % 60;
  const period = hourValue >= 12 ? "PM" : "AM";
  const hour12 = hourValue % 12 || 12;

  const availableMinutes = availableTimes
    .filter((minutes) => Math.floor(minutes / 60) === hourValue)
    .map((minutes) => minutes % 60);

  const updateTime = (hour: number, minute: number) => {
    const nextTime = hour * 60 + minute;

    onChange(
      `${String(Math.floor(nextTime / 60)).padStart(2, "0")}:${String(
        nextTime % 60,
      ).padStart(2, "0")}`,
    );
  };

  const selectClass =
    "h-10 rounded-xl border border-(--border) bg-(--surface-secondary) px-3 text-lg font-bold text-(--primary) outline-none focus:border-(--primary)";

  if (availableTimes.length === 0) {
    return (
      <div>
        <label className="mb-2 block text-sm font-semibold text-(--text-primary)">
          {label}
        </label>
        <p className="rounded-xl border border-(--border) bg-(--surface-secondary) p-3 text-sm text-(--text-secondary)">
          No collection times are available for this day.
        </p>
      </div>
    );
  }

  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-(--text-primary)">
        {label}
      </label>

      <div
        ref={pickerRef}
        className="flex min-h-[62px] items-center justify-center gap-2 rounded-xl border border-(--border) bg-(--surface) px-3 py-2 sm:gap-3"
      >
        {/* Hour selector */}
        <div className="relative">
          <button
            type="button"
            aria-label="Select hour"
            aria-expanded={openPicker === "hour"}
            onClick={() => setOpenPicker(openPicker === "hour" ? null : "hour")}
            className="flex h-11 min-w-[105px] items-center justify-center gap-2 rounded-xl border border-(--border) bg-(--surface-secondary) px-3 text-base font-bold text-(--primary) transition hover:border-(--primary)"
          >
            {String(hour12).padStart(2, "0")} {period}
            <span className="text-xs">▾</span>
          </button>

          {openPicker === "hour" && (
            <div className="absolute bottom-full left-0 z-50 mb-2 max-h-52 w-full overflow-y-auto rounded-xl border border-(--border) bg-(--surface) p-1 shadow-xl">
              {availableHours.map((hour) => (
                <button
                  key={hour}
                  type="button"
                  onClick={() => {
                    const nextMinute =
                      availableTimes.find(
                        (minutes) => Math.floor(minutes / 60) === hour,
                      )! % 60;

                    updateTime(hour, nextMinute);
                    setOpenPicker(null);
                  }}
                  className={`w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition ${
                    hour === hourValue
                      ? "bg-(--primary) text-white"
                      : "text-(--text-primary) hover:bg-(--surface-secondary)"
                  }`}
                >
                  {String(hour % 12 || 12).padStart(2, "0")}{" "}
                  {hour >= 12 ? "PM" : "AM"}
                </button>
              ))}
            </div>
          )}
        </div>

        <span className="text-xl font-bold text-(--text-primary)">:</span>

        {/* Minute selector */}
        <div className="relative">
          <button
            type="button"
            aria-label="Select minute"
            aria-expanded={openPicker === "minute"}
            onClick={() =>
              setOpenPicker(openPicker === "minute" ? null : "minute")
            }
            className="flex h-11 min-w-[76px] items-center justify-center gap-2 rounded-xl border border-(--border) bg-(--surface-secondary) px-3 text-base font-bold text-(--primary) transition hover:border-(--primary)"
          >
            {String(minuteValue).padStart(2, "0")}
            <span className="text-xs">▾</span>
          </button>

          {openPicker === "minute" && (
            <div className="absolute bottom-full right-0 z-50 mb-2 max-h-40 w-full overflow-y-auto overscroll-contain rounded-xl border border-(--border) bg-(--surface) p-1 shadow-xl touch-pan-y">
              {availableMinutes.map((minute) => (
                <button
                  key={minute}
                  type="button"
                  onClick={() => {
                    updateTime(hourValue, minute);
                    setOpenPicker(null);
                  }}
                  className={`w-full rounded-lg px-3 py-2 text-center text-sm font-semibold transition ${
                    minute === minuteValue
                      ? "bg-(--primary) text-white"
                      : "text-(--text-primary) hover:bg-(--surface-secondary)"
                  }`}
                >
                  {String(minute).padStart(2, "0")}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface PickMeLaterBookingFormProps {
  mode: "customer" | "shopowner";
  storeId: string | null;
  token?: string | null;
}

function CreateBookingContent({
  mode,
  storeId,
  token,
}: PickMeLaterBookingFormProps) {
  const router = useRouter();
  const service: StoreService = "Pick Me Later";

  const [store, setStore] = useState<StoreData | null>(null);
  const [scheduleVisible, setScheduleVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const [collectionTime, setCollectionTime] = useState("");
  const [collectionDate, setCollectionDate] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  });
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [assignPicker, setAssignPicker] = useState(false);
  const [pickerName, setPickerName] = useState("");
  const [pickerPhone, setPickerPhone] = useState("");
  const [pickupPin, setPickupPin] = useState("");
  const [confirmPickupPin, setConfirmPickupPin] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [items, setItems] = useState<{ name: string; photo: File | null }[]>([
    { name: "", photo: null },
  ]);

  const [itemPhotoPreviews, setItemPhotoPreviews] = useState<(string | null)[]>(
    [],
  );

  const handleItemPhotoChange = (
    event: React.ChangeEvent<HTMLInputElement>,
    itemIndex: number,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError("Use JPEG, PNG, or WEBP photos up to 5MB each.");
      event.target.value = "";
      return;
    }

    setItems((current) =>
      current.map((item, index) =>
        index === itemIndex ? { ...item, photo: file } : item,
      ),
    );

    setError("");
    event.target.value = "";
  };

  useEffect(() => {
    const previews = items.map((item) =>
      item.photo ? URL.createObjectURL(item.photo) : null,
    );

    setItemPhotoPreviews(previews);

    return () => {
      previews.forEach((preview) => {
        if (preview) URL.revokeObjectURL(preview);
      });
    };
  }, [items]);

  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);
  const [showBookingConfirmation, setShowBookingConfirmation] = useState(false);
  const [showBookingReview, setShowBookingReview] = useState(false);

  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const todayDate = formatDate(new Date(currentTime));

  const currentCollectionTimeParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(currentTime));

  const minimumCollectionMinutes =
    Number(
      currentCollectionTimeParts.find((part) => part.type === "hour")?.value,
    ) *
      60 +
    Number(
      currentCollectionTimeParts.find((part) => part.type === "minute")?.value,
    );

  const selectedCollectionDay = collectionDate
    ? new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        timeZone: "Asia/Kolkata",
      })
        .format(new Date(`${collectionDate}T12:00:00+05:30`))
        .toLowerCase()
    : "";

  const selectedCollectionTiming = selectedCollectionDay
    ? store?.weeklyTimings?.[selectedCollectionDay]
    : undefined;

  useEffect(() => {
    if (
      !selectedCollectionTiming ||
      selectedCollectionTiming.isClosed ||
      !selectedCollectionTiming.openTime ||
      !selectedCollectionTiming.closeTime
    ) {
      setCollectionTime("");
      return;
    }

    const toMinutes = (time: string) => {
      const [hours, minutes] = time.split(":").map(Number);
      return hours * 60 + minutes;
    };

    const openingMinutes = toMinutes(selectedCollectionTiming.openTime);
    const closingMinutes = toMinutes(selectedCollectionTiming.closeTime);

    const firstAvailableMinutes = Math.ceil(openingMinutes / 5) * 5;

    const minimumAllowedMinutes =
      collectionDate === todayDate
        ? Math.ceil(minimumCollectionMinutes / 5) * 5
        : firstAvailableMinutes;

    const firstValidMinutes = Math.max(
      firstAvailableMinutes,
      minimumAllowedMinutes,
    );

    const lastAvailableMinutes = closingMinutes - 5;

    if (firstValidMinutes > lastAvailableMinutes) {
      setCollectionTime("");
      return;
    }

    const selectedMinutes = collectionTime ? toMinutes(collectionTime) : -1;

    if (
      selectedMinutes < firstValidMinutes ||
      selectedMinutes > lastAvailableMinutes ||
      selectedMinutes % 5 !== 0
    ) {
      setCollectionTime(
        `${String(Math.floor(firstValidMinutes / 60)).padStart(2, "0")}:${String(
          firstValidMinutes % 60,
        ).padStart(2, "0")}`,
      );
    }
  }, [
    selectedCollectionTiming?.isClosed,
    selectedCollectionTiming?.openTime,
    selectedCollectionTiming?.closeTime,
    collectionTime,
    collectionDate,
    todayDate,
    minimumCollectionMinutes,
  ]);

  const calendarDays = (() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    return [
      ...Array(firstDay).fill(null),
      ...Array.from({ length: totalDays }, (_, index) => {
        const date = new Date(year, month, index + 1);
        const dateKey = formatDate(date);
        const weekday = date
          .toLocaleDateString("en-US", { weekday: "long" })
          .toLowerCase();
        const timing = store?.weeklyTimings?.[weekday];

        return {
          day: index + 1,
          dateKey,
          isPast: dateKey < todayDate,
          isClosed: timing?.isClosed === true,
        };
      }),
    ];
  })();

  const currentStorageTime = new Date(currentTime).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const todayWeekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "Asia/Kolkata",
  })
    .format(new Date(currentTime))
    .toLowerCase();

  const todayStoreTiming = store?.weeklyTimings?.[todayWeekday];

  const isStoreClosedToday =
    !!store &&
    (!todayStoreTiming ||
      todayStoreTiming.isClosed ||
      !todayStoreTiming.openTime ||
      !todayStoreTiming.closeTime);

  const formatDisplayDate = (date: Date) =>
    date.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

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

  useEffect(() => {
    fetchStore();
  }, [fetchStore]);

  const handlePickMeLaterBooking = async () => {
    if (!storeId) {
      setError("Store information is missing.");
      return;
    }

    if (!termsAccepted) {
      setError("Please accept the terms and conditions to continue.");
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

    if (!collectionDate || !collectionTime) {
      setError("Please select collection date and time.");
      return;
    }

    if (
      items.length < 1 ||
      items.length > 20 ||
      items.some(
        (item) => item.name.trim().length < 2 || item.name.trim().length > 100,
      )
    ) {
      setError("Please enter valid item names.");
      return;
    }

    if (items.some((item) => !item.photo)) {
      setError("Please upload one photo for every item.");
      return;
    }

    if (!/^\d{4}$/.test(pickupPin)) {
      setError("Please enter a 4-digit pickup PIN.");
      return;
    }

    if (pickupPin !== confirmPickupPin) {
      setError("The pickup PINs do not match.");
      return;
    }

    if (assignPicker) {
      if (pickerName.trim().length < 2) {
        setError("Please enter the picker's name.");
        return;
      }

      if (!/^\d{10}$/.test(pickerPhone)) {
        setError("Please enter a valid 10-digit picker phone number.");
        return;
      }
    }

    const startAt = new Date(currentTime);
    startAt.setSeconds(0, 0);

    const endAt = new Date(`${collectionDate}T${collectionTime}:00+05:30`);

    const collectionDay = new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      timeZone: "Asia/Kolkata",
    })
      .format(new Date(`${collectionDate}T12:00:00+05:30`))
      .toLowerCase();

    const dayTiming = store?.weeklyTimings?.[collectionDay];

    if (!dayTiming) {
      setError("Store timings are unavailable for the selected date.");
      return;
    }

    if (dayTiming.isClosed) {
      setError("The store is closed on the selected collection date.");
      return;
    }

    if (!dayTiming.openTime || !dayTiming.closeTime) {
      setError("Store operating hours are not configured for this date.");
      return;
    }

    const toMinutes = (time: string): number | null => {
      const match = time.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);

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
    };

    const selectedMinutes = toMinutes(collectionTime);
    const openingMinutes = toMinutes(dayTiming.openTime);
    const closingMinutes = toMinutes(dayTiming.closeTime);

    if (
      selectedMinutes === null ||
      openingMinutes === null ||
      closingMinutes === null
    ) {
      setError("Store operating hours are invalid.");
      return;
    }

    if (selectedMinutes < openingMinutes || selectedMinutes >= closingMinutes) {
      setError(
        `Please select a collection time between ${dayTiming.openTime} and ${dayTiming.closeTime}.`,
      );
      return;
    }

    if (endAt <= startAt) {
      setError("Collection time must be after storage time.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const formData = new FormData();

      if (mode === "customer") {
        formData.append("storeId", storeId);
      }
      formData.append("startAt", startAt.toISOString());
      formData.append("endAt", endAt.toISOString());
      formData.append("customerName", customerName.trim());
      formData.append("customerPhone", customerPhone);
      formData.append(
        "items",
        JSON.stringify(
          items.map((item) => ({
            name: item.name.trim(),
          })),
        ),
      );
      formData.append("assignPicker", String(assignPicker));
      formData.append("pickerName", assignPicker ? pickerName.trim() : "");
      formData.append("pickerPhone", assignPicker ? pickerPhone : "");
      formData.append("pickupPin", pickupPin);
      formData.append("termsAccepted", String(termsAccepted));

      items.forEach((item) => {
        if (item.photo) {
          formData.append("itemPhotos", item.photo);
        }
      });

      if (mode === "shopowner" && !token) {
        throw new Error("Authentication required. Please login again.");
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}${
          mode === "shopowner"
            ? "/api/shop-owners/bookings/pick-me-later"
            : "/api/bookings/pick-me-later"
        }`,
        {
          method: "POST",
          headers:
            mode === "shopowner"
              ? { Authorization: `Bearer ${token}` }
              : {
                  Authorization: `Bearer ${
                    sessionStorage.getItem("storeQrAuthorizationToken") || ""
                  }`,
                },
          body: formData,
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Booking unsuccessful.");
      }

      setConfirmedBooking(result.data);
      setShowBookingReview(false);
      setShowBookingConfirmation(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking unsuccessful.");
    } finally {
      setSubmitting(false);
    }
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

          <div className="hidden h-10 w-px shrink-0 bg-(--border) lg:block" />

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
          {isStoreClosedToday ? (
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
          ) : null}

          {/* Pick Me Later booking section */}
          <section className="flex flex-col gap-5 rounded-2xl border border-(--border) bg-(--surface) p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <CalendarClock className="text-(--primary)" size={25} />
              <div>
                <h2 className="font-bold text-(--text-primary)">
                  Pick Me Later
                </h2>
                <p className="text-xs text-(--text-secondary)">
                  Store your item and collect it later.
                </p>
              </div>
            </div>

            {isStoreClosedToday && (
              <div className="rounded-xl border border-[#F2D3A0] bg-[#FFF8E8] px-4 py-3">
                <p className="text-sm font-semibold text-[#9A641A]">
                  Pick Me Later is unavailable today.
                </p>
                <p className="mt-1 text-xs text-[#9A641A]">
                  This store is closed today. Please visit when the store is
                  open.
                </p>
              </div>
            )}

            <fieldset
              disabled={isStoreClosedToday}
              className="min-w-0 space-y-5 disabled:cursor-not-allowed"
            >
              <div className="order-1 grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[0.95fr_1.05fr] lg:gap-5">
                <div className="order-1 rounded-xl border border-(--border) bg-(--surface) p-4 lg:col-start-1 lg:row-start-1">
                  <label className="mb-2 block text-sm font-semibold text-(--text-primary)">
                    Storage time
                  </label>
                  <div className="flex min-h-[62px] items-center gap-3 rounded-xl border border-(--border) bg-(--surface-secondary) px-4">
                    <Clock3 size={20} className="text-(--primary)" />
                    <span className="text-lg font-bold text-(--primary)">
                      {currentStorageTime}
                    </span>
                    <span className="ml-auto text-xs text-(--text-secondary)">
                      Current time
                    </span>
                  </div>

                  <div className="mt-6">
                    <CustomTimePicker
                      label="Collection time"
                      value={collectionTime}
                      openTime={selectedCollectionTiming?.openTime || ""}
                      closeTime={selectedCollectionTiming?.closeTime || ""}
                      minimumTime={
                        collectionDate === todayDate
                          ? minimumCollectionMinutes
                          : undefined
                      }
                      onChange={setCollectionTime}
                    />
                  </div>
                </div>

                <div className="order-2 min-w-0 rounded-xl border border-(--border) bg-(--surface) p-4 lg:col-start-2 lg:row-start-1 lg:row-span-2">
                  <label className="mb-2 block text-sm font-semibold text-(--text-primary)">
                    Collection date
                  </label>

                  <div className="rounded-xl border border-(--border) bg-(--surface) p-3 shadow-sm">
                    {/* Calendar header */}
                    <div className="mb-2 flex items-center justify-between">
                      <div>
                        <p className="text-base font-bold text-(--text-primary)">
                          {calendarMonth.toLocaleDateString("en-IN", {
                            month: "long",
                            year: "numeric",
                          })}
                        </p>
                        <p className="mt-0.5 text-xs text-(--text-secondary)">
                          Select your collection date
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={
                            calendarMonth.getMonth() ===
                              new Date(currentTime).getMonth() &&
                            calendarMonth.getFullYear() ===
                              new Date(currentTime).getFullYear()
                          }
                          onClick={() =>
                            setCalendarMonth(
                              new Date(
                                calendarMonth.getFullYear(),
                                calendarMonth.getMonth() - 1,
                                1,
                              ),
                            )
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-(--border) text-(--text-primary) transition hover:bg-(--surface-secondary) disabled:cursor-not-allowed disabled:opacity-30"
                          aria-label="Previous month"
                        >
                          <ChevronLeft size={18} />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setCalendarMonth(
                              new Date(
                                calendarMonth.getFullYear(),
                                calendarMonth.getMonth() + 1,
                                1,
                              ),
                            )
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-(--border) text-(--text-primary) transition hover:bg-(--surface-secondary)"
                          aria-label="Next month"
                        >
                          <ChevronRight size={18} />
                        </button>
                      </div>
                    </div>

                    {/* Weekday labels */}
                    <div className="mb-1 grid grid-cols-7">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                        (day) => (
                          <div
                            key={day}
                            className="py-1 text-center text-xs font-semibold text-(--text-secondary)"
                          >
                            {day}
                          </div>
                        ),
                      )}
                    </div>

                    {/* Calendar dates */}
                    <div className="grid grid-cols-7 gap-y-0">
                      {calendarDays.map((date, index) => {
                        if (!date) {
                          return <div key={`empty-${index}`} />;
                        }

                        const isSelected = collectionDate === date.dateKey;
                        const isToday = date.dateKey === todayDate;
                        const isDisabled = date.isPast || date.isClosed;

                        return (
                          <button
                            key={date.dateKey}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => setCollectionDate(date.dateKey)}
                            className={`relative mx-auto flex h-7 w-7 items-center justify-center rounded-lg text-sm font-semibold transition
              ${
                isSelected
                  ? "bg-(--primary) text-white shadow-md shadow-[#00BFA5]/25"
                  : isDisabled
                    ? "cursor-not-allowed text-(--text-secondary)"
                    : "text-(--text-primary) hover:bg-(--surface-secondary)"
              }`}
                            title={
                              date.isClosed
                                ? "Store is closed"
                                : date.isPast
                                  ? "Past date unavailable"
                                  : "Select collection date"
                            }
                          >
                            {date.day}

                            {isToday && !isSelected && (
                              <span className="absolute bottom-1 h-1 w-1 rounded-full bg-(--primary)" />
                            )}

                            {date.isClosed && !date.isPast && (
                              <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-[#E58A72]" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Legend */}
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-(--primary)" />
                        <span className="text-[11px] text-(--text-secondary)">
                          Selected
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#E58A72]" />
                        <span className="text-[11px] text-(--text-secondary)">
                          Store closed
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-(--border)" />
                        <span className="text-[11px] text-(--text-secondary)">
                          Unavailable
                        </span>
                      </div>
                    </div>

                    {/* Selected date and store timings */}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-(--surface-secondary) px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <CalendarDays
                          size={17}
                          className="shrink-0 text-(--primary)"
                        />
                        <span className="text-sm font-semibold text-(--text-primary)">
                          {new Date(
                            `${collectionDate}T12:00:00`,
                          ).toLocaleDateString("en-IN", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs sm:text-sm">
                        <span className="text-(--text-secondary)">
                          Store hours:
                        </span>
                        {selectedCollectionTiming &&
                        !selectedCollectionTiming.isClosed &&
                        selectedCollectionTiming.openTime &&
                        selectedCollectionTiming.closeTime ? (
                          <span className="font-semibold text-(--primary)">
                            {selectedCollectionTiming.openTime} –{" "}
                            {selectedCollectionTiming.closeTime}
                          </span>
                        ) : (
                          <span className="font-medium text-(--text-secondary)">
                            Store is closed today
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="mt-2 text-xs text-(--text-secondary)">
                    Check the store timings before selecting a collection date.
                    Collection is only possible on days when the store is open.
                  </p>
                </div>
              </div>

              {/* Customer details pickme */}
              <div className="order-2 rounded-xl border border-(--border) bg-(--surface) p-4">
                <div className="mb-4 flex items-center gap-3">
                  <UserRound size={22} className="text-(--primary)" />
                  <h3 className="text-base font-bold text-(--text-primary)">
                    Your Details
                  </h3>
                </div>

                <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <label className="mb-2 block text-sm font-medium text-(--text-primary)">
                      Customer Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <UserRound
                        size={17}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-(--text-secondary)"
                      />
                      <input
                        value={customerName}
                        onChange={(event) =>
                          setCustomerName(event.target.value)
                        }
                        placeholder="Your full name"
                        maxLength={100}
                        className="box-border w-full min-w-0 max-w-full rounded-xl border border-(--border) bg-(--surface) px-4 py-3 pl-11 text-sm text-(--text-primary) outline-none transition focus:border-(--primary)"
                      />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <label className="mb-2 block text-sm font-medium text-(--text-primary)">
                      Phone Number <span className="text-red-500">*</span>
                    </label>

                    <div className="flex w-full items-center overflow-hidden rounded-xl border border-(--border) bg-(--surface) transition focus-within:border-(--primary)">
                      <Phone
                        size={17}
                        className="ml-4 shrink-0 text-(--text-secondary)"
                      />

                      <span className="ml-3 border-r border-(--border) py-3 pr-3 text-sm font-semibold text-(--text-primary)">
                        +91
                      </span>

                      <input
                        value={customerPhone}
                        onChange={(event) =>
                          setCustomerPhone(
                            event.target.value.replace(/\D/g, "").slice(0, 10),
                          )
                        }
                        placeholder="10-digit mobile number"
                        inputMode="numeric"
                        maxLength={10}
                        className="min-w-0 flex-1 px-3 py-3 text-sm outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Item details and photos */}
              <div className="order-3 grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[1.2fr_1fr]">
                <div className="rounded-xl border border-(--border) bg-(--surface) p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Package size={22} className="text-(--primary)" />
                      <h3 className="text-base font-bold text-(--text-primary)">
                        Item Details <span className="text-red-500">*</span>
                      </h3>
                    </div>
                    <span className="text-xs text-(--text-secondary)">
                      {items.filter((item) => item.name.trim() !== "").length}
                      /20 items
                    </span>
                  </div>

                  <div className="space-y-3">
                    {items.map((item, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-2"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-(--surface-secondary) text-sm font-semibold text-(--primary)">
                          {index + 1}
                        </span>
                        <input
                          value={item.name}
                          onChange={(event) =>
                            setItems((current) =>
                              current.map((entry, i) =>
                                i === index
                                  ? { ...entry, name: event.target.value }
                                  : entry,
                              ),
                            )
                          }
                          placeholder="Item name"
                          maxLength={100}
                          className="min-w-0 rounded-xl border border-(--border) px-3 py-3 text-sm outline-none focus:border-(--primary)"
                        />

                        {items.length > 1 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setItems((current) =>
                                current.filter((_, i) => i !== index),
                              )
                            }
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-red-500 transition hover:bg-red-50"
                            aria-label={`Remove item ${index + 1}`}
                          >
                            <Trash2 size={17} />
                          </button>
                        ) : (
                          <span className="h-9 w-9" />
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={items.length >= 20}
                    onClick={() =>
                      setItems((current) => [
                        ...current,
                        { name: "", photo: null },
                      ])
                    }
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-(--primary) bg-(--surface-secondary) px-4 py-3 text-sm font-semibold text-(--primary) transition hover:bg-(--background) disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="text-lg leading-none">+</span>
                    Add another item
                  </button>
                </div>

                <div className="rounded-xl border border-(--border) bg-(--surface) p-4">
                  {/* Item photos */}
                  <div className="rounded-xl border border-(--border) bg-(--surface) p-4">
                    <div className="flex items-center gap-2">
                      <ImagePlus size={22} className="text-(--primary)" />
                      <h3 className="text-base font-bold text-(--text-primary)">
                        Item Photos <span className="text-red-500">*</span>
                      </h3>
                    </div>

                    <p className="mt-1 mb-4 text-xs text-(--text-secondary)">
                      Upload exactly one photo for each item. Maximum 5MB per
                      photo.
                    </p>

                    <div className="space-y-3">
                      {items.map((item, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-3 rounded-xl border border-(--border) bg-(--surface-secondary) p-3"
                        >
                          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-(--border) bg-(--surface)">
                            {itemPhotoPreviews[index] ? (
                              <ImageWithFallback
                                src={itemPhotoPreviews[index]!}
                                alt={`Photo of ${item.name || `item ${index + 1}`}`}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-(--text-secondary)">
                                <ImagePlus size={22} />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-(--text-primary)">
                              {item.name.trim() || `Item ${index + 1}`}
                            </p>

                            <p
                              className="mt-1 truncate text-xs text-(--text-secondary)"
                              title={item.photo ? item.photo.name : undefined}
                            >
                              {item.photo ? item.photo.name : "Photo required"}
                            </p>

                            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                              <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-(--primary)">
                                <Camera size={14} />
                                Take Photo
                                <input
                                  type="file"
                                  accept="image/*"
                                  capture="environment"
                                  className="hidden"
                                  onChange={(event) =>
                                    handleItemPhotoChange(event, index)
                                  }
                                />
                              </label>

                              <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-(--primary)">
                                <ImagePlus size={14} />
                                Gallery
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(event) =>
                                    handleItemPhotoChange(event, index)
                                  }
                                />
                              </label>
                            </div>
                          </div>

                          {item.photo && (
                            <CheckCircle2
                              size={20}
                              className="shrink-0 text-green-600"
                            />
                          )}
                        </div>
                      ))}
                    </div>

                    <p className="mt-3 text-xs text-(--text-secondary)">
                      {items.filter((item) => item.photo).length}/{items.length}{" "}
                      photos uploaded
                    </p>
                  </div>
                </div>

                {/* Picker assignment */}
                <div className="rounded-xl border border-(--border) bg-(--surface) p-4">
                  <h3 className="mb-4 text-sm font-bold text-(--text-primary)">
                    Pickup details
                  </h3>

                  <div className="space-y-3">
                    {/* Self Pick */}
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={!assignPicker}
                        onChange={() => setAssignPicker(false)}
                        className="mt-0.5 h-4 w-4 accent-(--primary)"
                      />
                      <div>
                        <span className="text-sm font-semibold text-(--text-primary)">
                          Self Pick
                        </span>
                        <p className="mt-1 text-xs text-(--text-secondary)">
                          I will collect my items myself.
                        </p>
                      </div>
                    </label>

                    {/* Assign Picker */}
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={assignPicker}
                        onChange={() => setAssignPicker(true)}
                        className="mt-0.5 h-4 w-4 accent-(--primary)"
                      />
                      <div>
                        <span className="text-sm font-semibold text-(--text-primary)">
                          Assign picker
                        </span>
                        <p className="mt-1 text-xs text-(--text-secondary)">
                          Assign someone you know to collect items.
                        </p>
                      </div>
                    </label>
                  </div>

                  {assignPicker && (
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-(--text-primary)">
                          Picker Name
                        </label>
                        <input
                          value={pickerName}
                          onChange={(event) =>
                            setPickerName(event.target.value)
                          }
                          placeholder="Picker's full name"
                          maxLength={100}
                          className="w-full rounded-xl border border-(--border) px-4 py-3 text-sm outline-none focus:border-(--primary)"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-(--text-primary)">
                          Picker Mobile Number
                        </label>
                        <div className="flex w-full overflow-hidden rounded-xl border border-(--border) bg-(--surface) focus-within:border-(--primary)">
                          <span className="flex items-center border-r border-(--border) bg-(--background) px-4 text-sm font-semibold text-(--text-primary)">
                            +91
                          </span>
                          <input
                            value={pickerPhone}
                            onChange={(event) =>
                              setPickerPhone(
                                event.target.value
                                  .replace(/\D/g, "")
                                  .slice(0, 10),
                              )
                            }
                            placeholder="10-digit mobile number"
                            inputMode="numeric"
                            maxLength={10}
                            className="min-w-0 flex-1 px-4 py-3 text-sm outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Pickup Security PIN */}
              <div className="rounded-xl border border-(--border) bg-(--surface) p-4">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
                    <Package size={21} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-(--text-primary)">
                      Pickup Security PIN
                      <span className="ml-1 text-red-500">*</span>
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-(--text-secondary)">
                      Create a 4-digit PIN that will be required to collect your
                      item. This ensures that only you or your assigned picker
                      can retrieve the item.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-(--text-primary)">
                      Create 4-digit PIN
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      autoComplete="new-password"
                      maxLength={4}
                      value={pickupPin}
                      onChange={(event) =>
                        setPickupPin(
                          event.target.value.replace(/\D/g, "").slice(0, 4),
                        )
                      }
                      placeholder="Enter 4-digit PIN"
                      className="w-full rounded-xl border border-(--border) bg-(--surface) px-4 py-3 text-sm text-(--text-primary) outline-none focus:border-(--primary)"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-(--text-primary)">
                      Confirm 4-digit PIN
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      autoComplete="new-password"
                      maxLength={4}
                      value={confirmPickupPin}
                      onChange={(event) =>
                        setConfirmPickupPin(
                          event.target.value.replace(/\D/g, "").slice(0, 4),
                        )
                      }
                      placeholder="Re-enter 4-digit PIN"
                      className="w-full rounded-xl border border-(--border) bg-(--surface) px-4 py-3 text-sm text-(--text-primary) outline-none focus:border-(--primary)"
                    />
                  </div>
                </div>
              </div>

              {/* Booking summary, terms acceptance, and submit button  */}
              <div className="order-6 rounded-xl border border-(--border) bg-(--surface) p-4 sm:p-5">
                <h3 className="mb-4 text-base font-bold text-(--text-primary)">
                  Booking Summary
                </h3>

                <div className="grid grid-cols-2 gap-4 rounded-xl bg-(--surface-secondary) p-4 lg:grid-cols-5 lg:gap-0">
                  <div className="flex items-center gap-3 lg:border-r lg:border-(--border) lg:px-3 lg:first:pl-0">
                    <Clock3 size={22} className="shrink-0 text-(--primary)" />
                    <div>
                      <p className="text-xs text-(--text-secondary)">
                        Storage Started
                      </p>
                      <p className="mt-1 text-sm font-bold text-(--text-primary)">
                        {currentStorageTime}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 lg:border-r lg:border-(--border) lg:px-3">
                    <CalendarDays
                      size={22}
                      className="shrink-0 text-(--primary)"
                    />
                    <div>
                      <p className="text-xs text-(--text-secondary)">
                        Collection Date
                      </p>
                      <p className="mt-1 text-sm font-bold text-(--text-primary)">
                        {collectionDate
                          ? new Date(
                              `${collectionDate}T12:00:00`,
                            ).toLocaleDateString("en-IN", {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "Not selected"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 lg:border-r lg:border-(--border) lg:px-3">
                    <Clock3 size={22} className="shrink-0 text-(--primary)" />
                    <div>
                      <p className="text-xs text-(--text-secondary)">
                        Collection Time
                      </p>
                      <p className="mt-1 text-sm font-bold text-(--text-primary)">
                        {collectionTime
                          ? (() => {
                              const [hour, minute] = collectionTime
                                .split(":")
                                .map(Number);
                              return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
                            })()
                          : "Not selected"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 lg:border-r lg:border-(--border) lg:px-3">
                    <Package size={22} className="shrink-0 text-(--primary)" />
                    <div>
                      <p className="text-xs text-(--text-secondary)">
                        Total Items
                      </p>
                      <p className="mt-1 text-sm font-bold text-(--text-primary)">
                        {items.filter((item) => item.name.trim() !== "").length}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-(--surface-secondary) px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-(--text-primary)">
                        Amount
                      </p>
                      <p className="mt-1 text-xs text-(--text-secondary)">
                        ₹15 ×{" "}
                        {items.filter((item) => item.name.trim() !== "").length}{" "}
                        items
                      </p>
                    </div>

                    <p className="text-lg font-extrabold text-(--primary)">
                      ₹
                      {items.filter((item) => item.name.trim() !== "").length *
                        15}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 lg:px-3 lg:last:pr-0">
                    <UserRound
                      size={22}
                      className="shrink-0 text-(--primary)"
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-(--text-secondary)">
                        Assigned Picker
                      </p>
                      <p className="mt-1 break-words text-sm font-bold text-(--text-primary)">
                        {assignPicker
                          ? pickerName || "Name pending"
                          : "Self Collection"}
                      </p>
                      {assignPicker && pickerPhone && (
                        <p className="text-xs text-(--text-secondary)">
                          +91 {pickerPhone}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {error && (
                <p className="order-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <div className="order-6 rounded-xl border border-(--border) bg-(--surface) p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(event) => setTermsAccepted(event.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-(--primary)"
                  />
                  <span className="text-sm leading-6 text-(--text-secondary)">
                    I confirm that the item details and photos provided are
                    correct, and I agree to the terms and conditions of the Pick
                    Me Later service.
                    <span className="ml-1 text-red-500">*</span>
                  </span>
                </label>
              </div>

              <button
                type="button"
                onClick={() => setShowBookingReview(true)}
                disabled={
                  submitting ||
                  !termsAccepted ||
                  customerName.trim().length < 2 ||
                  !/^\d{10}$/.test(customerPhone) ||
                  !collectionDate ||
                  !collectionTime ||
                  items.length < 1 ||
                  items.length > 20 ||
                  items.some(
                    (item) =>
                      item.name.trim().length < 2 ||
                      item.name.trim().length > 100,
                  ) ||
                  !/^\d{4}$/.test(pickupPin) ||
                  pickupPin !== confirmPickupPin ||
                  (assignPicker &&
                    (pickerName.trim().length < 2 ||
                      !/^\d{10}$/.test(pickerPhone)))
                }
                className="order-6 flex w-full items-center justify-center gap-2 rounded-xl bg-(--primary) px-6 py-3.5 font-semibold text-white transition hover:bg-(--primary-hover) disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <LoadingState size={32} />
                    Confirming...
                  </>
                ) : (
                  "Confirm Booking"
                )}
              </button>
            </fieldset>
          </section>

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

              {service === "Pick Me Later" && (
                <div className="mt-3 space-y-2 border-t border-(--border) pt-3 text-sm text-(--text-primary)">
                  <p>
                    <span className="font-semibold">Storage Time: </span>
                    {new Date(confirmedBooking.startAt).toLocaleString(
                      "en-IN",
                      {
                        timeZone: "Asia/Kolkata",
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      },
                    )}
                  </p>

                  <p>
                    <span className="font-semibold">Collection Time: </span>
                    {new Date(confirmedBooking.endAt).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </p>

                  <div>
                    <p className="font-semibold">Items Stored:</p>
                    {confirmedBooking.items?.map(
                      (item: { name: string }, index: number) => (
                        <p key={index}>{item.name}</p>
                      ),
                    )}
                  </div>

                  <p>
                    <span className="font-semibold">Collection Method: </span>
                    {confirmedBooking.assignPicker
                      ? "Assigned Picker"
                      : "Self Collection"}
                  </p>

                  {confirmedBooking.assignPicker && (
                    <>
                      <p>
                        <span className="font-semibold">Picker: </span>
                        {confirmedBooking.pickerName}
                      </p>
                      <p>
                        <span className="font-semibold">Picker Phone: </span>
                        +91 {confirmedBooking.pickerPhone}
                      </p>
                    </>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Booking Review Confirmation */}
      {showBookingReview && (
        <ConfirmationModal
          title="Confirm Your Booking"
          description="Are you sure you want to confirm this Pick Me Later storage booking?"
          confirmLabel="Yes, Confirm"
          cancelLabel="Cancel"
          confirmLoadingLabel="Confirming..."
          isLoading={submitting}
          onCancel={() => setShowBookingReview(false)}
          onConfirm={() => {
            void handlePickMeLaterBooking();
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
            <>
              <p className="mt-2 text-center text-sm text-(--text-secondary)">
                Your Pick Me Later storage booking has been confirmed
                successfully. Please hand over the items to the store.
              </p>

              <div className="mt-5 min-h-0 flex-1 space-y-3 overflow-y-auto rounded-xl bg-(--background) p-4">
                <div>
                  <p className="text-xs text-(--text-secondary)">
                    Booking Reference
                  </p>
                  <p className="font-bold text-(--text-primary)">
                    {confirmedBooking.bookingReference || "Not available"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-(--text-secondary)">Customer</p>
                  <p className="font-semibold text-(--text-primary)">
                    {confirmedBooking.customerName}
                  </p>
                  <p className="text-sm text-(--text-secondary)">
                    +91 {confirmedBooking.customerPhone}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-(--text-secondary)">
                    Storage Time
                  </p>
                  <p className="font-semibold text-(--text-primary)">
                    {new Date(confirmedBooking.startAt).toLocaleString(
                      "en-IN",
                      {
                        timeZone: "Asia/Kolkata",
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      },
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-(--text-secondary)">
                    Collection Time
                  </p>
                  <p className="font-semibold text-(--text-primary)">
                    {new Date(confirmedBooking.endAt).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-(--text-secondary)">
                    Items Stored
                  </p>
                  {confirmedBooking.items?.map(
                    (item: { name: string }, index: number) => (
                      <p
                        key={index}
                        className="text-sm font-medium text-(--text-primary)"
                      >
                        {item.name}
                      </p>
                    ),
                  )}
                </div>

                <div>
                  <p className="text-xs text-(--text-secondary)">
                    Collection Method
                  </p>
                  <p className="font-semibold text-(--text-primary)">
                    {confirmedBooking.assignPicker
                      ? "Assigned Picker"
                      : "Self Collection"}
                  </p>
                </div>

                {confirmedBooking.assignPicker && (
                  <div>
                    <p className="text-xs text-(--text-secondary)">
                      Picker Details
                    </p>
                    <p className="font-semibold text-(--text-primary)">
                      {confirmedBooking.pickerName}
                    </p>
                    <p className="text-sm text-(--text-secondary)">
                      +91 {confirmedBooking.pickerPhone}
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowBookingConfirmation(false)}
                className="mt-5 w-full rounded-xl bg-(--primary) px-5 py-3 font-semibold text-white transition hover:bg-(--primary-hover)"
              >
                Got it
              </button>
            </>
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

export default function PickMeLaterBookingForm(
  props: PickMeLaterBookingFormProps,
) {
  return <CreateBookingContent {...props} />;
}
