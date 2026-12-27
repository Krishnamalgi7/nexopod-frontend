"use client";
import { ReactNode, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  ImagePlus,
  KeyRound,
  Package,
  QrCode,
  ScanLine,
  UserRound,
  Users,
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

function PickMeLaterGuide() {
  const storeId = useSearchParams().get("storeId");

  return (
    <ServiceGuide
      storeId={storeId}
      service="Pick Me Later"
      icons={[
        QrCode,
        CalendarDays,
        Clock3,
        UserRound,
        Package,
        ImagePlus,
        Users,
        KeyRound,
        ClipboardList,
        CheckCircle2,
      ]}
      steps={[
        {
          title: "Scan the QR code at the store",
          body: "You must be at the store. Scan the QR code displayed there to open the booking page.",
          points: ["The service is unavailable on days the store is closed."],
          example: (
            <Screen
              icon={<ScanLine size={72} />}
              rows={["*Point your camera at the store QR"]}
            />
          ),
        },
        {
          title: "Choose the collection date",
          body: "Storage time is the current time and is filled in for you. Select your collection date in the calendar.",
          points: [
            "Past and closed dates cannot be selected.",
            "Use the arrows to change the month.",
          ],
          example: (
            <Screen
              icon={<CalendarDays size={48} />}
              rows={["Storage time: 11:00 AM", "*Collection date selected"]}
            />
          ),
        },
        {
          title: "Choose the collection time",
          body: "Select the hour and minute within the store hours for that date.",
          points: [
            "Times are in 5-minute steps.",
            "For today, only upcoming times are shown.",
            "The latest time is 5 minutes before closing.",
          ],
          example: (
            <Screen icon={<Clock3 size={48} />} rows={["*06 PM : 30"]} />
          ),
        },
        {
          title: "Enter your details",
          body: "The store uses these to identify your booking. Both are required.",
          points: [
            "Name: at least 2 characters.",
            "Phone: 10-digit mobile number after +91.",
          ],
          example: (
            <Screen rows={["Your full name", "+91 10-digit mobile number"]} />
          ),
        },
        {
          title: "Add your items",
          body: "Type a name for each item you want to store.",
          points: [
            "Tap Add another item for more, up to 20.",
            "Each name needs 2 to 100 characters.",
            "Use the bin icon to remove an item.",
          ],
          example: (
            <Screen
              rows={["1. Backpack", "2. Laptop bag", "*+ Add another item"]}
            />
          ),
        },
        {
          title: "Upload item photos",
          body: "Add exactly one photo for every item. On most phones, this opens the camera.",
          points: [
            "JPEG, PNG or WEBP, up to 5MB each.",
            "Tap Change photo to replace one.",
          ],
          example: (
            <Screen
              icon={<ImagePlus size={48} />}
              rows={["*Backpack: photo added", "Laptop bag: photo required"]}
            />
          ),
        },
        {
          title: "Choose who will collect",
          body: "Self Pick is selected to begin with. Choose Assign picker if someone else will collect.",
          points: [
            "For a picker, enter their name and 10-digit mobile number.",
          ],
          example: <Screen rows={["*Self Pick", "Assign picker"]} />,
        },
        {
          title: "Create your pickup PIN",
          body: "Enter a 4-digit PIN and type it again to confirm. Both entries must match.",
          points: ["You or your picker need this PIN to collect the items."],
          example: (
            <Screen
              icon={<KeyRound size={48} />}
              rows={["Create PIN: ••••", "*Confirm PIN: ••••"]}
            />
          ),
        },
        {
          title: "Review and accept the terms",
          body: "Check the booking summary, then tick the terms and conditions box.",
          points: [
            "Storage time, collection date and time",
            "Total items and assigned picker",
            "Amount: ₹15 per item",
          ],
          example: (
            <Screen rows={["2 items × ₹15 = ₹30", "*✓ I agree to the terms"]} />
          ),
        },
        {
          title: "Confirm and hand over items",
          body: "Tap Confirm Booking, then Yes, Confirm. Hand your items to the store.",
          points: [
            "Save your booking reference. You need it to collect your items.",
            "Tap Got it to close the confirmation.",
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
        "Keep your booking reference and pickup PIN safe.",
        "The charge is ₹15 per item.",
      ]}
    />
  );
}

export default function PickMeLaterMetaPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading booking guide...</div>}>
      <PickMeLaterGuide />
    </Suspense>
  );
}
