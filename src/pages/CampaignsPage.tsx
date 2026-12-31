import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  CheckCircle2,
  Facebook,
  Globe,
  Megaphone,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useAuth } from "@/context/AuthContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import { CampaignStatus, LeadSource } from "@/types/crm";
import { LEAD_SOURCES, formatCurrency } from "@/utils/crmHelpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CampaignStatusBadge, SourceBadge } from "@/components/common/StatusBadge";
import { DataPagination } from "@/components/common/DataPagination";
import { StatCardsSkeleton, TableSkeleton } from "@/components/common/Skeletons";
import { useToast } from "@/hooks/use-toast";

export default function CampaignsPage() {
  const {
    campaigns,
    settings,
    addCampaign,
    updateCampaign,
    updateSettings,
  } = useCrm();
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(320);

  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSource, setNewSource] = useState<LeadSource>("Facebook Lead Ads");
  const [newBudget, setNewBudget] = useState("3000");
  const [newObjective, setNewObjective] = useState("Lead Generation");

  const canManage = hasPermission("manage_campaigns");

  const totals = useMemo(() => {
    const totalLeads = campaigns.reduce((s, c) => s + c.leadsGenerated, 0);
    const totalConv = campaigns.reduce((s, c) => s + c.conversions, 0);
    const totalSpend = campaigns.reduce((s, c) => s + c.spent, 0);
    const rate = totalLeads > 0 ? ((totalConv / totalLeads) * 100).toFixed(1) : "0.0";
    return { totalLeads, totalConv, totalSpend, rate };
  }, [campaigns]);

  const filteredCampaigns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (sourceFilter !== "all" && c.source !== sourceFilter) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.objective.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [campaigns, search, sourceFilter]);

  const paginated = filteredCampaigns.slice((page - 1) * pageSize, page * pageSize);

  const toggleIntegration = async (channel: "facebook" | "whatsapp", connected: boolean) => {
    try {
      await updateSettings({
        integrations: {
          ...settings.integrations,
          [channel]: {
            ...settings.integrations[channel],
            connected,
            webhookStatus: connected ? "Simulated Active" : "Placeholder",
          },
        },
      });
      toast({
        title: `${channel === "facebook" ? "Facebook Lead Ads" : "WhatsApp Business"} ${
          connected ? "enabled (placeholder)" : "paused"
        }`,
        description: "Placeholder integration status saved.",
      });
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Could not update connector.",
        variant: "destructive",
      });
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await addCampaign({
        name: newName.trim(),
        source: newSource,
        destinationFocus: "Kashmir & Domestic",
        status: "Active",
        budget: Number(newBudget) || 75000,
        spent: 0,
        clicks: 0,
        leadsGenerated: 0,
        conversions: 0,
        startDate: new Date().toISOString().slice(0, 10),
        endDate: null,
        objective: newObjective.trim() || "Holiday Bookings",
      });
      toast({ title: "Campaign created", description: newName.trim() });
      setNewName("");
      setCreateOpen(false);
    } catch (error) {
      toast({
        title: "Campaign creation failed",
        description: error instanceof Error ? error.message : "Could not create campaign.",
        variant: "destructive",
      });
    }
  };

  const toggleCampaignStatus = async (id: string, current: CampaignStatus) => {
    const next: CampaignStatus = current === "Active" ? "Paused" : "Active";
    try {
      await updateCampaign(id, { status: next });
      toast({ title: `Campaign ${next.toLowerCase()}` });
    } catch (error) {
      toast({
        title: "Status update failed",
        description: error instanceof Error ? error.message : "Could not update campaign.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-8 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            Campaigns & Lead Sources
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Monitor Facebook Lead Ads, WhatsApp Business, and manual acquisition performance.
          </p>
        </div>

        <Button
          disabled={!canManage}
          onClick={() => setCreateOpen(true)}
          className="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Campaign
        </Button>
      </div>

      {/* Integration Placeholder Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Facebook Lead Ads Placeholder */}
        <Card className="glass-panel border-border/60">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center">
                  <Facebook className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold">Facebook Lead Ads API</CardTitle>
                  <CardDescription className="text-xs">UI Integration Placeholder</CardDescription>
                </div>
              </div>
              <Switch
                checked={settings.integrations.facebook.connected}
                onCheckedChange={(v) => toggleIntegration("facebook", v)}
                aria-label="Toggle Facebook integration placeholder"
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge
                variant="outline"
                className={
                  settings.integrations.facebook.connected
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : "bg-zinc-500/10 text-zinc-400 border-zinc-500/20"
                }
              >
                {settings.integrations.facebook.connected ? "Simulated Connected" : "Disconnected"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Page</span>
              <span className="font-medium text-foreground">
                {settings.integrations.facebook.pageName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Last Sync</span>
              <span className="font-mono text-muted-foreground">
                {settings.integrations.facebook.lastSyncedAt
                  ? formatDistanceToNow(new Date(settings.integrations.facebook.lastSyncedAt), {
                      addSuffix: true,
                    })
                  : "Never"}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full h-8 text-xs bg-background/60 border-border/60"
              disabled
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Not Configured
            </Button>
          </CardContent>
        </Card>

        {/* WhatsApp Business Placeholder */}
        <Card className="glass-panel border-border/60">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold">WhatsApp Business API</CardTitle>
                  <CardDescription className="text-xs">UI Integration Placeholder</CardDescription>
                </div>
              </div>
              <Switch
                checked={settings.integrations.whatsapp.connected}
                onCheckedChange={(v) => toggleIntegration("whatsapp", v)}
                aria-label="Toggle WhatsApp integration placeholder"
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge
                variant="outline"
                className={
                  settings.integrations.whatsapp.connected
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : "bg-zinc-500/10 text-zinc-400 border-zinc-500/20"
                }
              >
                {settings.integrations.whatsapp.connected ? "Simulated Connected" : "Disconnected"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Sender Profile</span>
              <span className="font-medium text-foreground">
                {settings.integrations.whatsapp.businessName}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Last Webhook</span>
              <span className="font-mono text-muted-foreground">
                {settings.integrations.whatsapp.lastSyncedAt
                  ? formatDistanceToNow(new Date(settings.integrations.whatsapp.lastSyncedAt), {
                      addSuffix: true,
                    })
                  : "Never"}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full h-8 text-xs bg-background/60 border-border/60"
              disabled
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Not Configured
            </Button>
          </CardContent>
        </Card>

        {/* Manual & Web Form Sources */}
        <Card className="glass-panel border-border/60">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-400 flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-sm font-semibold">Manual & Direct Forms</CardTitle>
                <CardDescription className="text-xs">Built-in Lead Sources</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Website Forms</span>
              <span className="text-emerald-400 flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> Active
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Manual Rep Entry</span>
              <span className="text-emerald-400 flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> Active
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Future Connectors</span>
              <span className="text-muted-foreground">LinkedIn, Google Ads</span>
            </div>
            <div className="pt-1 text-[11px] text-muted-foreground bg-background/40 rounded-lg p-2 border border-border/40">
              All APIs run in frontend simulation mode with no external credentials required.
            </div>
          </CardContent>
        </Card>
      </div>

      {/* KPI Summary */}
      {isLoading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="glass-panel border-l-4 border-l-blue-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Campaigns</CardTitle>
              <Megaphone className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">{campaigns.length}</div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-cyan-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Leads Generated</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">{totals.totalLeads}</div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-emerald-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Avg Conversion Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-emerald-400">{totals.rate}%</div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-purple-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Ad Spend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">
                {formatCurrency(totals.totalSpend, settings.currency)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Campaigns Table */}
      <div className="bg-card border border-border/60 rounded-xl shadow-xl overflow-hidden">
        <div className="p-4 border-b border-border/50 bg-muted/20 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search campaigns..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 bg-background/60 border-border/60 h-9"
            />
          </div>

          <Select
            value={sourceFilter}
            onValueChange={(v) => {
              setSourceFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[185px] bg-background/60 border-border/60 h-9 text-xs">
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

        <div className="overflow-x-auto">
          {isLoading ? (
            <TableSkeleton rows={6} />
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Campaign Name</th>
                  <th className="px-5 py-3.5 font-medium">Source</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 font-medium">Leads</th>
                  <th className="px-5 py-3.5 font-medium">Conversions</th>
                  <th className="px-5 py-3.5 font-medium">Conv. Rate</th>
                  <th className="px-5 py-3.5 font-medium">Spend / Budget</th>
                  <th className="px-5 py-3.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {paginated.map((cmp) => {
                  const convRate =
                    cmp.leadsGenerated > 0
                      ? ((cmp.conversions / cmp.leadsGenerated) * 100).toFixed(1)
                      : "0.0";
                  return (
                    <tr key={cmp.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-foreground">{cmp.name}</p>
                        <p className="text-xs text-muted-foreground">{cmp.objective}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <SourceBadge source={cmp.source} />
                      </td>
                      <td className="px-5 py-3.5">
                        <CampaignStatusBadge status={cmp.status} />
                      </td>
                      <td className="px-5 py-3.5 font-mono text-sm font-semibold">
                        {cmp.leadsGenerated}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-sm text-emerald-400 font-semibold">
                        {cmp.conversions}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs">{convRate}%</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground">
                        {formatCurrency(cmp.spent, settings.currency)} /{" "}
                        {formatCurrency(cmp.budget, settings.currency)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {cmp.status !== "Completed" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={!canManage}
                            onClick={() => toggleCampaignStatus(cmp.id, cmp.status)}
                            className="h-8 text-xs"
                          >
                            {cmp.status === "Active" ? (
                              <>
                                <PauseCircle className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
                                Pause
                              </>
                            ) : (
                              <>
                                <PlayCircle className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
                                Resume
                              </>
                            )}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {!isLoading && filteredCampaigns.length > 0 && (
          <DataPagination
            currentPage={page}
            totalItems={filteredCampaigns.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setPage(1);
            }}
            itemLabel="campaigns"
          />
        )}
      </div>

      {/* Add Campaign Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Create Marketing Campaign</DialogTitle>
            <DialogDescription>
              Add a campaign container to track lead attribution and conversion rate.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateCampaign} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label htmlFor="cmp-name">Campaign Name *</Label>
              <Input
                id="cmp-name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Q1 Enterprise LinkedIn + FB Retarget"
                className="bg-background/60"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Lead Source</Label>
              <Select value={newSource} onValueChange={(v) => setNewSource(v as LeadSource)}>
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEAD_SOURCES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cmp-budget">Budget ($)</Label>
                <Input
                  id="cmp-budget"
                  type="number"
                  value={newBudget}
                  onChange={(e) => setNewBudget(e.target.value)}
                  className="bg-background/60 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cmp-obj">Objective</Label>
                <Input
                  id="cmp-obj"
                  value={newObjective}
                  onChange={(e) => setNewObjective(e.target.value)}
                  className="bg-background/60"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Campaign</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
