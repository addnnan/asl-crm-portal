import React, { Suspense, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { SidebarProvider } from "@/components/ui/sidebar";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { PageFallbackSkeleton } from "@/components/common/Skeletons";
import { AppSidebar } from "./AppSidebar";
import { TopNavbar } from "./TopNavbar";
import { LeadFormModal } from "@/components/leads/LeadFormModal";

export function AppLayout() {
  const { isAuthenticated } = useAuth();
  const { sidebarMode, setSidebarMode } = useTheme();
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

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
