import React, { useEffect, useRef, useState } from "react";
import {
  Bell,
  Building2,
  ChevronLeft,
  ChevronRight,
  Facebook,
  FileText,
  Globe,
  Layers,
  MapPin,
  MessageCircle,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  Shield,
  User as UserIcon,
} from "lucide-react";
import { CustomizationPanel } from "@/components/settings/CustomizationPanel";
import { useAuth } from "@/context/AuthContext";
import { useCrm } from "@/context/CrmContext";
import { useTheme } from "@/context/ThemeContext";
import { CrmSettings, DestinationConfig, OfficeLocation } from "@/types/crm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RoleBadge } from "@/components/common/StatusBadge";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";

const ROLE_MATRIX = [
  { capability: "View Dashboard & Assigned Records", admin: true, manager: true, exec: true, ops: true },
  { capability: "Create / Edit Enquiries & Log Notes", admin: true, manager: true, exec: true, ops: false },
  { capability: "Create Itineraries & Quotations", admin: true, manager: true, exec: true, ops: false },
  { capability: "Assign / Reassign Leads Across Team", admin: true, manager: true, exec: false, ops: false },
  { capability: "Manage Hotels, Suppliers, Booking Ops & Vouchers", admin: true, manager: true, exec: false, ops: true },
  { capability: "Complete Trips & Update Guest History", admin: true, manager: true, exec: false, ops: true },
  { capability: "Invoices, Payments & Reports Export", admin: true, manager: true, exec: true, ops: false },
  { capability: "Team Members & Organization Settings", admin: true, manager: false, exec: false, ops: false },
];

