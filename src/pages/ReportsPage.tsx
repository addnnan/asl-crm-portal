import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Filter, Printer, TrendingUp } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import {
  LEAD_SOURCES,
  PIPELINE_STAGES,
  exportLeadsToCsv,
  formatCurrency,
} from "@/utils/crmHelpers";
import { exportManagementReportPdf, exportRowsToCsv } from "@/utils/pdfExport";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { ChartSkeleton, StatCardsSkeleton, TableSkeleton } from "@/components/common/Skeletons";
import { SourceBadge } from "@/components/common/StatusBadge";
import { useToast } from "@/hooks/use-toast";

const barConfig = {
  leads: { label: "Enquiries", color: "#3b82f6" },
  converted: { label: "Booked", color: "#10b981" },
  enquiries: { label: "Enquiries", color: "#3b82f6" },
  booked: { label: "Booked", color: "#10b981" },
} satisfies ChartConfig;

const monthlyConfig = {
  leads: { label: "New Enquiries", color: "#3b82f6" },
  converted: { label: "Bookings", color: "#10b981" },
} satisfies ChartConfig;

const FUNNEL_COLORS = ["#3b82f6", "#06b6d4", "#6366f1", "#a855f7", "#f59e0b", "#f97316", "#10b981"];

export default function ReportsPage() {
  const { leads, quotations, bookings, invoices, campaigns, teamMembers, settings, getMemberName } =
    useCrm();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(320);

  const [dateRange, setDateRange] = useState<"7" | "30" | "90" | "all">("30");
  const [sourceFilter, setSourceFilter] = useState<string>("all");

  const filteredLeads = useMemo(() => {
    const now = Date.now();
    const daysMs = dateRange === "all" ? Infinity : Number(dateRange) * 86400 * 1000;

    return leads.filter((lead) => {
      if (sourceFilter !== "all" && lead.source !== sourceFilter) return false;
      if (daysMs !== Infinity) {
        const age = now - new Date(lead.createdAt).getTime();
        if (age > daysMs) return false;
      }
      return true;
    });
  }, [leads, dateRange, sourceFilter]);

  const summary = useMemo(() => {
    const total = filteredLeads.length;
    const converted = filteredLeads.filter((l) => l.status === "converted");
    const revenue = converted.reduce((s, l) => s + l.budget, 0);
    const rate = total > 0 ? ((converted.length / total) * 100).toFixed(1) : "0.0";
    const avgScore =
      total > 0
        ? Math.round(filteredLeads.reduce((s, l) => s + l.leadScore, 0) / total)
        : 0;

    const activeBookings = bookings.filter((b) => b.bookingStatus !== "Cancelled");
    const bookedRevenue = activeBookings.reduce((s, b) => s + b.totalAmount, 0);
    const totalCollected = invoices.reduce((s, i) => s + i.paidAmount, 0);
    const totalOutstanding = invoices.reduce((s, i) => s + i.balanceDue, 0);
    const quotesWithMargin = quotations.filter((q) => q.costing);
    const estProfit =
      quotesWithMargin.reduce((s, q) => s + (q.costing?.estimatedProfit || 0), 0) +
      Math.round(bookedRevenue * 0.14);

    return {
      total,
      convertedCount: converted.length,
      revenue,
      rate,
      avgScore,
      bookedRevenue,
      totalCollected,
      totalOutstanding,
      estProfit,
      acceptedQuotes: quotations.filter((q) => q.status === "Accepted").length,
      totalQuotes: quotations.length,
    };
  }, [filteredLeads, bookings, invoices, quotations]);

  const destinationPerformance = useMemo(() => {
    const map = new Map<string, { destination: string; enquiries: number; booked: number }>();
    filteredLeads.forEach((l) => {
      const existing = map.get(l.destination) || {
        destination: l.destination,
        enquiries: 0,
        booked: 0,
      };
      existing.enquiries += 1;
      if (l.status === "converted") existing.booked += 1;
      map.set(l.destination, existing);
    });
    return Array.from(map.values())
      .sort((a, b) => b.enquiries - a.enquiries)
      .slice(0, 8);
  }, [filteredLeads]);

  const sourcePerformance = useMemo(() => {
    return LEAD_SOURCES.map((src) => {
      const items = filteredLeads.filter((l) => l.source === src);
      const conv = items.filter((l) => l.status === "converted").length;
      return {
        source: src === "Facebook Lead Ads" ? "Facebook" : src === "WhatsApp Business" ? "WhatsApp" : src,
        fullSource: src,
        leads: items.length,
        converted: conv,
      };
    });
  }, [filteredLeads]);

  const funnelData = useMemo(() => {
    const stages = PIPELINE_STAGES.filter((s) => s.key !== "lost");
    return stages.map((stage, idx) => ({
      stage: stage.label,
      count: filteredLeads.filter((l) => l.status === stage.key).length,
      fill: FUNNEL_COLORS[idx % FUNNEL_COLORS.length],
    }));
  }, [filteredLeads]);

  const statusDistribution = useMemo(() => {
    return PIPELINE_STAGES.map((s) => ({
      name: s.label,
      value: filteredLeads.filter((l) => l.status === s.key).length,
    })).filter((item) => item.value > 0);
  }, [filteredLeads]);

  const monthlyTrends = useMemo(() => {
    return [
      { month: "Jul", leads: 28, converted: 7 },
      { month: "Aug", leads: 35, converted: 9 },
      { month: "Sep", leads: 42, converted: 12 },
      { month: "Oct", leads: 46, converted: 14 },
      { month: "Nov", leads: 52, converted: 16 },
      { month: "Dec", leads: filteredLeads.length, converted: summary.convertedCount },
    ];
  }, [filteredLeads.length, summary.convertedCount]);

  const employeeReport = useMemo(() => {
    return teamMembers
      .filter((m) => m.role !== "Admin")
      .map((m) => {
        const assigned = filteredLeads.filter((l) => l.assignedToId === m.id);
        const contacted = assigned.filter((l) => l.lastContactedAt !== null);
        const converted = assigned.filter((l) => l.status === "converted");
        const revenue = converted.reduce((s, l) => s + l.budget, 0);
        const rate = assigned.length > 0 ? ((converted.length / assigned.length) * 100).toFixed(1) : "0.0";
        return {
          member: m,
          assigned: assigned.length,
          contacted: contacted.length,
          converted: converted.length,
          rate,
          revenue,
        };
      })
      .sort((a, b) => b.converted - a.converted || b.assigned - a.assigned);
  }, [teamMembers, filteredLeads]);

  const handleExport = () => {
    exportLeadsToCsv(filteredLeads, getMemberName, `asl-travel-enquiries-${dateRange}d.csv`);
    toast({
      title: "Enquiries CSV (Excel) exported",
      description: `Exported ${filteredLeads.length} enquiry records for the selected filters.`,
    });
  };

  const handleExportFinancialCsv = () => {
    exportRowsToCsv(
      ["Invoice #", "Booking #", "Customer", "Issue Date", "Due Date", "Total", "Paid", "Balance Due", "Status"],
      invoices.map((i) => [
        i.invoiceNumber,
        i.bookingNumber,
        i.customerName,
        i.issueDate,
        i.dueDate,
        i.totalAmount,
        i.paidAmount,
        i.balanceDue,
        i.status,
      ]),
      "asl-financial-billing-report.csv",
    );
    toast({
      title: "Billing & Outstanding CSV exported",
      description: `Exported ${invoices.length} invoice records for Excel.`,
    });
  };

  const handleExportPdf = () => {
    exportManagementReportPdf({
      company: settings.company,
      currency: settings.currency,
      periodLabel: dateRange === "all" ? "All Time" : `Last ${dateRange} Days`,
      kpis: [
        { label: "Total Enquiries", value: String(summary.total) },
        { label: "Conversion Rate", value: `${summary.rate}% (${summary.convertedCount} Booked)` },
        { label: "Confirmed Revenue", value: formatCurrency(summary.bookedRevenue, settings.currency) },
        { label: "Collected Payments", value: formatCurrency(summary.totalCollected, settings.currency) },
        { label: "Outstanding Balance", value: formatCurrency(summary.totalOutstanding, settings.currency) },
        { label: "Est. Gross Margin", value: formatCurrency(summary.estProfit, settings.currency) },
      ],
      consultantRows: employeeReport.map((r) => ({
        name: r.member.name,
        assigned: r.assigned,
        converted: r.converted,
        rate: r.rate,
        value: r.revenue,
      })),
      invoiceRows: invoices.map((i) => ({
        invoiceNumber: i.invoiceNumber,
        customerName: i.customerName,
        total: i.totalAmount,
        paid: i.paidAmount,
        balance: i.balanceDue,
        status: i.status,
      })),
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Reports & Analytics</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Analyze destination demand, conversion funnel velocity, consultant productivity, and campaign ROI.
        </p>
      </div>

      {/* Separate Filters & Export Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-card border border-border/60 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-primary" />
              Filters
            </h2>
            {(dateRange !== "30" || sourceFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setDateRange("30");
                  setSourceFilter("all");
                }}
                className="text-[11px] text-primary hover:underline font-medium"
              >
                Reset
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-[11px] text-muted-foreground block">Date Range</span>
              <Select value={dateRange} onValueChange={(v) => setDateRange(v as typeof dateRange)}>
                <SelectTrigger className="w-full bg-background/60 border-border/60 h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 Days</SelectItem>
                  <SelectItem value="30">Last 30 Days</SelectItem>
                  <SelectItem value="90">Last 90 Days</SelectItem>
                  <SelectItem value="all">All Time</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-muted-foreground block">Lead Source</span>
              <Select value={sourceFilter} onValueChange={setSourceFilter}>
                <SelectTrigger className="w-full bg-background/60 border-border/60 h-9 text-xs">
                  <SelectValue placeholder="All Sources" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  {LEAD_SOURCES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-card border border-border/60 rounded-xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5 text-primary" />
              Export &amp; Download
            </h2>
            <span className="text-[11px] text-muted-foreground font-mono">
              {filteredLeads.length} enquiries • {invoices.length} invoices
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="outline" onClick={handleExport} className="bg-background/60 border-border/60 h-9 text-xs">
              <Download className="w-4 h-4 mr-1.5" />
              Enquiries Excel/CSV
            </Button>
            <Button
              variant="outline"
              onClick={handleExportFinancialCsv}
              className="bg-background/60 border-border/60 h-9 text-xs"
            >
              <Download className="w-4 h-4 mr-1.5" />
              Billing CSV
            </Button>
            <Button onClick={handleExportPdf} className="h-9 text-xs">
              <Printer className="w-4 h-4 mr-1.5" />
              Print / PDF Report
            </Button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <>
          <StatCardsSkeleton count={4} />
          <ChartSkeleton />
          <div className="bg-card border border-border/60 rounded-xl">
            <TableSkeleton rows={5} />
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <Card className="glass-panel border-l-4 border-l-blue-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Enquiries in Period</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono">{summary.total}</div>
              </CardContent>
            </Card>

            <Card className="glass-panel border-l-4 border-l-emerald-500">
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">Booked Trips</CardTitle>
                <TrendingUp className="w-4 h-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono text-emerald-400">
                  {summary.convertedCount}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{summary.rate}% conversion rate</p>
              </CardContent>
            </Card>

            <Card className="glass-panel border-l-4 border-l-purple-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Converted Budget</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono">
                  {formatCurrency(summary.revenue, settings.currency)}
                </div>
              </CardContent>
            </Card>

            <Card className="glass-panel border-l-4 border-l-amber-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Avg Enquiry Score</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono">{summary.avgScore}/100</div>
              </CardContent>
            </Card>
          </div>

          {/* Financial, Outstanding & Profitability Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <Card className="glass-panel border-border/60">
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">Confirmed Booking Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono">
                  {formatCurrency(summary.bookedRevenue, settings.currency)}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {summary.acceptedQuotes}/{summary.totalQuotes} quotes accepted
                </p>
              </CardContent>
            </Card>
            <Card className="glass-panel border-border/60">
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">Payments Collected</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(summary.totalCollected, settings.currency)}
                </div>
              </CardContent>
            </Card>
            <Card className="glass-panel border-border/60">
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">Outstanding Receivables</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                  {formatCurrency(summary.totalOutstanding, settings.currency)}
                </div>
              </CardContent>
            </Card>
            <Card className="glass-panel border-border/60">
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">Estimated Agency Margin</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono text-primary">
                  {formatCurrency(summary.estProfit, settings.currency)}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-6 glass-panel border-border/60">
              <CardHeader>
                <CardTitle className="text-base">Source-wise Performance</CardTitle>
                <CardDescription>Total enquiries vs. booked trips per channel</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={barConfig} className="h-[260px] w-full">
                  <BarChart data={sourcePerformance} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="source" tickLine={false} axisLine={false} fontSize={11} />
                    <YAxis tickLine={false} axisLine={false} allowDecimals={false} fontSize={11} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="leads" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="converted" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="lg:col-span-6 glass-panel border-border/60">
              <CardHeader>
                <CardTitle className="text-base">Monthly Enquiry & Booking Trends</CardTitle>
                <CardDescription>6-month historical trajectory vs current period</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={monthlyConfig} className="h-[260px] w-full">
                  <LineChart data={monthlyTrends} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={11} />
                    <YAxis tickLine={false} axisLine={false} allowDecimals={false} fontSize={11} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line type="monotone" dataKey="leads" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="converted" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7 glass-panel border-border/60">
              <CardHeader>
                <CardTitle className="text-base">Enquiry Conversion Funnel</CardTitle>
                <CardDescription>Active distribution from New Enquiry through Booked</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={barConfig} className="h-[250px] w-full">
                  <BarChart data={funnelData} layout="vertical" margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" tickLine={false} axisLine={false} allowDecimals={false} fontSize={11} />
                    <YAxis type="category" dataKey="stage" tickLine={false} axisLine={false} fontSize={11} width={92} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                      {funnelData.map((entry) => (
                        <Cell key={entry.stage} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="lg:col-span-5 glass-panel border-border/60">
              <CardHeader>
                <CardTitle className="text-base">Enquiry Status Distribution</CardTitle>
                <CardDescription>Share of enquiries in each travel lifecycle stage</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col sm:flex-row items-center gap-4">
                <ChartContainer config={barConfig} className="h-[220px] w-48 shrink-0">
                  <PieChart>
                    <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                    <Pie data={statusDistribution} dataKey="value" nameKey="name" innerRadius={45} outerRadius={78}>
                      {statusDistribution.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={FUNNEL_COLORS[idx % FUNNEL_COLORS.length]}
                          stroke="transparent"
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>
                <div className="flex-1 w-full space-y-1.5 text-xs">
                  {statusDistribution.map((item, idx) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: FUNNEL_COLORS[idx % FUNNEL_COLORS.length] }}
                        />
                        {item.name}
                      </span>
                      <span className="font-mono text-foreground font-medium">{item.value}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-12 glass-panel border-border/60">
              <CardHeader>
                <CardTitle className="text-base">Destination-wise Enquiries & Bookings</CardTitle>
                <CardDescription>Enquiry demand and confirmed bookings by holiday destination</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={barConfig} className="h-[240px] w-full">
                  <BarChart data={destinationPerformance} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="destination" tickLine={false} axisLine={false} fontSize={11} />
                    <YAxis tickLine={false} axisLine={false} allowDecimals={false} fontSize={11} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="enquiries" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="booked" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-card border-border/60 overflow-hidden">
              <CardHeader className="border-b border-border/50 bg-muted/20">
                <CardTitle className="text-base">Consultant Performance Report</CardTitle>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-muted/40 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                    <tr>
                      <th className="px-4 py-3 font-medium">Consultant</th>
                      <th className="px-4 py-3 font-medium">Assigned</th>
                      <th className="px-4 py-3 font-medium">Contacted</th>
                      <th className="px-4 py-3 font-medium">Booked</th>
                      <th className="px-4 py-3 font-medium">Rate</th>
                      <th className="px-4 py-3 text-right font-medium">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {employeeReport.map((row) => (
                      <tr key={row.member.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3 font-medium">{row.member.name}</td>
                        <td className="px-4 py-3 font-mono text-xs">{row.assigned}</td>
                        <td className="px-4 py-3 font-mono text-xs">{row.contacted}</td>
                        <td className="px-4 py-3 font-mono text-xs text-emerald-400 font-semibold">
                          {row.converted}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs">{row.rate}%</td>
                        <td className="px-4 py-3 font-mono text-xs text-right">
                          {formatCurrency(row.revenue, settings.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="bg-card border-border/60 overflow-hidden">
              <CardHeader className="border-b border-border/50 bg-muted/20">
                <CardTitle className="text-base">Campaign Performance Report</CardTitle>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-muted/40 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                    <tr>
                      <th className="px-4 py-3 font-medium">Campaign</th>
                      <th className="px-4 py-3 font-medium">Source</th>
                      <th className="px-4 py-3 font-medium">Enquiries</th>
                      <th className="px-4 py-3 font-medium">Booked</th>
                      <th className="px-4 py-3 text-right font-medium">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {campaigns.map((cmp) => {
                      const rate =
                        cmp.leadsGenerated > 0
                          ? ((cmp.conversions / cmp.leadsGenerated) * 100).toFixed(1)
                          : "0.0";
                      return (
                        <tr key={cmp.id} className="hover:bg-muted/20">
                          <td className="px-4 py-3 font-medium max-w-[200px] truncate" title={cmp.name}>
                            {cmp.name}
                          </td>
                          <td className="px-4 py-3">
                            <SourceBadge source={cmp.source} />
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">{cmp.leadsGenerated}</td>
                          <td className="px-4 py-3 font-mono text-xs text-emerald-400 font-semibold">
                            {cmp.conversions}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-right">{rate}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
