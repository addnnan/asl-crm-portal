import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Lead } from "@/types/crm";
import { PIPELINE_STAGES } from "@/utils/crmHelpers";

const trendConfig = {
  facebook: { label: "Facebook Ads", color: "#3b82f6" },
  whatsapp: { label: "WhatsApp", color: "#10b981" },
  other: { label: "Web / Manual", color: "#a855f7" },
} satisfies ChartConfig;

const sourceConfig = {
  count: { label: "Enquiries", color: "#3b82f6" },
} satisfies ChartConfig;

const statusConfig = {
  count: { label: "Enquiries", color: "#3b82f6" },
} satisfies ChartConfig;

const SOURCE_COLORS: Record<string, string> = {
  "Facebook Lead Ads": "#3b82f6",
  "WhatsApp Business": "#10b981",
  "Website Form": "#a855f7",
  "Manual Entry": "#f59e0b",
};

export function DashboardCharts({ leads }: { leads: Lead[] }) {
  const trendData = useMemo(() => {
    const days: Array<{
      dateKey: string;
      label: string;
      facebook: number;
      whatsapp: number;
      other: number;
    }> = [];

    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400 * 1000);
      const dateKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      days.push({ dateKey, label, facebook: 0, whatsapp: 0, other: 0 });
    }

    const map = new Map(days.map((d) => [d.dateKey, d]));
    leads.forEach((lead) => {
      const key = lead.createdAt.slice(0, 10);
      const bucket = map.get(key);
      if (!bucket) return;
      if (lead.source === "Facebook Lead Ads") bucket.facebook += 1;
      else if (lead.source === "WhatsApp Business") bucket.whatsapp += 1;
      else bucket.other += 1;
    });

    return days;
  }, [leads]);

  const sourceData = useMemo(() => {
    const counts = new Map<string, number>();
    leads.forEach((l) => counts.set(l.source, (counts.get(l.source) || 0) + 1));
    return Array.from(counts.entries()).map(([name, count]) => ({
      name: name === "Facebook Lead Ads" ? "Facebook" : name === "WhatsApp Business" ? "WhatsApp" : name,
      fullName: name,
      count,
      fill: SOURCE_COLORS[name] || "#3b82f6",
    }));
  }, [leads]);

  const destinationData = useMemo(() => {
    const counts = new Map<string, number>();
    leads.forEach((l) => counts.set(l.destination, (counts.get(l.destination) || 0) + 1));
    return Array.from(counts.entries())
      .map(([destination, count]) => ({ destination, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [leads]);

  const statusData = useMemo(() => {
    return PIPELINE_STAGES.map((stage) => ({
      stage: stage.label,
      count: leads.filter((l) => l.status === stage.key).length,
    }));
  }, [leads]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Acquisition Trends */}
      <Card className="lg:col-span-7 glass-panel border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Enquiry Acquisition Trends (14 Days)</CardTitle>
          <CardDescription>Daily travel enquiries captured by marketing channel</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={trendConfig} className="h-[250px] w-full">
            <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} fontSize={11} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} fontSize={11} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                type="monotone"
                dataKey="facebook"
                stackId="1"
                stroke="#3b82f6"
                fill="#3b82f6"
                fillOpacity={0.25}
              />
              <Area
                type="monotone"
                dataKey="whatsapp"
                stackId="1"
                stroke="#10b981"
                fill="#10b981"
                fillOpacity={0.25}
              />
              <Area
                type="monotone"
                dataKey="other"
                stackId="1"
                stroke="#a855f7"
                fill="#a855f7"
                fillOpacity={0.2}
              />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Enquiries by Source */}
      <Card className="lg:col-span-5 glass-panel border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Enquiries by Source</CardTitle>
          <CardDescription>Channel distribution across Meta, WhatsApp & Direct</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row items-center gap-4">
          <ChartContainer config={sourceConfig} className="h-[220px] w-full sm:w-52 shrink-0">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Pie
                data={sourceData}
                dataKey="count"
                nameKey="name"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={3}
              >
                {sourceData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} stroke="transparent" />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="flex-1 w-full space-y-2.5">
            {sourceData.map((item) => {
              const pct = leads.length ? Math.round((item.count / leads.length) * 100) : 0;
              return (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.fill }}
                    />
                    <span className="text-foreground truncate">{item.fullName}</span>
                  </div>
                  <div className="font-mono text-muted-foreground shrink-0 ml-2">
                    <span className="text-foreground font-semibold">{item.count}</span> ({pct}%)
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Top Destinations */}
      <Card className="lg:col-span-6 glass-panel border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Top Requested Destinations</CardTitle>
          <CardDescription>Demand across Kashmir, Gulmarg, Pahalgam, Ladakh, Goa & Dubai</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={statusConfig} className="h-[220px] w-full">
            <BarChart data={destinationData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="destination" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} fontSize={11} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Pipeline Stages */}
      <Card className="lg:col-span-6 glass-panel border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Enquiries by Pipeline Stage</CardTitle>
          <CardDescription>Current volume from New Enquiry through Booked</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={statusConfig} className="h-[220px] w-full">
            <BarChart data={statusData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="stage" tickLine={false} axisLine={false} fontSize={10} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} fontSize={11} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}