export default function SettingsPage() {
  const { user, hasPermission } = useAuth();
  const { settings, updateSettings, updateMyProfile, resetDemoData } = useCrm();
  const { toast } = useToast();

  const isAdmin = hasPermission("manage_settings_system");

  // Profile state
  const [profileName, setProfileName] = useState(user?.name || "");
  const [profileEmail, setProfileEmail] = useState(user?.email || "");
  const [profilePhone, setProfilePhone] = useState(user?.phone || "");
  const [profileDept, setProfileDept] = useState(user?.department || "");

  // General state
  const [workspaceName, setWorkspaceName] = useState(settings.workspaceName);
  const [currency, setCurrency] = useState<CrmSettings["currency"]>(settings.currency);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [defaultPageSize, setDefaultPageSize] = useState(String(settings.defaultPageSize));
  const [autoAssign, setAutoAssign] = useState(settings.autoAssignNewLeads);

  // Integration placeholders
  const [fbPageName, setFbPageName] = useState(settings.integrations.facebook.pageName);
  const [fbAdAccount, setFbAdAccount] = useState(settings.integrations.facebook.adAccountId);
  const [waBusinessName, setWaBusinessName] = useState(settings.integrations.whatsapp.businessName);
  const [waPhoneId, setWaPhoneId] = useState(settings.integrations.whatsapp.phoneNumberId);

  // Company, Taxes & Document Templates state
  const [companyName, setCompanyName] = useState(settings.company?.companyName || "ASL Tours & Travels Pvt. Ltd.");
  const [companyTagline, setCompanyTagline] = useState(settings.company?.tagline || "");
  const [companyGstin, setCompanyGstin] = useState(settings.company?.gstin || "");
  const [companyPan, setCompanyPan] = useState(settings.company?.pan || "");
  const [companyEmail, setCompanyEmail] = useState(settings.company?.email || "");
  const [companyPhone, setCompanyPhone] = useState(settings.company?.phone || "");
  const [companyAddress, setCompanyAddress] = useState(settings.company?.address || "");
  const [bankName, setBankName] = useState(settings.company?.bankName || "");
  const [bankAccount, setBankAccount] = useState(settings.company?.bankAccount || "");
  const [bankIfsc, setBankIfsc] = useState(settings.company?.bankIfsc || "");

  const [gstPct, setGstPct] = useState(String(settings.taxConfig?.defaultGstPercent ?? 5));
  const [tcsPct, setTcsPct] = useState(String(settings.taxConfig?.tcsPercent ?? 5));
  const [qtPrefix, setQtPrefix] = useState(settings.taxConfig?.quotationPrefix || "QT");
  const [invPrefix, setInvPrefix] = useState(settings.taxConfig?.invoicePrefix || "INV");
  const [vchPrefix, setVchPrefix] = useState(settings.taxConfig?.voucherPrefix || "VCH");

  const [qtTerms, setQtTerms] = useState(settings.documentTemplates?.quotationTerms || "");
  const [vchTerms, setVchTerms] = useState(settings.documentTemplates?.voucherTerms || "");
  const [invTerms, setInvTerms] = useState(settings.documentTemplates?.invoiceTerms || "");

  // New Office & Destination quick-add
  const [newOfficeName, setNewOfficeName] = useState("");
  const [newOfficeCity, setNewOfficeCity] = useState("");
  const [newDestName, setNewDestName] = useState("");
  const [newDestRegion, setNewDestRegion] = useState<"Domestic" | "International">("Domestic");

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useEffect(() => {
    setProfileName(user?.name || "");
    setProfileEmail(user?.email || "");
    setProfilePhone(user?.phone || "");
    setProfileDept(user?.department || "");
  }, [user]);

  useEffect(() => {
    setWorkspaceName(settings.workspaceName);
    setCurrency(settings.currency);
    setTimezone(settings.timezone);
    setDefaultPageSize(String(settings.defaultPageSize));
    setAutoAssign(settings.autoAssignNewLeads);
    setFbPageName(settings.integrations.facebook.pageName);
    setFbAdAccount(settings.integrations.facebook.adAccountId);
    setWaBusinessName(settings.integrations.whatsapp.businessName);
    setWaPhoneId(settings.integrations.whatsapp.phoneNumberId);
    setCompanyName(settings.company?.companyName || "ASL Tours & Travels Pvt. Ltd.");
    setCompanyTagline(settings.company?.tagline || "");
    setCompanyGstin(settings.company?.gstin || "");
    setCompanyPan(settings.company?.pan || "");
    setCompanyEmail(settings.company?.email || "");
    setCompanyPhone(settings.company?.phone || "");
    setCompanyAddress(settings.company?.address || "");
    setBankName(settings.company?.bankName || "");
    setBankAccount(settings.company?.bankAccount || "");
    setBankIfsc(settings.company?.bankIfsc || "");
    setGstPct(String(settings.taxConfig?.defaultGstPercent ?? 5));
    setTcsPct(String(settings.taxConfig?.tcsPercent ?? 5));
    setQtPrefix(settings.taxConfig?.quotationPrefix || "QT");
    setInvPrefix(settings.taxConfig?.invoicePrefix || "INV");
    setVchPrefix(settings.taxConfig?.voucherPrefix || "VCH");
    setQtTerms(settings.documentTemplates?.quotationTerms || "");
    setVchTerms(settings.documentTemplates?.voucherTerms || "");
    setInvTerms(settings.documentTemplates?.invoiceTerms || "");
  }, [settings]);

  // Horizontal tabs scroll controls
  const tabsScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = () => {
    const el = tabsScrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    const el = tabsScrollRef.current;
    if (!el) return;
    updateScrollButtons();
    const ro = new ResizeObserver(updateScrollButtons);
    ro.observe(el);
    window.addEventListener("resize", updateScrollButtons);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateScrollButtons);
    };
  }, []);

  const scrollTabs = (direction: "left" | "right") => {
    const el = tabsScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction === "left" ? -240 : 240, behavior: "smooth" });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await updateMyProfile({
        name: profileName.trim() || user.name,
        phone: profilePhone.trim(),
        department: profileDept.trim(),
      });
      toast({ title: "Profile settings saved" });
    } catch (error) {
      toast({
        title: "Profile save failed",
        description: error instanceof Error ? error.message : "Could not save profile.",
        variant: "destructive",
      });
    }
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateSettings({
        workspaceName: workspaceName.trim() || "ASL Tours & Travels",
        currency,
        timezone,
        defaultPageSize: Number(defaultPageSize) || 10,
        autoAssignNewLeads: autoAssign,
      });
      toast({ title: "General CRM settings saved" });
    } catch (error) {
      toast({
        title: "Settings update failed",
        description: error instanceof Error ? error.message : "Could not save settings.",
        variant: "destructive",
      });
    }
  };

  const handleSaveIntegrations = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateSettings({
        integrations: {
          facebook: {
            ...settings.integrations.facebook,
            pageName: fbPageName,
            adAccountId: fbAdAccount,
          },
          whatsapp: {
            ...settings.integrations.whatsapp,
            businessName: waBusinessName,
            phoneNumberId: waPhoneId,
          },
        },
      });
      toast({
        title: "Integration placeholders updated",
        description: "Saved Facebook & WhatsApp connector metadata.",
      });
    } catch (error) {
      toast({
        title: "Settings update failed",
        description: error instanceof Error ? error.message : "Could not save settings.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1250px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Settings</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Configure your profile, CRM defaults, pipeline stages, notifications, and integrations.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setResetConfirmOpen(true)}
          className="border-border/60 text-foreground hover:bg-muted/40"
        >
          <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
          Sync Server Data
        </Button>
      </div>

      <Tabs defaultValue="profile" className="w-full">
        <div className="relative flex items-center gap-1.5 mb-6">
          {canScrollLeft && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => scrollTabs("left")}
              className="h-9 w-8 shrink-0 bg-card border-border/60 rounded-lg"
              aria-label="Scroll tabs left"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
          )}

          <div
            ref={tabsScrollRef}
            onScroll={updateScrollButtons}
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && tabsScrollRef.current) {
                tabsScrollRef.current.scrollLeft += e.deltaY;
              }
            }}
            className="flex-1 min-w-0 overflow-x-auto scroll-smooth rounded-xl border border-border/50 bg-muted/50 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <TabsList className="bg-transparent p-1 h-auto w-max min-w-full justify-start flex-nowrap gap-1">
              <TabsTrigger value="profile" className="rounded-lg gap-1.5 shrink-0 data-[state=active]:bg-card">
                <UserIcon className="w-3.5 h-3.5" /> Profile
              </TabsTrigger>
              <TabsTrigger value="general" className="rounded-lg gap-1.5 shrink-0 data-[state=active]:bg-card">
                <SettingsIcon className="w-3.5 h-3.5" /> General
              </TabsTrigger>
              <TabsTrigger value="customization" className="rounded-lg gap-1.5 shrink-0 data-[state=active]:bg-card">
                <Palette className="w-3.5 h-3.5" /> Customization
              </TabsTrigger>
              <TabsTrigger value="statuses" className="rounded-lg gap-1.5 shrink-0 data-[state=active]:bg-card">
                <Layers className="w-3.5 h-3.5" /> Lead Statuses
              </TabsTrigger>
              <TabsTrigger value="sources" className="rounded-lg gap-1.5 shrink-0 data-[state=active]:bg-card">
                Lead Sources
              </TabsTrigger>
              <TabsTrigger value="notifications" className="rounded-lg gap-1.5 shrink-0 data-[state=active]:bg-card">
                <Bell className="w-3.5 h-3.5" /> Notifications
              </TabsTrigger>
              <TabsTrigger value="roles" className="rounded-lg gap-1.5 shrink-0 data-[state=active]:bg-card">
                <Shield className="w-3.5 h-3.5" /> Team Roles
              </TabsTrigger>
              <TabsTrigger value="company" className="rounded-lg gap-1.5 shrink-0 data-[state=active]:bg-card">
                <Building2 className="w-3.5 h-3.5" /> Company & Taxes
              </TabsTrigger>
              <TabsTrigger value="offices" className="rounded-lg gap-1.5 shrink-0 data-[state=active]:bg-card">
                <Globe className="w-3.5 h-3.5" /> Offices & Destinations
              </TabsTrigger>
              <TabsTrigger value="templates" className="rounded-lg gap-1.5 shrink-0 data-[state=active]:bg-card">
                <FileText className="w-3.5 h-3.5" /> Document Templates
              </TabsTrigger>
              <TabsTrigger value="integrations" className="rounded-lg gap-1.5 shrink-0 data-[state=active]:bg-card">
                Integrations
              </TabsTrigger>
            </TabsList>
          </div>

          {canScrollRight && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => scrollTabs("right")}
              className="h-9 w-8 shrink-0 bg-card border-border/60 rounded-lg"
              aria-label="Scroll tabs right"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* 1. Profile Settings */}
        <TabsContent value="profile" className="outline-none">
          <Card className="glass-panel border-border/60">
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle>Profile Settings</CardTitle>
                  <CardDescription>Manage your personal account details and role identity.</CardDescription>
                </div>
                {user?.role && <RoleBadge role={user.role} />}
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-name">Full Name</Label>
                    <Input
                      id="prof-name"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="bg-background/60"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-email">Work Email</Label>
                    <Input
                      id="prof-email"
                      type="email"
                      value={profileEmail}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      className="bg-background/60"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-phone">Phone Number</Label>
                    <Input
                      id="prof-phone"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      className="bg-background/60 font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prof-dept">Department</Label>
                    <Input
                      id="prof-dept"
                      value={profileDept}
                      onChange={(e) => setProfileDept(e.target.value)}
                      className="bg-background/60"
                    />
                  </div>
                </div>
                <Button type="submit">
                  <Save className="w-4 h-4 mr-2" />
                  Save Profile
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. General CRM Settings */}
        <TabsContent value="general" className="outline-none">
          <Card className="glass-panel border-border/60">
            <CardHeader>
              <CardTitle>General CRM Settings</CardTitle>
              <CardDescription>Workspace identity, regional formatting, and table defaults.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveGeneral} className="space-y-4 max-w-xl">
                <div className="space-y-1.5">
                  <Label htmlFor="ws-name">Workspace Name</Label>
                  <Input
                    id="ws-name"
                    disabled={!isAdmin}
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    className="bg-background/60"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>Currency</Label>
                    <Select
                      disabled={!isAdmin}
                      value={currency}
                      onValueChange={(v) => setCurrency(v as CrmSettings["currency"])}
                    >
                      <SelectTrigger className="bg-background/60">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INR">INR (₹)</SelectItem>
                        <SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="AED">AED (د.إ)</SelectItem>
                        <SelectItem value="EUR">EUR (€)</SelectItem>
                        <SelectItem value="GBP">GBP (£)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Default Rows / Page</Label>
                    <Select value={defaultPageSize} onValueChange={setDefaultPageSize}>
                      <SelectTrigger className="bg-background/60">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10 rows</SelectItem>
                        <SelectItem value="20">20 rows</SelectItem>
                        <SelectItem value="50">50 rows</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ws-tz">Timezone</Label>
                    <Input
                      id="ws-tz"
                      disabled={!isAdmin}
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="bg-background/60 text-xs"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-background/40 border border-border/50">
                  <div>
                    <p className="text-sm font-medium">Auto-assign incoming leads</p>
                    <p className="text-xs text-muted-foreground">
                      Distribute simulated Meta & WhatsApp leads to active sales executives.
                    </p>
                  </div>
                  <Switch
                    disabled={!isAdmin}
                    checked={autoAssign}
                    onCheckedChange={setAutoAssign}
                  />
                </div>
                <Button type="submit" disabled={!isAdmin}>
                  <Save className="w-4 h-4 mr-2" />
                  Save General Settings
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2b. Application Customization */}
        <TabsContent value="customization" className="outline-none">
          <CustomizationPanel />
        </TabsContent>

        {/* 3. Lead Statuses */}
        <TabsContent value="statuses" className="outline-none">
          <Card className="glass-panel border-border/60">
            <CardHeader>
              <CardTitle>Lead Pipeline Statuses</CardTitle>
              <CardDescription>Standard 8-stage sales pipeline stages used across Leads and Kanban.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {settings.leadStatuses.map((st, idx) => (
                <div
                  key={st.key}
                  className="flex items-center justify-between gap-4 p-3 rounded-xl bg-background/40 border border-border/50"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-muted-foreground w-6">0{idx + 1}</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{st.label}</p>
                      <p className="text-xs font-mono text-muted-foreground">{st.key}</p>
                    </div>
                  </div>
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                    Active Stage
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. Lead Sources */}
        <TabsContent value="sources" className="outline-none">
          <Card className="glass-panel border-border/60">
            <CardHeader>
              <CardTitle>Lead Sources</CardTitle>
              <CardDescription>Control active ingestion channels and auto-routing flags.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {settings.leadSources.map((src) => (
                <div
                  key={src.key}
                  className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-background/40 border border-border/50"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">{src.label}</p>
                    <p className="text-xs text-muted-foreground">
                      Auto-assign new leads: {src.autoAssign ? "Enabled" : "Manual queue"}
                    </p>
                  </div>
                  <Switch
                    checked={src.enabled}
                    disabled={!isAdmin}
                    onCheckedChange={(checked) => {
                      updateSettings({
                        leadSources: settings.leadSources.map((item) =>
                          item.key === src.key ? { ...item, enabled: checked } : item,
                        ),
                      });
                      toast({ title: `${src.label} ${checked ? "enabled" : "disabled"}` });
                    }}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 5. Notifications */}
        <TabsContent value="notifications" className="outline-none">
          <Card className="glass-panel border-border/60">
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>Customize in-app alerts and follow-up reminders.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 max-w-2xl">
              {(
                [
                  {
                    key: "emailNewLead",
                    title: "New lead email alerts",
                    desc: "Simulate email notification whenever a lead is captured or assigned.",
                  },
                  {
                    key: "inAppFollowUpReminder",
                    title: "In-app follow-up reminders",
                    desc: "Display reminder alerts prior to scheduled calls and demos.",
                  },
                  {
                    key: "overdueAlerts",
                    title: "Overdue task badge",
                    desc: "Highlight overdue follow-ups in the sidebar and notification bell.",
                  },
                  {
                    key: "dailyDigest",
                    title: "Daily pipeline summary",
                    desc: "Morning summary of new leads and conversions.",
                  },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-background/40 border border-border/50"
                >
                  <div>
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                  <Switch
                    checked={settings.notifications[item.key]}
                    onCheckedChange={(checked) => {
                      updateSettings({
                        notifications: {
                          ...settings.notifications,
                          [item.key]: checked,
                        },
                      });
                      toast({ title: "Notification preference updated" });
                    }}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 6. Team Roles */}
        <TabsContent value="roles" className="outline-none">
          <Card className="glass-panel border-border/60 overflow-hidden">
            <CardHeader>
              <CardTitle>Team Roles & Permissions Matrix</CardTitle>
              <CardDescription>
                Server-enforced Django REST permissions across all CRM modules.
              </CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-muted/40 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Capability</th>
                    <th className="px-5 py-3.5 font-medium text-center">Admin</th>
                    <th className="px-5 py-3.5 font-medium text-center">Sales Manager</th>
                    <th className="px-5 py-3.5 font-medium text-center">Sales Executive</th>
                    <th className="px-5 py-3.5 font-medium text-center">Operations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {ROLE_MATRIX.map((row) => (
                    <tr key={row.capability}>
                      <td className="px-5 py-3 text-foreground">{row.capability}</td>
                      <td className="px-5 py-3 text-center font-mono text-xs">
                        {row.admin ? <span className="text-emerald-400">Yes</span> : "—"}
                      </td>
                      <td className="px-5 py-3 text-center font-mono text-xs">
                        {row.manager ? <span className="text-emerald-400">Yes</span> : "—"}
                      </td>
                      <td className="px-5 py-3 text-center font-mono text-xs">
                        {row.exec ? <span className="text-emerald-400">Yes</span> : "—"}
                      </td>
                      <td className="px-5 py-3 text-center font-mono text-xs">
                        {row.ops ? <span className="text-emerald-400">Yes</span> : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* 7. Company Profile & Tax Configuration */}
        <TabsContent value="company" className="outline-none">
          <Card className="glass-panel border-border/60">
            <CardHeader>
              <CardTitle>ASL Company Details & Tax Configuration</CardTitle>
              <CardDescription>
                Printed on customer Quotations, Vouchers, and Tax Invoices.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateSettings({
                    company: {
                      companyName,
                      tagline: companyTagline,
                      gstin: companyGstin,
                      pan: companyPan,
                      email: companyEmail,
                      phone: companyPhone,
                      website: settings.company?.website || "https://www.asltours.in",
                      address: companyAddress,
                      bankName,
                      bankAccount,
                      bankIfsc,
                    },
                    taxConfig: {
                      defaultGstPercent: Math.max(0, Number(gstPct) || 5),
                      tcsPercent: Math.max(0, Number(tcsPct) || 5),
                      quotationPrefix: qtPrefix.trim() || "QT",
                      invoicePrefix: invPrefix.trim() || "INV",
                      voucherPrefix: vchPrefix.trim() || "VCH",
                    },
                  });
                  toast({ title: "Company & tax configuration saved" });
                }}
                className="space-y-4 max-w-2xl"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Company Legal Name</Label>
                    <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="bg-background/60" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Tagline</Label>
                    <Input value={companyTagline} onChange={(e) => setCompanyTagline(e.target.value)} className="bg-background/60" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>GSTIN</Label>
                    <Input value={companyGstin} onChange={(e) => setCompanyGstin(e.target.value)} className="bg-background/60 font-mono" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>PAN</Label>
                    <Input value={companyPan} onChange={(e) => setCompanyPan(e.target.value)} className="bg-background/60 font-mono" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Billing Email</Label>
                    <Input value={companyEmail} onChange={(e) => setCompanyEmail(e.target.value)} className="bg-background/60" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>24x7 Support Phone</Label>
                    <Input value={companyPhone} onChange={(e) => setCompanyPhone(e.target.value)} className="bg-background/60 font-mono" />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Registered Address</Label>
                    <Input value={companyAddress} onChange={(e) => setCompanyAddress(e.target.value)} className="bg-background/60" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Bank Name</Label>
                    <Input value={bankName} onChange={(e) => setBankName(e.target.value)} className="bg-background/60" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <Label>Account #</Label>
                      <Input value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} className="bg-background/60 font-mono text-xs" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>IFSC</Label>
                      <Input value={bankIfsc} onChange={(e) => setBankIfsc(e.target.value)} className="bg-background/60 font-mono text-xs" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-border/50">
                  <div className="space-y-1.5">
                    <Label className="text-xs">GST %</Label>
                    <Input type="number" step="0.5" value={gstPct} onChange={(e) => setGstPct(e.target.value)} className="bg-background/60 font-mono" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">TCS %</Label>
                    <Input type="number" step="0.5" value={tcsPct} onChange={(e) => setTcsPct(e.target.value)} className="bg-background/60 font-mono" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Quote Prefix</Label>
                    <Input value={qtPrefix} onChange={(e) => setQtPrefix(e.target.value)} className="bg-background/60 font-mono" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Invoice Prefix</Label>
                    <Input value={invPrefix} onChange={(e) => setInvPrefix(e.target.value)} className="bg-background/60 font-mono" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Voucher Prefix</Label>
                    <Input value={vchPrefix} onChange={(e) => setVchPrefix(e.target.value)} className="bg-background/60 font-mono" />
                  </div>
                </div>

                <Button type="submit" disabled={!isAdmin}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Company & Tax Config
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 8. Offices & Destinations */}
        <TabsContent value="offices" className="outline-none space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="glass-panel border-border/60">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-primary" /> Branch Offices
                </CardTitle>
                <CardDescription>Manage agency offices linked to consultants.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {(settings.offices || []).map((off) => (
                  <div key={off.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-background/40 border border-border/50 text-xs">
                    <div>
                      <p className="font-semibold text-foreground">{off.name} ({off.city})</p>
                      <p className="text-muted-foreground">{off.address}</p>
                    </div>
                    <Switch
                      checked={off.active}
                      disabled={!isAdmin}
                      onCheckedChange={(checked) => {
                        updateSettings({
                          offices: (settings.offices || []).map((o) =>
                            o.id === off.id ? { ...o, active: checked } : o,
                          ),
                        });
                      }}
                    />
                  </div>
                ))}
                <div className="flex gap-2 pt-2">
                  <Input
                    placeholder="New branch name"
                    value={newOfficeName}
                    onChange={(e) => setNewOfficeName(e.target.value)}
                    className="bg-background/60 h-9 text-xs"
                  />
                  <Input
                    placeholder="City"
                    value={newOfficeCity}
                    onChange={(e) => setNewOfficeCity(e.target.value)}
                    className="bg-background/60 h-9 text-xs w-32"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={!isAdmin || !newOfficeName.trim()}
                    onClick={() => {
                      const next: OfficeLocation = {
                        id: `off-${Date.now()}`,
                        name: newOfficeName.trim(),
                        city: newOfficeCity.trim() || "India",
                        address: `${newOfficeCity.trim() || "Regional"} Travel Desk`,
                        phone: companyPhone,
                        managerName: user?.name || "Admin",
                        active: true,
                      };
                      updateSettings({ offices: [...(settings.offices || []), next] });
                      setNewOfficeName("");
                      setNewOfficeCity("");
                      toast({ title: `Added branch ${next.name}` });
                    }}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="glass-panel border-border/60">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" /> Destinations Catalog
                </CardTitle>
                <CardDescription>Control active domestic & international sectors.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 max-h-[420px] overflow-y-auto">
                {(settings.destinations || []).map((d) => (
                  <div key={d.id} className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-background/40 border border-border/50 text-xs">
                    <div>
                      <p className="font-semibold text-foreground">{d.name}</p>
                      <p className="text-muted-foreground">{d.region} • Peak: {d.popularSeason}</p>
                    </div>
                    <Switch
                      checked={d.active}
                      disabled={!isAdmin}
                      onCheckedChange={(checked) => {
                        updateSettings({
                          destinations: (settings.destinations || []).map((item) =>
                            item.id === d.id ? { ...item, active: checked } : item,
                          ),
                        });
                      }}
                    />
                  </div>
                ))}
                <div className="flex gap-2 pt-2">
                  <Input
                    placeholder="Add destination..."
                    value={newDestName}
                    onChange={(e) => setNewDestName(e.target.value)}
                    className="bg-background/60 h-9 text-xs"
                  />
                  <Select value={newDestRegion} onValueChange={(v) => setNewDestRegion(v as "Domestic" | "International")}>
                    <SelectTrigger className="w-32 h-9 text-xs bg-background/60"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Domestic">Domestic</SelectItem>
                      <SelectItem value="International">International</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!isAdmin || !newDestName.trim()}
                    onClick={() => {
                      const next: DestinationConfig = {
                        id: `dst-${Date.now()}`,
                        name: newDestName.trim(),
                        region: newDestRegion,
                        popularSeason: "Year-round",
                        active: true,
                      };
                      updateSettings({ destinations: [...(settings.destinations || []), next] });
                      setNewDestName("");
                      toast({ title: `Added destination ${next.name}` });
                    }}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 9. Document Templates */}
        <TabsContent value="templates" className="outline-none">
          <Card className="glass-panel border-border/60">
            <CardHeader>
              <CardTitle>Document Terms & Footer Templates</CardTitle>
              <CardDescription>
                Customize legal terms rendered on ASL-branded PDF Quotations, Vouchers, and Tax Invoices.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateSettings({
                    documentTemplates: {
                      quotationTerms: qtTerms,
                      voucherTerms: vchTerms,
                      invoiceTerms: invTerms,
                    },
                  });
                  toast({ title: "Document templates updated" });
                }}
                className="space-y-4 max-w-2xl"
              >
                <div className="space-y-1.5">
                  <Label>Quotation PDF Terms & Policy</Label>
                  <Textarea value={qtTerms} onChange={(e) => setQtTerms(e.target.value)} className="bg-background/60 min-h-[85px] text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label>Voucher PDF Instructions</Label>
                  <Textarea value={vchTerms} onChange={(e) => setVchTerms(e.target.value)} className="bg-background/60 min-h-[75px] text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label>Invoice PDF Terms</Label>
                  <Textarea value={invTerms} onChange={(e) => setInvTerms(e.target.value)} className="bg-background/60 min-h-[75px] text-xs" />
                </div>
                <Button type="submit" disabled={!isAdmin}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Templates
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 10. Integration Settings */}
        <TabsContent value="integrations" className="outline-none">
          <Card className="glass-panel border-border/60">
            <CardHeader>
              <CardTitle>Integration Settings (UI Placeholders)</CardTitle>
              <CardDescription>
                No real external Meta or WhatsApp API connections are active in this frontend-only build.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveIntegrations} className="space-y-6 max-w-2xl">
                <div className="p-4 rounded-xl bg-background/40 border border-border/50 space-y-3">
                  <div className="flex items-center gap-2 font-semibold text-sm text-blue-400">
                    <Facebook className="w-4 h-4" /> Facebook Lead Ads API Placeholder
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Connected Page Name</Label>
                      <Input
                        value={fbPageName}
                        onChange={(e) => setFbPageName(e.target.value)}
                        className="bg-background/60"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Ad Account ID</Label>
                      <Input
                        value={fbAdAccount}
                        onChange={(e) => setFbAdAccount(e.target.value)}
                        className="bg-background/60 font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-background/40 border border-border/50 space-y-3">
                  <div className="flex items-center gap-2 font-semibold text-sm text-emerald-400">
                    <MessageCircle className="w-4 h-4" /> WhatsApp Business API Placeholder
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Business Display Name</Label>
                      <Input
                        value={waBusinessName}
                        onChange={(e) => setWaBusinessName(e.target.value)}
                        className="bg-background/60"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Phone Number ID</Label>
                      <Input
                        value={waPhoneId}
                        onChange={(e) => setWaPhoneId(e.target.value)}
                        className="bg-background/60 font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>

                <Button type="submit">
                  <Save className="w-4 h-4 mr-2" />
                  Save Integration Placeholders
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Refresh CRM data from server?"
        description="Reloads all live enquiries, customers, itineraries, quotations, bookings, vouchers, invoices, and settings from the Django database."
        confirmLabel="Sync Now"
        onConfirm={() => {
          resetDemoData();
          toast({
            title: "Synced with Django backend",
            description: "All live records refreshed from the server.",
          });
        }}
      />
    </div>
  );
}
