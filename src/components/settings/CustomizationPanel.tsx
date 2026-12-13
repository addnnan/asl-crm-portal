import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Columns,
  Compass,
  Eye,
  LayoutDashboard,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Save,
  Shield,
  Sliders,
  Sparkles,
  Sun,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import {
  ButtonStyleOption,
  DEFAULT_GLOBAL_UI_CUSTOMIZATION,
  DEFAULT_USER_APPEARANCE,
  EnabledModulesConfig,
  FontFamilyOption,
  FontSizeOption,
  GlobalUiCustomization,
  HeadingScaleOption,
  SidebarMode,
  ThemeMode,
  UiDensityOption,
  UserAppearancePrefs,
} from "@/types/customization";
import { getContrastForegroundHsl, getFontFamilyStack } from "@/utils/colorUtils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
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
import { useToast } from "@/hooks/use-toast";

const PRESET_SWATCHES = [
  "#3b82f6",
  "#2563eb",
  "#0ea5e9",
  "#10b981",
  "#6366f1",
  "#8b5cf6",
  "#f59e0b",
  "#e11d48",
];

function ColorControl({
  label,
  value,
  fallbackHex,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  fallbackHex: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}) {
  const displayHex = value || fallbackHex;
  return (
    <div className="p-3 rounded-xl bg-background/50 border border-border/50 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs font-medium">{label}</Label>
        {value && !disabled && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-[11px] text-primary hover:underline"
          >
            Reset
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="color"
          disabled={disabled}
          value={displayHex}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-10 rounded-md border border-border/60 bg-transparent cursor-pointer p-0.5 shrink-0 disabled:opacity-50"
          aria-label={label}
        />
        <Input
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Default (${fallbackHex})`}
          className="h-8 text-xs font-mono bg-card/60"
        />
      </div>
      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
        {PRESET_SWATCHES.map((swatch) => (
          <button
            key={swatch}
            type="button"
            disabled={disabled}
            onClick={() => onChange(swatch)}
            className={`w-4 h-4 rounded-full border transition-transform hover:scale-110 ${
              value.toLowerCase() === swatch ? "ring-2 ring-ring ring-offset-1" : "border-border/60"
            }`}
            style={{ backgroundColor: swatch }}
            title={swatch}
          />
        ))}
      </div>
    </div>
  );
}

function LiveCustomizationPreview({
  prefs,
  globalUi,
}: {
  prefs: UserAppearancePrefs;
  globalUi: GlobalUiCustomization;
}) {
  const [hoveredBtn, setHoveredBtn] = useState(false);

  const resolvedDark = useMemo(() => {
    if (prefs.themeMode === "system") {
      return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? true;
    }
    return prefs.themeMode === "dark";
  }, [prefs.themeMode]);

  const primary = prefs.primaryColor || (resolvedDark ? "#3b82f6" : "#2563eb");
  const secondary = prefs.secondaryColor || (resolvedDark ? "#232329" : "#ebedf2");
  const accent = prefs.accentColor || (resolvedDark ? "#27272e" : "#e5e7eb");
  const btnBg = prefs.buttonColor || primary;
  const btnHover = prefs.buttonHoverColor || btnBg;
  const btnFg =
    prefs.buttonTextColor ||
    `hsl(${getContrastForegroundHsl(btnBg)})`;
  const sidebarBg = prefs.sidebarBgColor || (resolvedDark ? "#0f0f12" : "#ffffff");
  const sidebarFg = prefs.sidebarTextColor || (resolvedDark ? "#d4d4d8" : "#334155");
  const headerBg = prefs.headerBgColor || (resolvedDark ? "#09090b" : "#f8fafc");
  const headerFg = prefs.headerTextColor || (resolvedDark ? "#fafafa" : "#0f172a");
  const surfaceBg = resolvedDark ? "#0b0b0e" : "#f6f7f9";
  const cardBg = resolvedDark ? "#131317" : "#ffffff";
  const cardFg = resolvedDark ? "#f4f4f5" : "#0f172a";
  const mutedFg = resolvedDark ? "#a1a1aa" : "#64748b";
  const borderCol = resolvedDark ? "rgba(255,255,255,0.1)" : "rgba(15,23,42,0.12)";

  const radiusPx =
    prefs.buttonStyle === "pill"
      ? 999
      : prefs.buttonStyle === "sharp"
        ? 4
        : prefs.buttonStyle === "rounded"
          ? 12
          : prefs.borderRadius;

  const baseFontPx = prefs.fontSize === "sm" ? 12 : prefs.fontSize === "lg" ? 15 : 13;
  const padClass =
    prefs.density === "compact" ? "p-2.5 gap-2" : prefs.density === "spacious" ? "p-4 gap-4" : "p-3.5 gap-3";

  return (
    <Card className="glass-panel border-border/60 sticky top-20">
      <CardHeader className="pb-3 border-b border-border/50">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Eye className="w-4 h-4 text-primary" />
            Live Preview
          </CardTitle>
          <Badge variant="outline" className="text-[10px] font-mono capitalize">
            {resolvedDark ? "Dark" : "Light"} • {prefs.density}
          </Badge>
        </div>
        <CardDescription className="text-xs">
          Preview updates immediately as you tweak settings. Click Save Changes to apply across the CRM.
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4">
        <div
          className="overflow-hidden border shadow-sm transition-all duration-200 flex"
          style={{
            backgroundColor: surfaceBg,
            color: cardFg,
            borderColor: borderCol,
            borderRadius: `${prefs.borderRadius}px`,
            fontFamily: getFontFamilyStack(prefs.fontFamily),
            fontSize: `${baseFontPx}px`,
          }}
        >
          {/* Mini Sidebar */}
          <div
            className={`border-r shrink-0 flex flex-col justify-between p-2.5 transition-all ${
              prefs.sidebarMode === "compact" ? "w-12 items-center" : "w-36"
            }`}
            style={{
              backgroundColor: sidebarBg,
              color: sidebarFg,
              borderColor: borderCol,
            }}
          >
            <div className="space-y-2 w-full">
              <div className="flex items-center gap-2 pb-2 border-b" style={{ borderColor: borderCol }}>
                <div
                  className="w-6 h-6 rounded-md flex items-center justify-center text-white text-[10px] font-bold shrink-0"
                  style={{ backgroundColor: primary }}
                >
                  A
                </div>
                {prefs.sidebarMode === "expanded" && (
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold truncate">ASL Tours</p>
                    <p className="text-[9px] truncate" style={{ color: primary }}>
                      {globalUi.labels.sidebarSubtitle}
                    </p>
                  </div>
                )}
              </div>

              {["Dashboard", "Enquiries", "Quotations", "Bookings"].map((item, idx) => (
                <div
                  key={item}
                  className="flex items-center justify-between px-2 py-1 rounded text-[11px]"
                  style={{
                    backgroundColor: idx === 0 ? `${primary}20` : "transparent",
                    color: idx === 0 ? primary : sidebarFg,
                    borderRadius: `${Math.max(4, prefs.borderRadius - 2)}px`,
                  }}
                >
                  <span className="truncate">{prefs.sidebarMode === "compact" ? item[0] : item}</span>
                  {prefs.sidebarMode === "expanded" &&
                    globalUi.elements.showSidebarBadges &&
                    idx === 2 && (
                      <span
                        className="px-1.5 rounded-full text-[9px] font-mono"
                        style={{ backgroundColor: `${primary}25`, color: primary }}
                      >
                        4
                      </span>
                    )}
                </div>
              ))}
            </div>
          </div>

          {/* Mini Content */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Mini Header */}
            <div
              className="px-3 py-2 border-b flex items-center justify-between gap-2"
              style={{
                backgroundColor: headerBg,
                color: headerFg,
                borderColor: borderCol,
              }}
            >
              <span className="text-[11px] font-semibold truncate">
                {globalUi.labels.dashboardTitle}
              </span>
              <button
                type="button"
                onMouseEnter={() => setHoveredBtn(true)}
                onMouseLeave={() => setHoveredBtn(false)}
                className="px-2.5 py-1 text-[10px] font-medium transition-colors shrink-0"
                style={{
                  backgroundColor: hoveredBtn ? btnHover : btnBg,
                  color: btnFg,
                  borderRadius: `${radiusPx}px`,
                }}
              >
                + {globalUi.labels.addEnquiryButton}
              </button>
            </div>

            {/* Optional Breadcrumb */}
            {globalUi.elements.showBreadcrumbs && (
              <div
                className="px-3 py-1 border-b text-[10px]"
                style={{ borderColor: borderCol, color: mutedFg }}
              >
                Dashboard &rsaquo; Travel Enquiries
              </div>
            )}

            {/* Mini Workspace Body */}
            <div className={`flex flex-col ${padClass}`}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p
                    className="font-bold leading-tight"
                    style={{
                      fontSize:
                        prefs.headingScale === "compact"
                          ? "14px"
                          : prefs.headingScale === "large"
                            ? "18px"
                            : "16px",
                    }}
                  >
                    {globalUi.labels.dashboardTitle}
                  </p>
                  {globalUi.elements.showHelpText && (
                    <p className="text-[10px] mt-0.5" style={{ color: mutedFg }}>
                      Holiday enquiries, quotations &amp; bookings overview
                    </p>
                  )}
                </div>
                {globalUi.enableHowItWorks && (
                  <span
                    className="px-2 py-0.5 text-[10px] border"
                    style={{
                      backgroundColor: accent,
                      borderColor: borderCol,
                      borderRadius: `${radiusPx}px`,
                    }}
                  >
                    {globalUi.labels.howItWorksButton}
                  </span>
                )}
              </div>

              {globalUi.dashboardWidgets.primaryKpis && (
                <div className="grid grid-cols-2 gap-2">
                  <div
                    className="p-2.5 border"
                    style={{
                      backgroundColor: cardBg,
                      borderColor: borderCol,
                      borderRadius: `${prefs.borderRadius}px`,
                    }}
                  >
                    <p className="text-[10px]" style={{ color: mutedFg }}>
                      Enquiries
                    </p>
                    <p className="font-mono font-bold text-sm mt-0.5" style={{ color: primary }}>
                      48
                    </p>
                  </div>
                  <div
                    className="p-2.5 border"
                    style={{
                      backgroundColor: cardBg,
                      borderColor: borderCol,
                      borderRadius: `${prefs.borderRadius}px`,
                    }}
                  >
                    <p className="text-[10px]" style={{ color: mutedFg }}>
                      Booked Revenue
                    </p>
                    <p className="font-mono font-bold text-sm mt-0.5">₹8.76L</p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1 flex-wrap">
                <span
                  className="px-2.5 py-1 text-[10px] font-medium"
                  style={{
                    backgroundColor: btnBg,
                    color: btnFg,
                    borderRadius: `${radiusPx}px`,
                  }}
                >
                  Primary Action
                </span>
                <span
                  className="px-2.5 py-1 text-[10px] font-medium border"
                  style={{
                    backgroundColor: secondary,
                    color: prefs.secondaryColor
                      ? `hsl(${getContrastForegroundHsl(prefs.secondaryColor)})`
                      : cardFg,
                    borderColor: borderCol,
                    borderRadius: `${radiusPx}px`,
                  }}
                >
                  Secondary
                </span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const MODULE_LABELS: Array<{ key: keyof EnabledModulesConfig; label: string; desc: string }> = [
  { key: "customers", label: "Customer Database", desc: "360° customer profiles & duplicate check" },
  { key: "pipeline", label: "Sales Pipeline", desc: "8-stage Kanban drag-and-drop board" },
  { key: "inbox", label: "Inbox & WhatsApp", desc: "Simulated messaging, templates & consent" },
  { key: "tasks", label: "Follow-ups", desc: "Task & call reminder manager" },
  { key: "packages", label: "Tour Packages", desc: "Curated Kashmir, Ladakh, Goa & Dubai catalog" },
  { key: "itineraries", label: "AI Itinerary Builder", desc: "Mock AI day-wise itinerary planner" },
  { key: "quotations", label: "Quotations & Costing", desc: "Internal costing, markup & ASL PDF quotes" },
  { key: "bookings", label: "Bookings & Ops", desc: "Confirmed holidays & supplier confirmations" },
  { key: "vouchers", label: "Voucher Generator", desc: "Printable Hotel, Transport & Activity PDFs" },
  { key: "invoices", label: "Invoices & Billing", desc: "GST invoices, receipts & balance tracking" },
  { key: "suppliers", label: "Hotels & Suppliers", desc: "Hotel room contracts, rates & DMC vendors" },
  { key: "campaigns", label: "Campaigns & Sources", desc: "Facebook & WhatsApp lead simulators" },
  { key: "reports", label: "Reports & Analytics", desc: "Conversion charts & financial CSV/PDF exports" },
  { key: "auditLog", label: "Audit Trail", desc: "LocalStorage change log history" },
];

export function CustomizationPanel() {
  const { hasPermission, user } = useAuth();
  const {
    userPrefs,
    globalUi,
    updateUserPrefs,
    updateGlobalUi,
    resetAllToDefault,
  } = useTheme();
  const { toast } = useToast();

  const isAdmin = hasPermission("manage_settings_system");

  const [draftPrefs, setDraftPrefs] = useState<UserAppearancePrefs>(userPrefs);
  const [draftGlobal, setDraftGlobal] = useState<GlobalUiCustomization>(globalUi);

  useEffect(() => {
    setDraftPrefs(userPrefs);
  }, [userPrefs]);

  useEffect(() => {
    setDraftGlobal(globalUi);
  }, [globalUi]);

  const hasUnsavedChanges = useMemo(() => {
    return (
      JSON.stringify(draftPrefs) !== JSON.stringify(userPrefs) ||
      (isAdmin && JSON.stringify(draftGlobal) !== JSON.stringify(globalUi))
    );
  }, [draftPrefs, userPrefs, draftGlobal, globalUi, isAdmin]);

  const handleSave = () => {
    updateUserPrefs(draftPrefs);
    if (isAdmin) {
      updateGlobalUi(draftGlobal);
    }
    toast({
      title: "Customization saved",
      description: isAdmin
        ? "Personal appearance & global workspace UI preferences persisted."
        : "Your personal appearance preferences have been saved locally.",
    });
  };

  const handleResetToDefault = () => {
    setDraftPrefs(DEFAULT_USER_APPEARANCE);
    if (isAdmin) {
      setDraftGlobal(DEFAULT_GLOBAL_UI_CUSTOMIZATION);
    }
    resetAllToDefault(isAdmin);
    toast({
      title: "Portal reset to default",
      description: isAdmin
        ? "All appearance, layout, navigation, and feature settings restored to original defaults."
        : "Your appearance preferences were restored to original defaults.",
    });
  };

  return (
    <div className="space-y-6">
      {/* Sticky / Top Action Header */}
      <div className="p-4 rounded-xl bg-card border border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Palette className="w-4 h-4 text-primary" />
            Application Customization
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isAdmin
              ? `Signed in as Admin (${user?.name}). You can customize your own theme and global portal settings.`
              : `Signed in as ${user?.role}. You can personalize your own theme, fonts & layout; global labels and modules are Admin-managed.`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetToDefault}
            className="bg-background/60 border-border/60"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Set to Default
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            className={hasUnsavedChanges ? "shadow-md shadow-primary/25" : ""}
          >
            {hasUnsavedChanges ? (
              <>
                <Save className="w-3.5 h-3.5 mr-1.5" />
                Save Changes
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5 mr-1.5" />
                Saved
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Organized Sub-Sections */}
        <div className="xl:col-span-7">
          <Tabs defaultValue="appearance" className="w-full">
            <TabsList className="bg-muted/50 p-1 rounded-xl border border-border/50 mb-4 flex-wrap h-auto">
              <TabsTrigger value="appearance" className="rounded-lg gap-1.5 text-xs data-[state=active]:bg-card">
                <Palette className="w-3.5 h-3.5" /> Appearance
              </TabsTrigger>
              <TabsTrigger value="layout" className="rounded-lg gap-1.5 text-xs data-[state=active]:bg-card">
                <LayoutDashboard className="w-3.5 h-3.5" /> Layout
              </TabsTrigger>
              <TabsTrigger value="navigation" className="rounded-lg gap-1.5 text-xs data-[state=active]:bg-card">
                <Compass className="w-3.5 h-3.5" /> Navigation
              </TabsTrigger>
              <TabsTrigger value="features" className="rounded-lg gap-1.5 text-xs data-[state=active]:bg-card">
                <Sliders className="w-3.5 h-3.5" /> Features
              </TabsTrigger>
            </TabsList>

            {/* 1. APPEARANCE */}
            <TabsContent value="appearance" className="space-y-4 outline-none">
              <Card className="glass-panel border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Theme Mode</CardTitle>
                  <CardDescription className="text-xs">
                    Switch between Light, Dark, or follow your OS system theme. Saved per user.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { key: "light", label: "Light", icon: Sun },
                      { key: "dark", label: "Dark", icon: Moon },
                      { key: "system", label: "System", icon: Monitor },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = draftPrefs.themeMode === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setDraftPrefs({ ...draftPrefs, themeMode: item.key as ThemeMode })}
                        className={`p-3 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all ${
                          active
                            ? "bg-primary/15 text-primary border-primary/40 shadow-sm"
                            : "bg-background/40 text-muted-foreground border-border/50 hover:text-foreground"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </CardContent>
              </Card>

              <Card className="glass-panel border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Theme, Button, Sidebar &amp; Header Colors</CardTitle>
                  <CardDescription className="text-xs">
                    Customize brand colors or leave at Default for standard theme tokens.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ColorControl
                    label="Primary Color"
                    value={draftPrefs.primaryColor}
                    fallbackHex="#3b82f6"
                    onChange={(v) => setDraftPrefs({ ...draftPrefs, primaryColor: v })}
                  />
                  <ColorControl
                    label="Secondary Color"
                    value={draftPrefs.secondaryColor}
                    fallbackHex="#27272a"
                    onChange={(v) => setDraftPrefs({ ...draftPrefs, secondaryColor: v })}
                  />
                  <ColorControl
                    label="Accent Color"
                    value={draftPrefs.accentColor}
                    fallbackHex="#27272a"
                    onChange={(v) => setDraftPrefs({ ...draftPrefs, accentColor: v })}
                  />
                  <ColorControl
                    label="Button Color"
                    value={draftPrefs.buttonColor}
                    fallbackHex={draftPrefs.primaryColor || "#3b82f6"}
                    onChange={(v) => setDraftPrefs({ ...draftPrefs, buttonColor: v })}
                  />
                  <ColorControl
                    label="Button Hover Color"
                    value={draftPrefs.buttonHoverColor}
                    fallbackHex={draftPrefs.buttonColor || "#2563eb"}
                    onChange={(v) => setDraftPrefs({ ...draftPrefs, buttonHoverColor: v })}
                  />
                  <ColorControl
                    label="Button Text Color"
                    value={draftPrefs.buttonTextColor}
                    fallbackHex="#ffffff"
                    onChange={(v) => setDraftPrefs({ ...draftPrefs, buttonTextColor: v })}
                  />
                  <ColorControl
                    label="Sidebar Background"
                    value={draftPrefs.sidebarBgColor}
                    fallbackHex="#0f0f12"
                    onChange={(v) => setDraftPrefs({ ...draftPrefs, sidebarBgColor: v })}
                  />
                  <ColorControl
                    label="Sidebar Text Color"
                    value={draftPrefs.sidebarTextColor}
                    fallbackHex="#d4d4d8"
                    onChange={(v) => setDraftPrefs({ ...draftPrefs, sidebarTextColor: v })}
                  />
                  <ColorControl
                    label="Header Background"
                    value={draftPrefs.headerBgColor}
                    fallbackHex="#09090b"
                    onChange={(v) => setDraftPrefs({ ...draftPrefs, headerBgColor: v })}
                  />
                  <ColorControl
                    label="Header Text Color"
                    value={draftPrefs.headerTextColor}
                    fallbackHex="#fafafa"
                    onChange={(v) => setDraftPrefs({ ...draftPrefs, headerTextColor: v })}
                  />
                </CardContent>
              </Card>

              <Card className="glass-panel border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Typography, Border Radius &amp; Density</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Font Family</Label>
                      <Select
                        value={draftPrefs.fontFamily}
                        onValueChange={(v) =>
                          setDraftPrefs({ ...draftPrefs, fontFamily: v as FontFamilyOption })
                        }
                      >
                        <SelectTrigger className="bg-background/60 h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Inter">Inter (Default)</SelectItem>
                          <SelectItem value="Plus Jakarta Sans">Plus Jakarta Sans</SelectItem>
                          <SelectItem value="Poppins">Poppins</SelectItem>
                          <SelectItem value="DM Sans">DM Sans</SelectItem>
                          <SelectItem value="System UI">System UI</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Base Font Size</Label>
                      <Select
                        value={draftPrefs.fontSize}
                        onValueChange={(v) =>
                          setDraftPrefs({ ...draftPrefs, fontSize: v as FontSizeOption })
                        }
                      >
                        <SelectTrigger className="bg-background/60 h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="sm">Small (14px)</SelectItem>
                          <SelectItem value="md">Medium / Default (15px)</SelectItem>
                          <SelectItem value="lg">Large (16px)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Heading Size</Label>
                      <Select
                        value={draftPrefs.headingScale}
                        onValueChange={(v) =>
                          setDraftPrefs({ ...draftPrefs, headingScale: v as HeadingScaleOption })
                        }
                      >
                        <SelectTrigger className="bg-background/60 h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="compact">Compact</SelectItem>
                          <SelectItem value="default">Default</SelectItem>
                          <SelectItem value="large">Large</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <Label>Corner Border Radius</Label>
                      <span className="font-mono text-primary font-semibold">
                        {draftPrefs.borderRadius}px
                      </span>
                    </div>
                    <Slider
                      value={[draftPrefs.borderRadius]}
                      min={0}
                      max={16}
                      step={2}
                      onValueChange={([val]) => setDraftPrefs({ ...draftPrefs, borderRadius: val })}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Button Style</Label>
                      <Select
                        value={draftPrefs.buttonStyle}
                        onValueChange={(v) =>
                          setDraftPrefs({ ...draftPrefs, buttonStyle: v as ButtonStyleOption })
                        }
                      >
                        <SelectTrigger className="bg-background/60 h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="default">Default (Standard)</SelectItem>
                          <SelectItem value="rounded">Soft Rounded</SelectItem>
                          <SelectItem value="pill">Pill (Full Rounded)</SelectItem>
                          <SelectItem value="sharp">Sharp Corners</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">UI Density</Label>
                      <Select
                        value={draftPrefs.density}
                        onValueChange={(v) =>
                          setDraftPrefs({ ...draftPrefs, density: v as UiDensityOption })
                        }
                      >
                        <SelectTrigger className="bg-background/60 h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="compact">Compact</SelectItem>
                          <SelectItem value="comfortable">Comfortable (Default)</SelectItem>
                          <SelectItem value="spacious">Spacious</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* 2. LAYOUT */}
            <TabsContent value="layout" className="space-y-4 outline-none">
              <Card className="glass-panel border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Columns className="w-4 h-4 text-primary" />
                    Sidebar &amp; Optional Interface Elements
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-background/40 border border-border/50">
                    <div>
                      <p className="text-xs font-semibold">Sidebar Default Width</p>
                      <p className="text-[11px] text-muted-foreground">
                        Compact mode shows icons only and expands on hover. (Per-user)
                      </p>
                    </div>
                    <Select
                      value={draftPrefs.sidebarMode}
                      onValueChange={(v) =>
                        setDraftPrefs({ ...draftPrefs, sidebarMode: v as SidebarMode })
                      }
                    >
                      <SelectTrigger className="w-[165px] bg-background/60 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="expanded">Expanded (Default)</SelectItem>
                        <SelectItem value="compact">Compact (Icons Only)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {(
                    [
                      {
                        key: "showTooltips",
                        title: "Show Tooltips",
                        desc: "Display helpful hover hints on buttons and icon controls.",
                      },
                      {
                        key: "showBreadcrumbs",
                        title: "Show Breadcrumbs",
                        desc: "Display page trail bar above main workspace content.",
                      },
                      {
                        key: "showHelpText",
                        title: "Show Helper Subtitles",
                        desc: "Display descriptive subheadings beneath page titles.",
                      },
                      {
                        key: "showSidebarBadges",
                        title: "Show Sidebar Counters",
                        desc: "Show unread Inbox, Follow-ups, Quotes & Invoice counts.",
                      },
                    ] as const
                  ).map((el) => (
                    <div
                      key={el.key}
                      className="flex items-center justify-between p-3 rounded-xl bg-background/40 border border-border/50"
                    >
                      <div>
                        <p className="text-xs font-semibold">{el.title}</p>
                        <p className="text-[11px] text-muted-foreground">{el.desc}</p>
                      </div>
                      <Switch
                        disabled={!isAdmin}
                        checked={draftGlobal.elements[el.key]}
                        onCheckedChange={(checked) =>
                          setDraftGlobal({
                            ...draftGlobal,
                            elements: { ...draftGlobal.elements, [el.key]: checked },
                          })
                        }
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="glass-panel border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Dashboard Widgets Visibility</CardTitle>
                  <CardDescription className="text-xs">
                    {isAdmin
                      ? "Choose which widgets appear on the main CRM Dashboard."
                      : "Controlled globally by your Admin."}
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      { key: "primaryKpis", label: "Primary KPI Cards" },
                      { key: "secondaryStrip", label: "Secondary Compact Strip" },
                      { key: "charts", label: "Analytics Charts" },
                      { key: "recentLeads", label: "Recent Travel Enquiries" },
                      { key: "salesPerformance", label: "Consultant Leaderboard" },
                      { key: "recentActivities", label: "Recent Desk Activity" },
                    ] as const
                  ).map((w) => (
                    <div
                      key={w.key}
                      className="flex items-center justify-between p-3 rounded-xl bg-background/40 border border-border/50 text-xs"
                    >
                      <span className="font-medium">{w.label}</span>
                      <Switch
                        disabled={!isAdmin}
                        checked={draftGlobal.dashboardWidgets[w.key]}
                        onCheckedChange={(checked) =>
                          setDraftGlobal({
                            ...draftGlobal,
                            dashboardWidgets: {
                              ...draftGlobal.dashboardWidgets,
                              [w.key]: checked,
                            },
                          })
                        }
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            {/* 3. NAVIGATION & LABELS */}
            <TabsContent value="navigation" className="space-y-4 outline-none">
              <Card className="glass-panel border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Custom Button Labels &amp; Headings</CardTitle>
                  <CardDescription className="text-xs">
                    {isAdmin
                      ? "Rename key action buttons and portal headings."
                      : "Only Admin users can modify global portal labels."}
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Add Enquiry Button Text</Label>
                    <Input
                      disabled={!isAdmin}
                      value={draftGlobal.labels.addEnquiryButton}
                      onChange={(e) =>
                        setDraftGlobal({
                          ...draftGlobal,
                          labels: { ...draftGlobal.labels, addEnquiryButton: e.target.value },
                        })
                      }
                      className="bg-background/60 h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">How It Works Label</Label>
                    <Input
                      disabled={!isAdmin}
                      value={draftGlobal.labels.howItWorksButton}
                      onChange={(e) =>
                        setDraftGlobal({
                          ...draftGlobal,
                          labels: { ...draftGlobal.labels, howItWorksButton: e.target.value },
                        })
                      }
                      className="bg-background/60 h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Dashboard Heading</Label>
                    <Input
                      disabled={!isAdmin}
                      value={draftGlobal.labels.dashboardTitle}
                      onChange={(e) =>
                        setDraftGlobal({
                          ...draftGlobal,
                          labels: { ...draftGlobal.labels, dashboardTitle: e.target.value },
                        })
                      }
                      className="bg-background/60 h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Sidebar Brand Subtitle</Label>
                    <Input
                      disabled={!isAdmin}
                      value={draftGlobal.labels.sidebarSubtitle}
                      onChange={(e) =>
                        setDraftGlobal({
                          ...draftGlobal,
                          labels: { ...draftGlobal.labels, sidebarSubtitle: e.target.value },
                        })
                      }
                      className="bg-background/60 h-9 text-xs"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-panel border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Navigation Visibility</CardTitle>
                  <CardDescription className="text-xs">
                    Enable or disable optional sidebar pages globally (Admin only).
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {MODULE_LABELS.map((mod) => (
                    <div
                      key={mod.key}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-background/40 border border-border/50 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{mod.label}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{mod.desc}</p>
                      </div>
                      <Switch
                        disabled={!isAdmin}
                        checked={draftGlobal.enabledModules[mod.key]}
                        onCheckedChange={(checked) =>
                          setDraftGlobal({
                            ...draftGlobal,
                            enabledModules: {
                              ...draftGlobal.enabledModules,
                              [mod.key]: checked,
                            },
                          })
                        }
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            {/* 4. FEATURES */}
            <TabsContent value="features" className="space-y-4 outline-none">
              <Card className="glass-panel border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    Application Features &amp; Access
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-background/40 border border-border/50">
                    <div>
                      <p className="text-xs font-semibold">Enable &ldquo;How It Works&rdquo; User Guide</p>
                      <p className="text-[11px] text-muted-foreground">
                        Show or hide the interactive training guide across sidebar, navbar &amp; route access.
                      </p>
                    </div>
                    <Switch
                      disabled={!isAdmin}
                      checked={draftGlobal.enableHowItWorks}
                      onCheckedChange={(checked) =>
                        setDraftGlobal({ ...draftGlobal, enableHowItWorks: checked })
                      }
                    />
                  </div>

                  <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/20 text-xs space-y-1.5">
                    <div className="flex items-center gap-2 font-semibold text-primary">
                      <Shield className="w-4 h-4" />
                      Role-Based Customization Scope
                    </div>
                    <p className="text-muted-foreground leading-relaxed">
                      <strong>All Roles</strong> (Admin, Sales Manager, Sales Executive) can customize and
                      save their own personal theme mode, colors, typography, radius, density, and sidebar
                      default mode. Only <strong>Admin</strong> users can alter global navigation items,
                      button labels, dashboard widgets, and the How It Works guide.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right: Live Preview */}
        <div className="xl:col-span-5">
          <LiveCustomizationPreview prefs={draftPrefs} globalUi={draftGlobal} />
        </div>
      </div>
    </div>
  );
}
