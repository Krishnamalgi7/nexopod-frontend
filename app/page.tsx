"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  Search,
  ShieldCheck,
  Store,
  UserRound,
  Waypoints,
  Sun,
  Moon,
} from "lucide-react";

const features = [
  {
    icon: Search,
    title: "Discover Services",
    description: "Explore services from nearby stores.",
  },
  {
    icon: CalendarDays,
    title: "Book Appointments",
    description: "Choose a time that works for you.",
  },
  {
    icon: MapPin,
    title: "Nearby Stores",
    description: "Find trusted stores around you.",
  },
];

export default function HomePage() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const savedTheme = localStorage.getItem("nexopod-landing-theme");

    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    }
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";

    setTheme(nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem("nexopod-landing-theme", nextTheme);
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-(--background) text-(--text-primary)">
      {/* Premium soft abstract background */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-[550px] w-[550px] rounded-full bg-(--primary)/20 blur-[100px]" />

      <div className="pointer-events-none absolute -right-40 top-[25%] h-[600px] w-[600px] rounded-full bg-(--primary)/15 blur-[120px]" />

      <div className="pointer-events-none absolute -bottom-48 left-[25%] h-[500px] w-[500px] rounded-full bg-(--primary)/10 blur-[110px]" />

      <div className="pointer-events-none absolute left-[45%] top-[10%] h-[250px] w-[250px] rounded-full bg-(--primary)/10 blur-[90px]" />

      {/* Background decorations */}
      <div className="pointer-events-none absolute -left-40 top-[58%] h-80 w-80 rounded-full bg-(--surface-secondary) blur-3xl" />
      <div className="pointer-events-none absolute -right-40 top-0 h-96 w-96 rounded-full bg-(--surface-secondary) blur-3xl" />

      {/* Header */}
      <header className="relative z-10 mx-auto mb-0 flex w-full max-w-[1440px] flex-row items-center justify-between gap-3 px-5 py-4 sm:px-10 lg:px-16">
        <Link href="/" className="flex items-center">
          <Image
            src="/nexonpod-notextlogo.png"
            alt="NexonPod Logo"
            width={120}
            height={100}
            priority
            className="h-20 w-22 object-contain sm:h-24 sm:w-40"
          />

          <span className="text-3xl font-extrabold tracking-tight">
            Nexon<span className="text-(--primary)">Pod</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          aria-pressed={theme === "dark"}
          className="relative flex h-10 w-[72px] shrink-0 items-center rounded-full bg-(--surface-secondary) p-1 transition-colors duration-300"
        >
          <Sun
            size={17}
            className={`absolute left-2.5 transition-colors ${
              theme === "light" ? "text-(--primary)" : "text-(--text-secondary)"
            }`}
          />
          <Moon
            size={17}
            className={`absolute right-2.5 transition-colors ${
              theme === "dark" ? "text-(--primary)" : "text-(--text-secondary)"
            }`}
          />
          <span
            className={`absolute left-1 top-1 h-8 w-8 rounded-full bg-(--surface) shadow-md transition-transform duration-300 ${
              theme === "dark" ? "translate-x-8" : "translate-x-0"
            }`}
          />
        </button>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto grid w-full max-w-[1440px] items-center gap-10 px-6 pb-12 pt-2 sm:px-10 lg:grid-cols-2 lg:gap-8 lg:px-16 lg:pb-16 lg:pt-12">
        <div className="max-w-[680px]">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full bg-(--surface-secondary) px-5 py-3 text-sm font-bold text-(--primary)">
            <UserRound size={19} />
            Conveninence at its best
          </div>

          <h1 className="text-3xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-[64px]">
            Book Services
            <br />
            Easily with <span className="text-(--primary)">NexonPod</span>
          </h1>

          <p className="mt-6 max-w-[600px] text-lg leading-relaxed text-(--text-secondary) sm:text-xl">
            Find nearby stores, explore services, and book appointments in just
            a few clicks.
          </p>

          <Link
            href="/customer/home"
            className="mt-9 inline-flex min-w-[220px] items-center justify-center gap-4 rounded-full bg-(--primary) hover:bg-(--primary-hover) px-9 py-5 text-lg font-bold text-white shadow-[0_12px_25px_rgba(0,191,165,0.22)] transition hover:-translate-y-1 hover:shadow-lg"
          >
            Get Started
            <ArrowRight size={25} />
          </Link>
        </div>

        {/* Right-side illustration */}
        <div className="relative mx-auto flex w-full max-w-[590px] items-center justify-center">
          <div className="absolute aspect-square w-[80%] rounded-full bg-(--surface-secondary)" />
          <Image
            src="/nexonpodlanding.png"
            alt="NexonPod local store illustration"
            width={1000}
            height={1000}
            priority
            className="relative z-10 h-auto w-full object-contain"
          />
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 mx-auto grid w-full max-w-[1440px] gap-8 px-6 pb-12 sm:px-10 md:grid-cols-3 lg:px-16 lg:pb-16">
        {features.map((feature, index) => {
          const Icon = feature.icon;

          return (
            <div
              key={feature.title}
              className={`flex flex-col items-center px-4 text-center ${
                index !== 0 ? "md:border-l md:border-(--border)" : ""
              }`}
            >
              <div className="mb-4 flex h-18 w-20 items-center justify-center rounded-[22px] bg-(--surface-secondary)">
                <Icon
                  size={35}
                  strokeWidth={2.5}
                  className="text-(--primary)"
                />
              </div>

              <h2 className="text-xl font-extrabold sm:text-1xl">
                {feature.title}
              </h2>

              <p className="mt-2 text-base text-(--text-secondary) sm:text-lg">
                {feature.description}
              </p>
            </div>
          );
        })}
      </section>

      {/* Login options */}
      <footer className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-center gap-3 px-6 pb-10 sm:px-10 lg:px-16 mt-12">
        <Link
          href="/shopowner/login"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-(--primary) px-5 py-3 text-sm font-bold text-(--primary) transition hover:bg-(--surface-secondary) sm:px-7"
        >
          <Store size={19} />
          Login as Shop Owner
        </Link>

        <Link
          href="/superadmin/login"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-(--primary) px-5 py-3 text-sm font-bold text-(--primary) transition hover:bg-(--surface-secondary) sm:px-7"
        >
          <ShieldCheck size={19} />
          Login as Admin
        </Link>
      </footer>
    </main>
  );
}
