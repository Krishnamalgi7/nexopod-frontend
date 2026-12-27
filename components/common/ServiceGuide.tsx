"use client";
import { ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock3, LucideIcon, MapPin, Phone, QrCode, Store } from "lucide-react";
import WeeklyScheduleModal from "@/components/common/WeeklyScheduleModal";
import LoadingState from "@/components/common/LoadingState";

interface DayTiming {
  isClosed: boolean;
  openTime?: string;
  closeTime?: string;
}

interface StoreData {
  name: string;
  address?: string;
  contactNumber?: string;
  services: string[];
  weeklyTimings?: Record<string, DayTiming>;
}

export interface GuideStep {
  title: string;
  body: string;
  points?: string[];
  example?: ReactNode; // picture only, never a real control
}

interface Props {
  storeId: string | null;
  service: "Phone Charging" | "Pick Me Later";
  steps: GuideStep[];
  notes: string[];
  icons: LucideIcon[]; // one per step
}

export default function ServiceGuide({ storeId, service, steps, notes, icons }: Props) {
  const [active, setActive] = useState(0);
  const router = useRouter();
  const [store, setStore] = useState<StoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [scheduleVisible, setScheduleVisible] = useState(false);

  useEffect(() => {
    if (!storeId) {
      setLoading(false);
      return;
    }
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/public/stores/${storeId}`)
      .then((res) => res.json())
      .then((result) => result.success && setStore(result.data))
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
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="font-semibold">This guide is unavailable for this store.</p>
        <button onClick={() => router.back()} className="font-semibold text-(--primary)">
          Go back
        </button>
      </main>
    );
  }

  const day = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "Asia/Kolkata" })
    .format(new Date())
    .toLowerCase();
  const timing = store.weeklyTimings?.[day];
  const today = !timing
    ? "Timings unavailable"
    : timing.isClosed
      ? "Closed today"
      : `Open today ${timing.openTime ?? "--"} to ${timing.closeTime ?? "--"}`;

  const scan = () =>
    router.push(`/customer/qr-scanner?service=${encodeURIComponent(service)}`);

  const step = steps[active];
  const last = steps.length - 1;
  const go = (i: number) => setActive(Math.max(0, Math.min(last, i)));

  return (
    <main className="min-h-screen bg-(--background) px-4 pb-28 pt-4 text-(--text-primary)">
      <style>{`@keyframes guideIn{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}
        .guide-in{animation:guideIn .3s ease-out}
        @media (prefers-reduced-motion:reduce){.guide-in{animation:none}}`}</style>

      <div className="mx-auto max-w-6xl space-y-5">
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-4 text-center text-sm text-amber-900">
          <p className="font-semibold">
            Follow the steps below to understand how {service} works. To make an
            actual booking, you must be physically present at the store and scan
            the QR code displayed there.
          </p>
          <button type="button" onClick={scan} className="mx-auto mt-3 flex items-center gap-2 rounded-3xl bg-(--primary) px-5 py-2.5 font-semibold text-white transition hover:bg-(--primary-hover)">
            <QrCode size={18} /> Scan QR Code to Book
          </button>
        </div>

        <header className="flex flex-col gap-4 rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm lg:flex-row lg:items-center lg:gap-5">
          <div className="flex shrink-0 items-center gap-3">
            <button onClick={() => router.back()} aria-label="Go back" className="flex h-10 w-10 items-center justify-center rounded-full bg-(--background) hover:bg-(--surface-secondary)">
              <ArrowLeft size={21} />
            </button>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--primary)">
              <Store size={25} />
            </span>
            <div>
              <h1 className="text-base font-bold sm:text-lg">{store.name}</h1>
              <p className="text-xs text-(--text-secondary)">{service}</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-4 text-xs font-semibold">
            {store.contactNumber && (
              <a href={`tel:+91${store.contactNumber}`} className="flex items-center gap-2">
                <Phone size={16} className="text-(--primary)" /> +91 {store.contactNumber}
              </a>
            )}
            <button onClick={() => setScheduleVisible(true)} className="flex items-center gap-2 text-(--primary) hover:underline">
              <Clock3 size={16} /> {today}
            </button>
          </div>
          {store.address && (
            <p className="flex flex-1 gap-2 border-t border-(--border) pt-3 text-xs text-(--text-secondary) lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
              <MapPin size={17} className="shrink-0 text-(--primary)" /> {store.address}
            </p>
          )}
        </header>

        <section
          aria-label="Step by step walkthrough"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(active + 1);
            if (e.key === "ArrowLeft") go(active - 1);
          }}
          className="rounded-2xl border border-(--border) bg-(--surface) p-4 shadow-sm sm:p-5"
        >
          <div className="grid gap-5 md:grid-cols-[240px_minmax(0,1fr)]">
            <ol className="flex gap-2 overflow-x-auto pb-1 md:block md:overflow-visible">
              {steps.map((s, i) => {
                const StepIcon = icons[i];
                return (
                  <li key={s.title} className="relative shrink-0 md:pb-2">
                    {i < last && (
                      <span aria-hidden className={`absolute -bottom-1 left-[31px] top-12 hidden w-0.5 md:block ${i < active ? "bg-(--primary)" : "bg-(--border)"}`} />
                    )}
                    <button onClick={() => go(i)} aria-label={`Step ${i + 1}: ${s.title}`} aria-current={i === active ? "step" : undefined} className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${i === active ? "border-(--primary) bg-(--surface-secondary)" : "border-transparent hover:bg-(--surface-secondary)"}`}>
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 ${i <= active ? "border-(--primary) bg-(--primary) text-white" : "border-(--border) bg-(--surface) text-(--text-secondary)"}`}>
                        <StepIcon size={19} />
                      </span>
                      <span className="hidden text-sm font-semibold leading-5 md:block">{s.title}</span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="overflow-hidden rounded-2xl border border-(--border)">
              <div key={active} className="guide-in grid lg:grid-cols-2">
                <div aria-live="polite" className="p-5 sm:p-7">
                  <span className="inline-block rounded-full bg-(--surface-secondary) px-3 py-1 text-xs font-bold text-(--primary)">
                    Step {active + 1} of {steps.length}
                  </span>
                  <h2 className="mt-4 text-2xl font-bold">{step.title}</h2>
                  <p className="mt-3 leading-7 text-(--text-secondary)">{step.body}</p>
                  <ul className="mt-4 space-y-2">
                    {step.points?.map((point) => (
                      <li key={point} className="flex gap-2 text-sm">
                        <CheckCircle2 size={18} className="shrink-0 text-(--primary)" /> {point}
                      </li>
                    ))}
                  </ul>
                </div>
                <figure className="flex min-h-[320px] select-none flex-col items-center justify-center bg-(--surface-secondary) p-5">
                  <div className="pointer-events-none w-full max-w-[280px] rounded-2xl bg-(--surface) p-4 text-sm shadow-lg [&>div]:justify-center">
                    {step.example}
                  </div>
                  <figcaption className="mt-3 text-xs text-(--text-secondary)">Sample screen</figcaption>
                </figure>
              </div>
              <div className="flex gap-3 border-t border-(--border) p-4">
                <button onClick={() => go(active - 1)} disabled={active === 0} className="rounded-3xl border border-(--border) px-6 py-3 font-semibold disabled:opacity-40">
                  Previous
                </button>
                <button onClick={() => (active === last ? scan() : go(active + 1))} className="flex-1 rounded-3xl bg-(--primary) px-6 py-3 font-semibold text-white hover:bg-(--primary-hover)">
                  {active === last ? "Scan QR code to book" : `Next: ${steps[active + 1].title}`}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold">Good to know</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {notes.map((note) => (
              <p key={note} className="rounded-xl border border-(--border) bg-(--surface-secondary) p-4 text-sm leading-6">
                {note}
              </p>
            ))}
          </div>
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

/** Small non-clickable chips used inside examples. */
export function Chips({ items, active = 0 }: { items: string[]; active?: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item, i) => (
        <span
          key={item}
          className={`rounded-md border px-3 py-1.5 ${i === active ? "border-(--primary) font-bold text-(--primary)" : "border-(--border) text-(--text-secondary)"}`}
        >
          {item}
        </span>
      ))}
    </div>
  );
}