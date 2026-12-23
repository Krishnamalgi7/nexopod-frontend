"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ScanQrCode, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const navigation = [
  {
    label: "Home",
    href: "/customer/home",
    icon: Home,
  },
  {
    label: "QR Scanner",
    href: "/customer/qr-scanner",
    icon: ScanQrCode,
  },
  {
    label: "All Stores",
    href: "/customer/all-stores",
    icon: Store,
  },
];

export default function BottomNavigation() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  const [bottomOffset, setBottomOffset] = useState(16);

  useEffect(() => {
    const updateBottomPosition = () => {
      const visualViewport = window.visualViewport;
      if (pathname !== "/customer/home") {
        setBottomOffset(16);
        return;
      }
      if (!visualViewport) {
        setBottomOffset(16);
        return;
      }

      const offset =
        window.innerHeight -
        visualViewport.height -
        visualViewport.offsetTop +
        16;

      setBottomOffset(Math.max(16, offset));
    };

    updateBottomPosition();

    window.addEventListener("resize", updateBottomPosition);
    window.visualViewport?.addEventListener("resize", updateBottomPosition);
    window.visualViewport?.addEventListener("scroll", updateBottomPosition);

    return () => {
      window.removeEventListener("resize", updateBottomPosition);
      window.visualViewport?.removeEventListener(
        "resize",
        updateBottomPosition,
      );
      window.visualViewport?.removeEventListener(
        "scroll",
        updateBottomPosition,
      );
    };
  }, [pathname]);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <nav
      style={{
        position: "fixed",
        left: "50vw",
        bottom: `calc(${bottomOffset}px + var(--safe-area-bottom))`,
        width: "88vw",
        maxWidth: "672px",
        transform: "translateX(-50%)",
        boxSizing: "border-box",
        zIndex: 9999,
      }}
      className="rounded-full border border-(--border) bg-(--navbar) p-2 shadow-[0_8px_30px_rgba(20,45,70,0.16)] backdrop-blur-xl"
    >
      <div className="grid h-[64px] w-full grid-cols-3 items-center">
        {navigation.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;

          const className = [
            "flex h-[50px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 transition-all duration-200",
            active
              ? "bg-(--surface-secondary) text-(--primary) ring-1 ring-(--primary)/25 shadow-sm"
              : "text-(--text-secondary) hover:bg-(--surface-secondary) hover:text-(--text-primary)",
          ].join(" ");

          return (
            <Link key={item.href} href={item.href} className={className}>
              <Icon size={23} strokeWidth={active ? 2.5 : 2} />
              <span className="whitespace-nowrap text-[11px] font-semibold sm:text-xs">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>,
    document.body,
  );
}
