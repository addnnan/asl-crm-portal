import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/context/AuthContext";
import { CrmProvider } from "@/context/CrmContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AppLayout } from "@/components/layout/AppLayout";

import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import LeadsPage from "@/pages/LeadsPage";
import LeadDetailPage from "@/pages/LeadDetailPage";
import CustomersPage from "@/pages/CustomersPage";
import PipelinePage from "@/pages/PipelinePage";
import InboxPage from "@/pages/InboxPage";
import TasksPage from "@/pages/TasksPage";
import PackagesPage from "@/pages/PackagesPage";
import ItinerariesPage from "@/pages/ItinerariesPage";
import QuotationsPage from "@/pages/QuotationsPage";
import BookingsPage from "@/pages/BookingsPage";
import VouchersPage from "@/pages/VouchersPage";
import InvoicesPage from "@/pages/InvoicesPage";
import SuppliersPage from "@/pages/SuppliersPage";
import CampaignsPage from "@/pages/CampaignsPage";
import TeamPage from "@/pages/TeamPage";
import ReportsPage from "@/pages/ReportsPage";
import AuditLogPage from "@/pages/AuditLogPage";
import SettingsPage from "@/pages/SettingsPage";
import HowItWorksPage from "@/pages/HowItWorksPage";
import NotFoundPage from "@/pages/NotFoundPage";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CrmProvider>
          <TooltipProvider>
            <BrowserRouter>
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
            </BrowserRouter>
            <Toaster />
          </TooltipProvider>
        </CrmProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
