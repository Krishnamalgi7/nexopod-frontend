"use client";

import { usePathname } from "next/navigation";
import BottomNavigation from "@/components/customer/BottomNavigation";
import CustomerThemeProvider from "@/components/customer/CustomerThemeProvider";
import CustomerHomeContent from "@/components/customer/CustomerHomeContent";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isHome = pathname === "/customer/home";

  return (
    <CustomerThemeProvider>
      <div className="min-h-screen bg-(--background) text-(--text-primary)">
                <div className={isHome ? "block" : "hidden"}>
          <CustomerHomeContent />
        </div>

        {!isHome && (
          <main className="pb-[calc(7rem+var(--safe-area-bottom))]">
            {children}
          </main>
        )}

        <BottomNavigation />
      </div>
    </CustomerThemeProvider>
  );
}
