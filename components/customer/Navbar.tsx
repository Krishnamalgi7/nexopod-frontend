
"use client";

import { Bell, Sun, Moon } from "lucide-react";
import { useCustomerTheme } from "@/components/customer/CustomerThemeProvider";

export default function Navbar() {
  const { theme, toggleTheme } = useCustomerTheme();

  return (
    <header className="relative mx-auto mt-4 w-[calc(100%-2rem)] max-w-7xl rounded-full border border-(--border) bg-(--navbar) shadow-sm backdrop-blur-md">
      <div className="flex h-[70px] items-center justify-between px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col">
          <h1 className="text-2xl font-extrabold tracking-tight text-(--text-primary)">
            Nexo<span className="text-(--primary)">Pod</span>
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-2xl text-(--text-primary) transition hover:bg-(--surface-secondary) hover:text-(--primary)"
          >
            <Bell size={21} strokeWidth={2} />
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            aria-pressed={theme === "dark"}
            className="relative flex h-9 w-[68px] shrink-0 items-center rounded-full bg-(--surface-secondary) p-1 transition-colors duration-300"
          >
            <Sun
              size={16}
              className={`absolute left-2.5 transition-colors ${
                theme === "light"
                  ? "text-(--primary)"
                  : "text-(--text-secondary)"
              }`}
            />

            <Moon
              size={16}
              className={`absolute right-2.5 transition-colors ${
                theme === "dark"
                  ? "text-(--primary)"
                  : "text-(--text-secondary)"
              }`}
            />

            <span
              className={`absolute left-1 top-1 h-7 w-7 rounded-full bg-(--surface) shadow-md transition-transform duration-300 ${
                theme === "dark" ? "translate-x-7" : "translate-x-0"
              }`}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
