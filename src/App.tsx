import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/context/AuthContext";
import { CrmProvider } from "@/context/CrmContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { FullScreenFallback } from "@/components/common/Skeletons";
import { EnabledModulesConfig } from "@/types/customization";

const LoginPage = lazy(() => import("@/pages/LoginPage"));
const DashboardPage = lazy(() => import("@/pages/DashboardPage"));
const LeadsPage = lazy(() => import("@/pages/LeadsPage"));
const LeadDetailPage = lazy(() => import("@/pages/LeadDetailPage"));
const CustomersPage = lazy(() => import("@/pages/CustomersPage"));
const PipelinePage = lazy(() => import("@/pages/PipelinePage"));
const InboxPage = lazy(() => import("@/pages/InboxPage"));
const TasksPage = lazy(() => import("@/pages/TasksPage"));
const PackagesPage = lazy(() => import("@/pages/PackagesPage"));
const ItinerariesPage = lazy(() => import("@/pages/ItinerariesPage"));
const QuotationsPage = lazy(() => import("@/pages/QuotationsPage"));
const BookingsPage = lazy(() => import("@/pages/BookingsPage"));
const VouchersPage = lazy(() => import("@/pages/VouchersPage"));
const InvoicesPage = lazy(() => import("@/pages/InvoicesPage"));
const SuppliersPage = lazy(() => import("@/pages/SuppliersPage"));
const CampaignsPage = lazy(() => import("@/pages/CampaignsPage"));
const TeamPage = lazy(() => import("@/pages/TeamPage"));
const ReportsPage = lazy(() => import("@/pages/ReportsPage"));
const AuditLogPage = lazy(() => import("@/pages/AuditLogPage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const HowItWorksPage = lazy(() => import("@/pages/HowItWorksPage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));

function ModuleGate({
  moduleKey,
  children,
}: {
  moduleKey: keyof EnabledModulesConfig | "howItWorks";
  children: React.ReactNode;
}) {
  const { globalUi } = useTheme();
  const enabled =
    moduleKey === "howItWorks"
      ? globalUi.enableHowItWorks
      : globalUi.enabledModules[moduleKey];
  if (!enabled) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <CrmProvider>
          <TooltipProvider>
            <BrowserRouter>
              <Suspense fallback={<FullScreenFallback />}>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route
                    path="/how-it-works"
                    element={
                      <ModuleGate moduleKey="howItWorks">
                        <HowItWorksPage />
                      </ModuleGate>
                    }
                  />
                  <Route element={<AppLayout />}>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/leads" element={<LeadsPage />} />
                    <Route path="/leads/:id" element={<LeadDetailPage />} />
                    <Route path="/customers" element={<ModuleGate moduleKey="customers"><CustomersPage /></ModuleGate>} />
                    <Route path="/pipeline" element={<ModuleGate moduleKey="pipeline"><PipelinePage /></ModuleGate>} />
                    <Route path="/inbox" element={<ModuleGate moduleKey="inbox"><InboxPage /></ModuleGate>} />
                    <Route path="/tasks" element={<ModuleGate moduleKey="tasks"><TasksPage /></ModuleGate>} />
                    <Route path="/packages" element={<ModuleGate moduleKey="packages"><PackagesPage /></ModuleGate>} />
                    <Route path="/itineraries" element={<ModuleGate moduleKey="itineraries"><ItinerariesPage /></ModuleGate>} />
                    <Route path="/quotations" element={<ModuleGate moduleKey="quotations"><QuotationsPage /></ModuleGate>} />
                    <Route path="/bookings" element={<ModuleGate moduleKey="bookings"><BookingsPage /></ModuleGate>} />
                    <Route path="/vouchers" element={<ModuleGate moduleKey="vouchers"><VouchersPage /></ModuleGate>} />
                    <Route path="/invoices" element={<ModuleGate moduleKey="invoices"><InvoicesPage /></ModuleGate>} />
                    <Route path="/suppliers" element={<ModuleGate moduleKey="suppliers"><SuppliersPage /></ModuleGate>} />
                    <Route path="/campaigns" element={<ModuleGate moduleKey="campaigns"><CampaignsPage /></ModuleGate>} />
                    <Route path="/team" element={<TeamPage />} />
                    <Route path="/reports" element={<ModuleGate moduleKey="reports"><ReportsPage /></ModuleGate>} />
                    <Route path="/audit-log" element={<ModuleGate moduleKey="auditLog"><AuditLogPage /></ModuleGate>} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/dashboard" element={<Navigate to="/" replace />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
            <Toaster />
          </TooltipProvider>
        </CrmProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
