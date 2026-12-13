import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  CheckSquare,
  Compass,
  Contact,
  FileCheck2,
  FileText,
  History,
  Inbox,
  Kanban,
  LayoutDashboard,
  Megaphone,
  Plane,
  Receipt,
  Settings,
  UserCheck,
  Users,
  Wand2,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useCrm } from "@/context/CrmContext";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { EnabledModulesConfig } from "@/types/customization";
import { getInitials } from "@/utils/crmHelpers";

interface NavItem {
  title: string;
  href: string;
  icon: typeof LayoutDashboard;
  badge?: number;
  badgeTone?: "primary" | "destructive";
  featureKey?: keyof EnabledModulesConfig | "howItWorks";
}

export function AppSidebar() {
  const { pathname } = useLocation();
  const { conversations, tasks, quotations, bookings, invoices, settings } = useCrm();
  const { user } = useAuth();
  const { sidebarMode, globalUi } = useTheme();
  const { isMobile } = useSidebar();
  const [isHovered, setIsHovered] = useState(false);

  const isVisualCompact = sidebarMode === "compact" && !isHovered && !isMobile;

  const unreadMessages = conversations.reduce((sum, c) => sum + c.unreadCount, 0);
  const overdueTasks = tasks.filter(
    (t) => !t.completed && new Date(t.dueDate).getTime() < Date.now(),
  ).length;
  const activeQuotes = quotations.filter((q) => ["Sent", "Revised"].includes(q.status)).length;
  const confirmedBookings = bookings.filter((b) => b.bookingStatus !== "Cancelled").length;
  const unpaidInvoices = invoices.filter((i) => i.balanceDue > 0).length;

  const isEnabled = (key?: NavItem["featureKey"]) => {
    if (!key) return true;
    if (key === "howItWorks") return globalUi.enableHowItWorks;
    return globalUi.enabledModules[key];
  };

  const rawGroups: Array<{ label: string; items: NavItem[] }> = [
    {
      label: "Overview",
      items: [
        { title: "Dashboard", href: "/", icon: LayoutDashboard },
        { title: "Reports & Analytics", href: "/reports", icon: BarChart3, featureKey: "reports" },
        { title: "Audit Trail", href: "/audit-log", icon: History, featureKey: "auditLog" },
      ],
    },
    {
      label: "Enquiries & Customers",
      items: [
        { title: "Enquiries (Leads)", href: "/leads", icon: Users },
        { title: "Customer Database", href: "/customers", icon: Contact, featureKey: "customers" },
        { title: "Sales Pipeline", href: "/pipeline", icon: Kanban, featureKey: "pipeline" },
        {
          title: "Inbox & WhatsApp",
          href: "/inbox",
          icon: Inbox,
          featureKey: "inbox",
          badge: unreadMessages > 0 ? unreadMessages : undefined,
          badgeTone: "primary",
        },
        {
          title: "Follow-ups",
          href: "/tasks",
          icon: CheckSquare,
          featureKey: "tasks",
          badge: overdueTasks > 0 ? overdueTasks : undefined,
          badgeTone: "destructive",
        },
      ],
    },
    {
      label: "Travel Operations",
      items: [
        { title: "Tour Packages", href: "/packages", icon: Compass, featureKey: "packages" },
        { title: "AI Itinerary Builder", href: "/itineraries", icon: Wand2, featureKey: "itineraries" },
        {
          title: "Quotations & Costing",
          href: "/quotations",
          icon: FileText,
          featureKey: "quotations",
          badge: activeQuotes > 0 ? activeQuotes : undefined,
          badgeTone: "primary",
        },
        {
          title: "Bookings & Ops",
          href: "/bookings",
          icon: Briefcase,
          featureKey: "bookings",
          badge: confirmedBookings > 0 ? confirmedBookings : undefined,
          badgeTone: "primary",
        },
        { title: "Voucher Generator", href: "/vouchers", icon: FileCheck2, featureKey: "vouchers" },
        {
          title: "Invoices & Billing",
          href: "/invoices",
          icon: Receipt,
          featureKey: "invoices",
          badge: unpaidInvoices > 0 ? unpaidInvoices : undefined,
          badgeTone: "primary",
        },
        { title: "Hotels & Suppliers", href: "/suppliers", icon: Building2, featureKey: "suppliers" },
      ],
    },
    {
      label: "Growth & Team",
      items: [
        { title: "Campaigns & Sources", href: "/campaigns", icon: Megaphone, featureKey: "campaigns" },
        { title: "Team Management", href: "/team", icon: UserCheck },
      ],
    },
    {
      label: "Configuration & Guide",
      items: [
        { title: "Settings", href: "/settings", icon: Settings },
        {
          title: globalUi.labels.howItWorksButton || "How It Works",
          href: "/how-it-works",
          icon: BookOpen,
          featureKey: "howItWorks",
        },
      ],
    },
  ];

  const groups: Array<{ label: string; items: NavItem[] }> = rawGroups
    .map((g) => ({ ...g, items: g.items.filter((it) => isEnabled(it.featureKey)) }))
    .filter((g) => g.items.length > 0);

  return (
    <Sidebar
      collapsible="icon"
      expandOnHover={sidebarMode === "compact"}
      onHoverChange={setIsHovered}
      className="border-r border-border/50 bg-sidebar-background"
    >
      <SidebarHeader
        className={`h-16 flex items-center justify-center border-b border-border/50 p-0 transition-all duration-200 ${
          isVisualCompact ? "px-3" : "px-4"
        }`}
      >
        <NavLink
          to="/"
          className={`flex items-center w-full transition-all duration-200 ${
            isVisualCompact ? "justify-center gap-0" : "gap-2.5"
          }`}
        >
          <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
            <Plane className="w-4 h-4" />
          </div>
          {!isVisualCompact && (
            <div className="flex flex-col leading-none min-w-0 animate-in fade-in duration-150">
              <span className="font-bold text-base text-foreground tracking-tight truncate">
                {settings.workspaceName || "Travel"}
              </span>
              <span className="text-[10px] uppercase tracking-widest text-primary font-semibold mt-1 truncate">
                {globalUi.labels.sidebarSubtitle || "Tour & Travel OPS"}
              </span>
            </div>
          )}
        </NavLink>
      </SidebarHeader>

      <SidebarContent className="py-2 gap-1">
        {groups.map((group, idx) => (
          <SidebarGroup key={group.label} className="p-0 px-3 py-1.5">
            {isVisualCompact ? (
              idx > 0 && <div className="h-px bg-border/50 mx-1.5 mb-2" />
            ) : (
              <SidebarGroupLabel className="h-6 px-3 mb-1 text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                {group.label}
              </SidebarGroupLabel>
            )}

            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {group.items.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);

                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        className={`w-full rounded-lg transition-all duration-200 ${
                          isVisualCompact ? "h-10 px-0 justify-center" : "h-9 px-3 py-2"
                        } ${
                          isActive
                            ? "bg-primary/10 text-primary font-medium hover:bg-primary/15 data-[active=true]:bg-primary/10 data-[active=true]:text-primary"
                            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        }`}
                      >
                        <NavLink
                          to={item.href}
                          title={isVisualCompact ? item.title : undefined}
                          className={`flex items-center w-full relative ${
                            isVisualCompact ? "justify-center" : "justify-between"
                          }`}
                        >
                          <span
                            className={`flex items-center min-w-0 ${
                              isVisualCompact ? "justify-center" : "gap-3"
                            }`}
                          >
                            <item.icon
                              className={`w-4 h-4 shrink-0 ${
                                isActive ? "text-primary" : "text-muted-foreground"
                              }`}
                            />
                            {!isVisualCompact && (
                              <span className="truncate">{item.title}</span>
                            )}
                          </span>

                          {globalUi.elements.showSidebarBadges &&
                            item.badge !== undefined &&
                            !isVisualCompact && (
                            <span
                              className={`ml-2 px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded-full shrink-0 ${
                                item.badgeTone === "destructive"
                                  ? "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/25"
                                  : "bg-primary/15 text-primary border border-primary/25"
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}

                          {globalUi.elements.showSidebarBadges &&
                            item.badge !== undefined &&
                            isVisualCompact && (
                            <span
                              className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
                                item.badgeTone === "destructive" ? "bg-red-500" : "bg-primary"
                              }`}
                            />
                          )}
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-3 border-t border-border/50">
        {isVisualCompact ? (
          <div
            className="h-10 rounded-lg bg-muted/40 border border-border/50 flex items-center justify-center relative"
            title={`Active Role: ${user?.role || "Admin"}`}
          >
            <span className="text-xs font-bold text-foreground">
              {getInitials(user?.name || "EV")}
            </span>
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500" />
          </div>
        ) : (
          <div className="rounded-lg bg-muted/30 border border-border/50 px-3 py-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                Active Role
              </p>
              <p className="text-xs font-semibold text-foreground truncate mt-0.5">
                {user?.role || "Admin"}
              </p>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="LocalStorage Synced" />
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
