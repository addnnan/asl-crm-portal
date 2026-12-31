import { Suspense, lazy, useMemo } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import {
  Activity,
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  FileText,
  MapPin,
  PhoneCall,
  Sparkles,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useCrm } from "@/context/CrmContext";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import {
  ChartSkeleton,
  StatCardsSkeleton,
  TableSkeleton,
} from "@/components/common/Skeletons";
import { LeadStatusBadge, SourceBadge, TripTypeBadge } from "@/components/common/StatusBadge";
import { formatCurrency, formatPax, getInitials, isSameDay } from "@/utils/crmHelpers";

const DashboardCharts = lazy(() =>
  import("@/components/dashboard/DashboardCharts").then((m) => ({
    default: m.DashboardCharts,
  })),
);

export default function DashboardPage() {
  const { leads, bookings, quotations, teamMembers, settings, leadLoading, leadError, refreshAll } = useCrm();
  const { user } = useAuth();
  const { globalUi } = useTheme();
  const isLoading = useSimulatedLoading(320);
  const widgets = globalUi.dashboardWidgets;

  const metrics = useMemo(() => {
    const total = leads.length;
    const newToday = leads.filter((l) => isSameDay(l.createdAt)).length;
    const contacted = leads.filter((l) => l.status === "contacted").length;
    const qualified = leads.filter((l) =>
      ["qualified", "proposal_sent", "negotiation"].includes(l.status),
    ).length;
    const converted = leads.filter((l) => l.status === "converted").length;
    const lost = leads.filter((l) => l.status === "lost").length;
    const conversionRate = total > 0 ? ((converted / total) * 100).toFixed(1) : "0.0";
    const bookedRevenue = bookings
      .filter((b) => b.bookingStatus !== "Cancelled")
      .reduce((sum, b) => sum + b.totalAmount, 0);
    const activeQuotes = quotations.filter((q) => ["Sent", "Revised"].includes(q.status)).length;

    return {
      total,
      newToday,
      contacted,
      qualified,
      converted,
      lost,
      conversionRate,
      bookedRevenue,
      activeQuotes,
      bookingsCount: bookings.filter((b) => b.bookingStatus !== "Cancelled").length,
    };
  }, [leads, bookings, quotations]);

  const recentLeads = useMemo(() => {
    return [...leads]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6);
  }, [leads]);

  const recentActivities = useMemo(() => {
    const flat = leads.flatMap((lead) =>
      lead.activities.slice(0, 2).map((act) => ({
        ...act,
        leadId: lead.id,
        leadName: lead.name,
        destination: lead.destination,
      })),
    );
    return flat
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 7);
  }, [leads]);

  const salesPerformance = useMemo(() => {
    return teamMembers
      .filter((m) => m.active && m.role !== "Admin")
      .map((member) => {
        const assigned = leads.filter((l) => l.assignedToId === member.id);
        const converted = assigned.filter((l) => l.status === "converted");
        const revenue = converted.reduce((s, l) => s + l.budget, 0);
        const targetPct = Math.min(
          100,
          Math.round((assigned.length / Math.max(1, member.monthlyTarget)) * 100),
        );
        return {
          member,
          assignedCount: assigned.length,
          convertedCount: converted.length,
          revenue,
          targetPct,
        };
      })
      .sort((a, b) => b.convertedCount - a.convertedCount || b.assignedCount - a.assignedCount);
  }, [leads, teamMembers]);

  if (isLoading || leadLoading) {
    return (
      <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6">
        <div className="space-y-2">
          <div className="h-8 w-56 bg-muted rounded animate-pulse" />
          <div className="h-4 w-80 bg-muted/60 rounded animate-pulse" />
        </div>
        <StatCardsSkeleton count={4} />
        <ChartSkeleton />
        <div className="bg-card border border-border/60 rounded-xl">
          <TableSkeleton rows={5} />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {leadError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <span>Failed to sync live CRM data from backend: {leadError}</span>
          <button
            type="button"
            onClick={() => void refreshAll().catch(() => undefined)}
            className="px-3 py-1 rounded border border-destructive/40 bg-background/60 text-xs font-medium hover:bg-background"
          >
            Retry
          </button>
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            {globalUi.labels.dashboardTitle || "Travel CRM Dashboard"}
          </h1>
          <p className="crm-help-text text-muted-foreground mt-1 text-sm">
            Welcome back, <span className="text-foreground font-medium">{user?.name}</span>. Overview
            of holiday enquiries, active quotations, and confirmed tour bookings.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {globalUi.enabledModules.packages && (
            <Link
              to="/packages"
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-border/60 bg-card hover:bg-muted/40 transition-colors"
            >
              Tour Packages
            </Link>
          )}
          {globalUi.enabledModules.bookings && (
            <Link
              to="/bookings"
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-border/60 bg-card hover:bg-muted/40 transition-colors"
            >
              Bookings ({metrics.bookingsCount})
            </Link>
          )}
          <Link
            to="/leads"
            className="px-3.5 py-2 text-xs font-medium rounded-lg bg-primary/15 text-primary border border-primary/25 hover:bg-primary/25 transition-colors"
          >
            Enquiries Queue
          </Link>
        </div>
      </div>

      {/* Primary KPI Cards */}
      {widgets.primaryKpis && <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="glass-panel border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Enquiries</CardTitle>
            <Users className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground font-mono">{metrics.total}</div>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="text-blue-400 font-medium">+{metrics.newToday}</span> received today
            </p>
          </CardContent>
        </Card>

        <Card className="glass-panel border-l-4 border-l-amber-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Quotations</CardTitle>
            <FileText className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground font-mono">{metrics.activeQuotes}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {metrics.qualified} qualified / negotiating
            </p>
          </CardContent>
        </Card>

        <Card className="glass-panel border-l-4 border-l-emerald-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Confirmed Bookings</CardTitle>
            <Briefcase className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground font-mono">{metrics.bookingsCount}</div>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="text-emerald-400 font-medium">
                {formatCurrency(metrics.bookedRevenue, settings.currency)}
              </span>{" "}
              total booked
            </p>
          </CardContent>
        </Card>

        <Card className="glass-panel border-l-4 border-l-purple-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Conversion Rate</CardTitle>
            <TrendingUp className="w-4 h-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground font-mono">{metrics.conversionRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {metrics.converted} booked • {metrics.lost} lost
            </p>
          </CardContent>
        </Card>
      </div>}

      {/* Secondary Compact Strip */}
      {widgets.secondaryStrip && <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card/70 border border-border/50 rounded-xl px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">New Enquiries Today</p>
            <p className="text-lg font-bold font-mono mt-0.5">{metrics.newToday}</p>
          </div>
          <Sparkles className="w-4 h-4 text-blue-400" />
        </div>
        <div className="bg-card/70 border border-border/50 rounded-xl px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Contacted</p>
            <p className="text-lg font-bold font-mono mt-0.5">{metrics.contacted}</p>
          </div>
          <PhoneCall className="w-4 h-4 text-cyan-400" />
        </div>
        <div className="bg-card/70 border border-border/50 rounded-xl px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Booked Enquiries</p>
            <p className="text-lg font-bold font-mono mt-0.5 text-emerald-400">{metrics.converted}</p>
          </div>
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        </div>
        <div className="bg-card/70 border border-border/50 rounded-xl px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Lost Enquiries</p>
            <p className="text-lg font-bold font-mono mt-0.5 text-red-400">{metrics.lost}</p>
          </div>
          <XCircle className="w-4 h-4 text-red-400" />
        </div>
      </div>}

      {widgets.charts && (
        <Suspense fallback={<ChartSkeleton />}>
          <DashboardCharts leads={leads} />
        </Suspense>
      )}

      {/* Recent Enquiries + Consultant Performance */}
      {(widgets.recentLeads || widgets.salesPerformance) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {widgets.recentLeads && <Card className={`${widgets.salesPerformance ? "lg:col-span-7" : "lg:col-span-12"} bg-card border-border/60 shadow-xl shadow-black/10 overflow-hidden`}>
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 bg-muted/20 py-4">
            <div>
              <CardTitle className="text-base font-semibold">Recent Travel Enquiries</CardTitle>
              <CardDescription>Latest customer holiday requests with destination & budget</CardDescription>
            </div>
            <Link to="/leads" className="text-xs text-primary hover:underline font-medium flex items-center gap-1">
              View queue <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-muted/40 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-4 py-3 font-medium">Traveller</th>
                  <th className="px-4 py-3 font-medium">Destination</th>
                  <th className="px-4 py-3 font-medium">Pax & Type</th>
                  <th className="px-4 py-3 font-medium">Budget</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {recentLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <Link to={`/leads/${lead.id}`} className="font-medium text-foreground hover:text-primary">
                        {lead.name}
                      </Link>
                      <p className="text-xs text-muted-foreground font-mono">
                        From {lead.departureCity} • {lead.travelStartDate}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
                        <MapPin className="w-3 h-3 text-primary" />
                        {lead.destination}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs">{formatPax(lead.adults, lead.children)}</span>
                        <TripTypeBadge tripType={lead.tripType} />
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-emerald-400">
                      {formatCurrency(lead.budget, settings.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <SourceBadge source={lead.source} />
                    </td>
                    <td className="px-4 py-3">
                      <LeadStatusBadge status={lead.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>}

        {widgets.salesPerformance && <Card className={`${widgets.recentLeads ? "lg:col-span-5" : "lg:col-span-12"} glass-panel border-border/60`}>
          <CardHeader className="pb-3 border-b border-border/50">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Consultant Performance</CardTitle>
                <CardDescription>Enquiries handled vs. converted holiday bookings</CardDescription>
              </div>
              <Award className="w-4 h-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            {salesPerformance.slice(0, 5).map(({ member, assignedCount, convertedCount, revenue, targetPct }) => (
              <div key={member.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border shrink-0 ${member.avatarColor}`}
                    >
                      {getInitials(member.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">{member.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {assignedCount} enquiries • {convertedCount} booked
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-emerald-400 shrink-0">
                    {formatCurrency(revenue, settings.currency)}
                  </span>
                </div>
                <Progress value={targetPct} className="h-1.5 bg-muted" />
              </div>
            ))}
          </CardContent>
        </Card>}
      </div>
      )}

      {/* Recent Activities */}
      {widgets.recentActivities && <Card className="bg-card border-border/60">
        <CardHeader className="pb-3 border-b border-border/50">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            Recent Travel Desk Activity
          </CardTitle>
          <CardDescription>Live audit log of enquiries, quotations, WhatsApp chats, and bookings</CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="divide-y divide-border/40">
            {recentActivities.map((act) => (
              <div key={act.id} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-foreground">{act.title}</span>
                    <span className="text-xs text-muted-foreground">for</span>
                    <Link
                      to={`/leads/${act.leadId}`}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      {act.leadName} ({act.destination})
                    </Link>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{act.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[11px] font-medium text-foreground/80">{act.actor}</p>
                  <p className="text-[11px] text-muted-foreground font-mono">
                    {formatDistanceToNow(new Date(act.timestamp), { addSuffix: true })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>}
    </div>
  );
}
