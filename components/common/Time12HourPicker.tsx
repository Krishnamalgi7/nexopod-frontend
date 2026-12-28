
"use client";

import { useEffect, useRef, useState } from "react";

interface Time12HourPickerProps {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  className?: string;
}

type MenuType = "hour" | "minute" | "period" | null;

interface PickerColumnProps {
  label: string;
  value: string;
  options: string[];
  isOpen: boolean;
  disabled: boolean;
  widthClass: string;
  onToggle: () => void;
  onSelect: (value: string) => void;
}

function PickerColumn({
  label,
  value,
  options,
  isOpen,
  disabled,
  widthClass,
  onToggle,
  onSelect,
}: PickerColumnProps) {
  return (
    <div className={`relative min-w-0 ${widthClass}`}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        disabled={disabled}
        onClick={onToggle}
        className="flex w-full min-w-0 items-center justify-between gap-1 rounded-lg border border-(--border) bg-(--surface) px-2 py-2 text-xs text-(--text-primary) outline-none transition hover:border-(--primary) focus:border-(--primary) disabled:opacity-50"
      >
        <span className="truncate">{value}</span>
        <span className="shrink-0 text-[9px] text-(--text-secondary)">
          ▼
        </span>
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute left-0 top-full z-[100] mt-1 max-h-48 w-full min-w-[52px] overflow-y-auto overscroll-contain rounded-lg border border-(--border) bg-(--surface) py-1 shadow-xl"
        >
          {options.map((option) => (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={value === option}
              onClick={() => onSelect(option)}
              className={`block w-full px-2 py-2 text-center text-xs transition hover:bg-(--surface-secondary) ${
                value === option
                  ? "bg-(--surface-secondary) font-bold text-(--primary)"
                  : "text-(--text-primary)"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Time12HourPicker({
  value,
  disabled = false,
  onChange,
  className = "",
}: Time12HourPickerProps) {
  const [openMenu, setOpenMenu] = useState<MenuType>(null);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      if (
        pickerRef.current &&
        !pickerRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const match = value.match(/^(\d{2}):(\d{2})$/);

  const hours24 = match ? Number(match[1]) : 9;
  const minutes = match ? match[2] : "00";

  const hour12 = String(hours24 % 12 || 12);
  const period = hours24 >= 12 ? "PM" : "AM";

  const updateTime = (
    hour: string,
    minute: string,
    ampm: string,
  ) => {
    let hour24 = Number(hour) % 12;

    if (ampm === "PM") {
      hour24 += 12;
    }

    onChange(`${String(hour24).padStart(2, "0")}:${minute}`);
    setOpenMenu(null);
  };

  const hours = Array.from({ length: 12 }, (_, index) =>
    String(index + 1),
  );

  const minuteOptions = Array.from({ length: 60 }, (_, index) =>
    String(index).padStart(2, "0"),
  );

  return (
    <div
      ref={pickerRef}
      className={`relative flex w-full min-w-0 items-center gap-1 ${className}`}
    >
      <PickerColumn
        label="Hour"
        value={hour12}
        options={hours}
        isOpen={openMenu === "hour"}
        disabled={disabled}
        widthClass="flex-1"
        onToggle={() =>
          setOpenMenu(openMenu === "hour" ? null : "hour")
        }
        onSelect={(hour) => updateTime(hour, minutes, period)}
      />

      <span className="shrink-0 text-xs text-(--text-secondary)">
        :
      </span>

      <PickerColumn
        label="Minute"
        value={minutes}
        options={minuteOptions}
        isOpen={openMenu === "minute"}
        disabled={disabled}
        widthClass="flex-1"
        onToggle={() =>
          setOpenMenu(openMenu === "minute" ? null : "minute")
        }
        onSelect={(minute) => updateTime(hour12, minute, period)}
      />

      <PickerColumn
        label="AM or PM"
        value={period}
        options={["AM", "PM"]}
        isOpen={openMenu === "period"}
        disabled={disabled}
        widthClass="flex-1"
        onToggle={() =>
          setOpenMenu(openMenu === "period" ? null : "period")
        }
        onSelect={(ampm) => updateTime(hour12, minutes, ampm)}
      />
    </div>
  );
}
