"use client";
import { ReactNode, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  QrCode,
  ScanLine,
  Smartphone,
  UserRound,
  Zap,
} from "lucide-react";
import ServiceGuide from "@/components/common/ServiceGuide";

// Picture-only sample screen: each line is one row, highlighted rows are marked with *
const Screen = ({ icon, rows }: { icon?: ReactNode; rows: string[] }) => (
  <div className="space-y-2 text-center">
    {icon && (
      <div className="flex justify-center py-2 text-(--primary)">{icon}</div>
    )}
    {rows.map((row) => (
      <p
        key={row}
        className={`rounded-xl border p-3 ${row.startsWith("*") ? "border-(--primary) bg-(--surface-secondary) font-bold text-(--primary)" : "border-(--border)"}`}
      >
        {row.replace("*", "")}
      </p>
    ))}
  </div>
);

function PhoneChargingGuide() {
  const storeId = useSearchParams().get("storeId");
  const [prices, setPrices] = useState<Record<number, number>>({});

  useEffect(() => {
    if (!storeId) return;
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/public/stores/${storeId}/phone-charging/availability?date=${date}`,
      { cache: "no-store" },
    )
      .then((res) => res.json())
      .then((result) => result.success && setPrices(result.data.prices || {}))
      .catch(() => setPrices({}));
  }, [storeId]);

  const price = (m: number) =>
    prices[m] !== undefined ? `, ₹${prices[m]}` : "";

  return (
    <ServiceGuide
      storeId={storeId}
      service="Phone Charging"
      prices={prices}
      icons={[
        QrCode,
        CalendarDays,
        Zap,
        Clock3,
        UserRound,
        ClipboardList,
        CheckCircle2,
        Smartphone,
      ]}
      steps={[
        {
          title: "Scan the QR code at the store",
          body: "You must be at the store. Scan the QR code displayed there to open the booking page.",
          example: (
            <Screen
              icon={<ScanLine size={72} />}
              rows={["*Point your camera at the store QR"]}
            />
          ),
        },
        {
          title: "Check date and store timings",
          body: "Phone Charging can be booked for today only, while the store is open.",
          points: [
            "Outside store hours, slots cannot be selected.",
            "Tap Store Timings to see the whole week.",
          ],
          example: (
            <Screen
              icon={<CalendarDays size={48} />}
              rows={["*Today's date", "Store timings for today"]}
            />
          ),
        },
        {
          title: "Select a charging slot",
          body: "Choose a slot marked Available. Occupied slots cannot be selected.",
          points: [
            "An occupied slot shows “Opens in” with a countdown.",
            "Availability updates automatically every 10 seconds, or tap the refresh icon.",
          ],
          example: (
            <Screen
              rows={[
                "*Slot 1: Selected",
                "Slot 2: Occupied, opens in 12:40",
                "Slot 3: Available",
              ]}
            />
          ),
        },
        {
          title: "Choose the charging duration",
          body: "Pick 15, 30, 45 or 60 minutes. 30 minutes is selected to begin with.",
          points: ["Durations that go past closing time are unavailable."],
          example: (
            <Screen
              rows={[
                `15 min${price(15)}`,
                `*30 min${price(30)}`,
                `45 min${price(45)}`,
                `60 min${price(60)}`,
              ]}
            />
          ),
        },
        {
          title: "Enter your details",
          body: "Both fields are required.",
          points: [
            "Name: at least 2 characters, letters and spaces only.",
            "Phone: 10-digit mobile number after +91.",
          ],
          example: (
            <Screen rows={["Customer name", "+91 10-digit mobile number"]} />
          ),
        },
        {
          title: "Check the booking summary",
          body: "Make sure everything is right before you continue.",
          points: [
            "Store, service and charging slot",
            "Duration and amount",
            "Estimated end time",
          ],
          example: (
            <Screen
              rows={[
                "Slot 1",
                `30 min${price(30)}`,
                "*Estimated end time: 04:30 pm",
              ]}
            />
          ),
        },
        {
          title: "Confirm your booking",
          body: "Tap Confirm Booking, then tap Yes, Confirm. Charging starts immediately after confirmation.",
          points: [
            "If someone else has just booked your slot, choose another one.",
          ],
          example: (
            <Screen
              rows={["Confirm Your Booking", "*Yes, Confirm", "Cancel"]}
            />
          ),
        },
        {
          title: "Hand over your phone",
          body: "Give your phone to the shop owner and save your booking reference.",
          points: [
            "You need the reference to collect your phone.",
            "Use the copy icon to copy it, then tap Got it.",
          ],
          example: (
            <Screen
              icon={<CheckCircle2 size={56} />}
              rows={["Booking Confirmed!", "*Your booking reference"]}
            />
          ),
        },
      ]}
      notes={[
        "Phone Charging is for the current day only.",
        "Keep your booking reference safe until you collect your phone.",
      ]}
    />
  );
}

export default function PhoneChargingMetaPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading booking guide...</div>}>
      <PhoneChargingGuide />
    </Suspense>
  );
}
