import { useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  LogOut,
  MessageSquare,
  Moon,
  Plus,
  Settings,
  Shield,
  Sun,
  User as UserIcon,
} from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/context/AuthContext";
import { useCrm } from "@/context/CrmContext";
import { useTheme } from "@/context/ThemeContext";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getInitials } from "@/utils/crmHelpers";
import { RoleBadge } from "@/components/common/StatusBadge";
import { UserRole } from "@/types/crm";
import { useToast } from "@/hooks/use-toast";

const PAGE_TITLES: Record<string, string> = {
  "/": "Travel Agency Dashboard",
  "/leads": "Travel Enquiries",
  "/customers": "Customer Database",
  "/pipeline": "Enquiry Pipeline",
  "/inbox": "Traveller Inbox & WhatsApp",
  "/tasks": "Follow-ups & Reminders",
  "/packages": "Tour Packages",
  "/itineraries": "AI Itinerary Builder",
  "/quotations": "Quotations & Costing",
  "/bookings": "Bookings & Operations",
  "/vouchers": "Voucher Generator",
  "/invoices": "Invoices & Billing",
  "/suppliers": "Hotels & Suppliers",
  "/campaigns": "Campaigns & Lead Sources",
  "/team": "Travel Consultants & Team",
  "/reports": "Reports & Analytics",
  "/audit-log": "System Audit Trail",
  "/settings": "CRM Settings",
};

