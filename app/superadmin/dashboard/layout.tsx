import DashboardAuthGuard from "@/components/superadmin/dashboard/DashboardAuthGuard";
import { SuperAdminThemeProvider } from "@/components/superadmin/dashboard/SuperAdminThemeProvider";

export const instant = false;

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <SuperAdminThemeProvider>
            <DashboardAuthGuard>
                {children}
            </DashboardAuthGuard>
        </SuperAdminThemeProvider>
    );
}

