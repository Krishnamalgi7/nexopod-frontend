
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, LogOut, Moon, Sun } from "lucide-react";
import { useShopOwnerTheme } from "@/components/shopowner/ShopOwnerThemeProvider";

interface NavbarProps {
  onLogout: () => void;
}

export default function Navbar({ onLogout }: NavbarProps) {
  const router = useRouter();
  const { theme, toggleTheme } = useShopOwnerTheme();

  return (
    <header className="sticky top-4 z-40 mx-auto mt-4 w-[calc(100%-2rem)] max-w-7xl rounded-full border border-(--border) bg-(--navbar) shadow-sm backdrop-blur-md">
      <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
        <Link href="/shopowner/dashboard" className="flex flex-col">
          <h1 className="text-2xl font-extrabold tracking-tight text-(--text-primary)">
            Nexo<span className="text-(--primary)">Pod</span>
          </h1>
          <p className="-mt-1 text-xs font-medium text-(--text-secondary)">
            Shop Owner Portal
          </p>
        </Link>

        <div className="flex items-center gap-2 sm:gap-4">
          <button
            onClick={() => router.push("/shopowner/notifications")}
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

          <button
            type="button"
            onClick={onLogout}
            aria-label="Logout"
            className="flex items-center gap-2 rounded-2xl px-2 py-2 text-sm font-semibold text-red-500 transition hover:bg-red-50 sm:px-4"
          >
            <LogOut size={18} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
