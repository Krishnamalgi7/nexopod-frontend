
"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  PackageCheck,
} from "lucide-react";
import LoadingState from "@/components/common/LoadingState";

function PickMeLaterOptionsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const storeId = searchParams.get("storeId");

  const handleBookService = () => {
    if (!storeId) return;

    router.push(
      `/customer/create-booking/pick-me-later?storeId=${encodeURIComponent(storeId)}`,
    );
  };

  const handlePickup = () => {
    if (!storeId) return;

    router.push(
      `/customer/create-booking/pick-me-later/pickup?storeId=${encodeURIComponent(storeId)}`,
    );
  };

  if (!storeId) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-(--background) px-5 text-center">
        <h2 className="text-xl font-bold text-(--text-primary)">
          Store information is missing.
        </h2>
        <button
          type="button"
          onClick={() => router.back()}
          className="mt-5 rounded-xl bg-(--primary) px-6 py-3 font-semibold text-white"
        >
          Go Back
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-(--background) px-4 pb-12 pt-5 text-(--text-primary) sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-4xl">
        {/* Header */}
        <header className="flex items-center gap-4 py-4">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Go back"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-(--border) bg-(--surface) text-(--text-primary) shadow-sm transition hover:bg-(--surface-secondary)"
          >
            <ArrowLeft size={21} />
          </button>

          <div>
            <h1 className="text-xl font-extrabold sm:text-2xl">
              Pick Me Later
            </h1>
            <p className="mt-1 text-sm text-(--text-secondary)">
              What would you like to do?
            </p>
          </div>
        </header>

        {/* Options */}
        <section className="mt-10">
          <h2 className="text-2xl font-bold sm:text-3xl">
            Choose an Option
          </h2>

          <p className="mt-2 text-sm text-(--text-secondary) sm:text-base">
            Select how you want to use the Pick Me Later service.
          </p>

          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            {/* Book Service */}
            <button
              type="button"
              onClick={handleBookService}
              className="group rounded-3xl border border-(--border) bg-(--surface) p-6 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-(--primary) hover:shadow-lg sm:p-8"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-(--surface-secondary) text-(--primary)">
                <CalendarClock size={34} />
              </div>

              <h3 className="mt-6 text-xl font-bold">
                Book Service
              </h3>

              <p className="mt-3 min-h-12 text-sm leading-6 text-(--text-secondary)">
                Store your items at this store now and collect them later.
              </p>

              <div className="mt-7 flex items-center justify-between">
                <span className="text-sm font-bold text-(--primary)">
                  Continue to booking
                </span>
                <ArrowRight
                  size={21}
                  className="text-(--primary) transition-transform group-hover:translate-x-1"
                />
              </div>
            </button>

            {/* Pickup */}
            <button
              type="button"
              onClick={handlePickup}
              className="group rounded-3xl border border-(--border) bg-(--surface) p-6 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-(--primary) hover:shadow-lg sm:p-8"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-(--surface-secondary) text-(--primary)">
                <PackageCheck size={34} />
              </div>

              <h3 className="mt-6 text-xl font-bold">
                Pickup
              </h3>

              <p className="mt-3 min-h-12 text-sm leading-6 text-(--text-secondary)">
                Collect items that were previously stored at this store.
              </p>

              <div className="mt-7 flex items-center justify-between">
                <span className="text-sm font-bold text-(--primary)">
                  Continue to pickup
                </span>
                <ArrowRight
                  size={21}
                  className="text-(--primary) transition-transform group-hover:translate-x-1"
                />
              </div>
            </button>
          </div>
        </section>

        <p className="mt-8 text-center text-sm text-(--text-secondary)">
          Choose one option to continue.
        </p>
      </div>
    </main>
  );
}

export default function PickMeLaterOptionsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-(--background)">
          <LoadingState size={100} />
        </div>
      }
    >
      <PickMeLaterOptionsContent />
    </Suspense>
  );
}
