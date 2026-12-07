
"use client";

import { X } from "lucide-react";

interface DayTiming {
  isClosed: boolean;
  openTime?: string;
  closeTime?: string;
}

interface WeeklyScheduleModalProps {
  storeName: string;
  weeklyTimings?: Record<string, DayTiming>;
  onClose: () => void;
  subtitle?: string;
}

const DAYS = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
];

export default function WeeklyScheduleModal({
  storeName,
  weeklyTimings,
  onClose,
  subtitle,
}: WeeklyScheduleModalProps) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-(--text-primary)/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-popup-title"
        className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-2xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h3
              id="schedule-popup-title"
              className="text-lg font-bold text-(--text-primary)"
            >
              Weekly Schedule
            </h3>

            <p className="mt-1 text-sm text-(--text-secondary)">
              {subtitle || storeName}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close schedule"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-(--text-secondary) transition hover:bg-(--surface-secondary)"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3">
          {DAYS.map(({ key, label }) => {
            const timing = weeklyTimings?.[key];

            return (
              <div
                key={key}
                className="flex items-center justify-between gap-3 border-b border-(--border) pb-3 last:border-0"
              >
                <span className="text-sm font-semibold text-(--text-primary)">
                  {label}
                </span>

                {timing?.isClosed ? (
                  <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
                    Closed
                  </span>
                ) : timing?.openTime && timing?.closeTime ? (
                  <span className="text-right text-sm font-medium text-(--text-secondary)">
                    {timing.openTime} – {timing.closeTime}
                  </span>
                ) : (
                  <span className="text-xs text-(--text-secondary)">
                    Not configured
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
