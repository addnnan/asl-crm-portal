import React, { Suspense, useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { FullScreenFallback, PageFallbackSkeleton } from "@/components/common/Skeletons";
import { AppSidebar } from "./AppSidebar";
import { TopNavbar } from "./TopNavbar";
import { LeadFormModal } from "@/components/leads/LeadFormModal";

const ROUTE_LABELS: Record<string, string> = {
  leads: "Travel Enquiries",
  customers: "Customer Database",
  pipeline: "Sales Pipeline",
  inbox: "Inbox & WhatsApp",
  tasks: "Follow-ups",
  packages: "Tour Packages",
  itineraries: "AI Itinerary Builder",
  quotations: "Quotations",
  bookings: "Bookings & Ops",
  vouchers: "Voucher Generator",
  invoices: "Invoices & Billing",
  suppliers: "Hotels & Suppliers",
  campaigns: "Campaigns",
  team: "Team Management",
  reports: "Reports & Analytics",
  "audit-log": "Audit Trail",
  settings: "Settings",
};

export function AppLayout() {
  const { isAuthenticated, isInitializing } = useAuth();
  const { sidebarMode, setSidebarMode, globalUi } = useTheme();
  const { pathname } = useLocation();
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  if (isInitializing) {
    return <FullScreenFallback />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const segments = pathname.split("/").filter(Boolean);

  const style = {
    "--sidebar-width": "16.25rem",
    "--sidebar-width-icon": "4.25rem",
  } as React.CSSProperties;

  return (
    <SidebarProvider
      style={style}
      open={sidebarMode === "expanded"}
      onOpenChange={(nextOpen) => setSidebarMode(nextOpen ? "expanded" : "compact")}
    >
      <div className="flex min-h-screen w-full bg-background selection:bg-primary/20 selection:text-primary">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
          <TopNavbar onQuickAddLead={() => setQuickAddOpen(true)} />
          <main className="flex-1 overflow-y-auto relative">
            {globalUi.elements.showBreadcrumbs && (
              <nav
                aria-label="Breadcrumb"
                className="border-b border-border/40 bg-muted/20 px-6 md:px-8 py-2 flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <Link to="/" className="hover:text-foreground inline-flex items-center gap-1">
                  <Home className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </Link>
                {segments.map((seg, idx) => {
                  const path = "/" + segments.slice(0, idx + 1).join("/");
                  const label = ROUTE_LABELS[seg] || seg;
                  const isLast = idx === segments.length - 1;
                  return (
                    <React.Fragment key={path}>
                      <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                      {isLast ? (
                        <span className="font-medium text-foreground capitalize">{label}</span>
                      ) : (
                        <Link to={path} className="hover:text-foreground capitalize">
                          {label}
                        </Link>
                      )}
                    </React.Fragment>
                  );
                })}
              </nav>
            )}
            <Suspense fallback={<PageFallbackSkeleton />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>

      <LeadFormModal open={quickAddOpen} onOpenChange={setQuickAddOpen} />
    </SidebarProvider>
  );
}
