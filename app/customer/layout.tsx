
import BottomNavigation from "@/components/customer/BottomNavigation";
import CustomerThemeProvider from "@/components/customer/CustomerThemeProvider";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
  <CustomerThemeProvider>
    <div className="min-h-screen bg-(--background) text-(--text-primary)">
      <main className="pb-28">
        {children}
      </main>

      <BottomNavigation />
    </div>
  </CustomerThemeProvider>
);
}
