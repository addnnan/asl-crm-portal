export type ThemeMode = "dark" | "light" | "system";
export type SidebarMode = "expanded" | "compact";
export type FontFamilyOption =
  | "Inter"
  | "Plus Jakarta Sans"
  | "Poppins"
  | "DM Sans"
  | "System UI";
export type FontSizeOption = "sm" | "md" | "lg";
export type HeadingScaleOption = "compact" | "default" | "large";
export type ButtonStyleOption = "default" | "rounded" | "pill" | "sharp";
export type UiDensityOption = "compact" | "comfortable" | "spacious";

export interface UserAppearancePrefs {
  themeMode: ThemeMode;
  sidebarMode: SidebarMode;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  buttonColor: string;
  buttonHoverColor: string;
  buttonTextColor: string;
  sidebarBgColor: string;
  sidebarTextColor: string;
  headerBgColor: string;
  headerTextColor: string;
  fontFamily: FontFamilyOption;
  fontSize: FontSizeOption;
  headingScale: HeadingScaleOption;
  borderRadius: number; // px, default 8
  buttonStyle: ButtonStyleOption;
  density: UiDensityOption;
}

export interface DashboardWidgetsConfig {
  primaryKpis: boolean;
  secondaryStrip: boolean;
  charts: boolean;
  recentLeads: boolean;
  salesPerformance: boolean;
  recentActivities: boolean;
}

export interface EnabledModulesConfig {
  customers: boolean;
  pipeline: boolean;
  inbox: boolean;
  tasks: boolean;
  packages: boolean;
  itineraries: boolean;
  quotations: boolean;
  bookings: boolean;
  vouchers: boolean;
  invoices: boolean;
  suppliers: boolean;
  campaigns: boolean;
  reports: boolean;
  auditLog: boolean;
}

export interface GlobalUiCustomization {
  labels: {
    addEnquiryButton: string;
    howItWorksButton: string;
    dashboardTitle: string;
    sidebarSubtitle: string;
  };
  elements: {
    showTooltips: boolean;
    showBreadcrumbs: boolean;
    showHelpText: boolean;
    showSidebarBadges: boolean;
  };
  enableHowItWorks: boolean;
  dashboardWidgets: DashboardWidgetsConfig;
  enabledModules: EnabledModulesConfig;
}

export const DEFAULT_USER_APPEARANCE: UserAppearancePrefs = {
  themeMode: "dark",
  sidebarMode: "expanded",
  primaryColor: "",
  secondaryColor: "",
  accentColor: "",
  buttonColor: "",
  buttonHoverColor: "",
  buttonTextColor: "",
  sidebarBgColor: "",
  sidebarTextColor: "",
  headerBgColor: "",
  headerTextColor: "",
  fontFamily: "Inter",
  fontSize: "md",
  headingScale: "default",
  borderRadius: 8,
  buttonStyle: "default",
  density: "comfortable",
};

export const DEFAULT_GLOBAL_UI_CUSTOMIZATION: GlobalUiCustomization = {
  labels: {
    addEnquiryButton: "Add Enquiry",
    howItWorksButton: "How It Works",
    dashboardTitle: "Travel CRM Dashboard",
    sidebarSubtitle: "Tour & Travel OPS",
  },
  elements: {
    showTooltips: true,
    showBreadcrumbs: false,
    showHelpText: true,
    showSidebarBadges: true,
  },
  enableHowItWorks: true,
  dashboardWidgets: {
    primaryKpis: true,
    secondaryStrip: true,
    charts: true,
    recentLeads: true,
    salesPerformance: true,
    recentActivities: true,
  },
  enabledModules: {
    customers: true,
    pipeline: true,
    inbox: true,
    tasks: true,
    packages: true,
    itineraries: true,
    quotations: true,
    bookings: true,
    vouchers: true,
    invoices: true,
    suppliers: true,
    campaigns: true,
    reports: true,
    auditLog: true,
  },
};