export function TopNavbar({ onQuickAddLead }: { onQuickAddLead: () => void }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout, switchRoleDemo } = useAuth();
  const { tasks, conversations, getLeadById } = useCrm();
  const { theme, toggleTheme, sidebarMode, globalUi } = useTheme();
  const { toast } = useToast();

  const pageTitle = pathname.startsWith("/leads/")
    ? "Travel Enquiry Profile"
    : PAGE_TITLES[pathname] || "ClearSight Travel CRM";

  const overdueTasks = tasks.filter(
    (t) => !t.completed && new Date(t.dueDate).getTime() < Date.now(),
  );
  const unreadConvs = conversations.filter((c) => c.unreadCount > 0);
  const totalAlerts = overdueTasks.length + unreadConvs.length;

  const handleRoleSwitch = (role: UserRole) => {
    switchRoleDemo(role);
    toast({
      title: `Switched view to ${role}`,
      description: "Navigation and permissions updated for frontend simulation.",
    });
  };

  return (
    <header className="h-16 border-b border-border/50 bg-[var(--header-bg,hsl(var(--background)/0.8))] text-[var(--header-fg,hsl(var(--foreground)))] backdrop-blur-md sticky top-0 z-20 px-4 md:px-6 flex items-center justify-between gap-4 transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <Tooltip>
          <TooltipTrigger asChild>
            <SidebarTrigger className="text-muted-foreground hover:text-foreground h-9 w-9" />
          </TooltipTrigger>
          <TooltipContent>
            {sidebarMode === "expanded"
              ? "Switch to Compact Sidebar (Ctrl+B)"
              : "Switch to Full Width Sidebar (Ctrl+B)"}
          </TooltipContent>
        </Tooltip>
        <div className="h-5 w-px bg-border/60 hidden sm:block" />
        <div className="min-w-0">
          <h2 className="text-sm font-semibold truncate">{pageTitle}</h2>
          <p className="crm-help-text text-[11px] opacity-75 hidden md:block">
            Holiday enquiries, itineraries, quotations & confirmed travel bookings
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          size="sm"
          onClick={onQuickAddLead}
          className="shadow-md shadow-primary/20 hover:shadow-primary/30 h-9"
        >
          <Plus className="w-4 h-4 sm:mr-1.5" />
          <span className="hidden sm:inline">{globalUi.labels.addEnquiryButton || "Add Enquiry"}</span>
        </Button>

        {globalUi.enableHowItWorks && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/how-it-works")}
                className="h-9 bg-card/70 border-border/60"
              >
                <BookOpen className="w-4 h-4 sm:mr-1.5 text-primary" />
                <span className="hidden lg:inline text-xs">
                  {globalUi.labels.howItWorksButton || "How It Works"}
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Open Interactive CRM User Guide</TooltipContent>
          </Tooltip>
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              className="h-9 w-9 bg-card/70 border-border/60"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          </TooltipContent>
        </Tooltip>

        {/* Notifications Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="relative h-9 w-9 bg-card/70 border-border/60"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4 text-muted-foreground" />
              {totalAlerts > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-mono font-bold flex items-center justify-center">
                  {totalAlerts}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0 bg-card border-border/60">
            <div className="px-4 py-3 border-b border-border/50 flex items-center justify-between">
              <span className="text-sm font-semibold">Notifications</span>
              <span className="text-xs text-muted-foreground font-mono">{totalAlerts} active</span>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-border/40">
              {overdueTasks.slice(0, 3).map((task) => {
                const lead = getLeadById(task.leadId);
                return (
                  <button
                    key={task.id}
                    onClick={() => navigate("/tasks")}
                    className="w-full text-left px-4 py-3 hover:bg-muted/30 transition-colors flex items-start gap-3"
                  >
                    <Clock className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{task.title}</p>
                      <p className="text-[11px] text-red-400 mt-0.5">
                        Overdue {lead ? `• ${lead.name}` : ""}
                      </p>
                    </div>
                  </button>
                );
              })}

              {unreadConvs.slice(0, 3).map((conv) => {
                const lead = getLeadById(conv.leadId);
                return (
                  <button
                    key={conv.id}
                    onClick={() => navigate("/inbox")}
                    className="w-full text-left px-4 py-3 hover:bg-muted/30 transition-colors flex items-start gap-3"
                  >
                    <MessageSquare className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">
                        {lead?.name || "Customer"} ({conv.channel})
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {conv.unreadCount} unread message{conv.unreadCount > 1 ? "s" : ""}
                      </p>
                    </div>
                  </button>
                );
              })}

              {totalAlerts === 0 && (
                <div className="py-8 text-center text-muted-foreground text-xs">
                  <CheckCircle2 className="w-6 h-6 mx-auto mb-2 text-emerald-500/50" />
                  All caught up! No overdue alerts.
                </div>
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* User Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="h-9 pl-2 pr-2.5 bg-card/70 border-border/60 gap-2"
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border ${
                  user?.avatarColor || "bg-primary/20 text-primary border-primary/30"
                }`}
              >
                {getInitials(user?.name || "EV")}
              </div>
              <span className="text-xs font-medium hidden md:inline max-w-[110px] truncate">
                {user?.name || "Elena Vance"}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64 bg-card border-border/60">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold leading-none">{user?.name}</p>
                  {user?.role && <RoleBadge role={user.role} />}
                </div>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate("/settings")} className="cursor-pointer">
              <UserIcon className="w-4 h-4 mr-2 text-muted-foreground" />
              Profile Settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/settings")} className="cursor-pointer">
              <Settings className="w-4 h-4 mr-2 text-muted-foreground" />
              CRM Preferences
            </DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="cursor-pointer">
                <Shield className="w-4 h-4 mr-2 text-muted-foreground" />
                Simulate Role
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="bg-card border-border/60">
                {(["Admin", "Sales Manager", "Sales Executive"] as UserRole[]).map((role) => (
                  <DropdownMenuItem
                    key={role}
                    onClick={() => handleRoleSwitch(role)}
                    className="cursor-pointer justify-between"
                  >
                    <span>{role}</span>
                    {user?.role === role && (
                      <span className="w-1.5 h-1.5 rounded-full bg-primary ml-2" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                logout();
                navigate("/login");
              }}
              className="cursor-pointer text-red-400 focus:text-red-400"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Log Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
