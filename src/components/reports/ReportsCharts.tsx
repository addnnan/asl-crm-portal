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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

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

const FUNNEL_COLORS = [
  "#3b82f6",
  "#06b6d4",
  "#6366f1",
  "#a855f7",
  "#f59e0b",
  "#f97316",
  "#10b981",
];

interface ReportsChartsProps {
  sourcePerformance: Array<{ source: string; leads: number; converted: number }>;
  monthlyTrends: Array<{ month: string; leads: number; converted: number }>;
  funnelData: Array<{ stage: string; count: number; fill: string }>;
  statusDistribution: Array<{ name: string; value: number }>;
  destinationPerformance: Array<{ destination: string; enquiries: number; booked: number }>;
}

export function ReportsCharts({
  sourcePerformance,
  monthlyTrends,
  funnelData,
  statusDistribution,
  destinationPerformance,
}: ReportsChartsProps) {
  return (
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
  );
}
