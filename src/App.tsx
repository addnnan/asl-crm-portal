import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/context/AuthContext";
import { CrmProvider } from "@/context/CrmContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { FullScreenFallback } from "@/components/common/Skeletons";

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

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CrmProvider>
          <TooltipProvider>
            <BrowserRouter>
              <Suspense fallback={<FullScreenFallback />}>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/how-it-works" element={<HowItWorksPage />} />
                  <Route element={<AppLayout />}>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/leads" element={<LeadsPage />} />
                    <Route path="/leads/:id" element={<LeadDetailPage />} />
                    <Route path="/customers" element={<CustomersPage />} />
                    <Route path="/pipeline" element={<PipelinePage />} />
                    <Route path="/inbox" element={<InboxPage />} />
                    <Route path="/tasks" element={<TasksPage />} />
                    <Route path="/packages" element={<PackagesPage />} />
                    <Route path="/itineraries" element={<ItinerariesPage />} />
                    <Route path="/quotations" element={<QuotationsPage />} />
                    <Route path="/bookings" element={<BookingsPage />} />
                    <Route path="/vouchers" element={<VouchersPage />} />
                    <Route path="/invoices" element={<InvoicesPage />} />
                    <Route path="/suppliers" element={<SuppliersPage />} />
                    <Route path="/campaigns" element={<CampaignsPage />} />
                    <Route path="/team" element={<TeamPage />} />
                    <Route path="/reports" element={<ReportsPage />} />
                    <Route path="/audit-log" element={<AuditLogPage />} />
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
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
