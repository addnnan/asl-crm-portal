import { Badge } from "@/components/ui/badge";
import {
  BookingStatus,
  CampaignStatus,
  LeadPriority,
  LeadSource,
  LeadStatus,
  PaymentStatus,
  QuotationStatus,
  TripType,
  UserRole,
} from "@/types/crm";
import { getStageMeta } from "@/utils/crmHelpers";
import { Facebook, Globe, MessageCircle, PenLine } from "lucide-react";

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  const meta = getStageMeta(status);
  return (
    <Badge variant="outline" className={`${meta.badgeClass} font-medium whitespace-nowrap`}>
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${meta.dotClass}`} />
      {meta.label}
    </Badge>
  );
}

export function SourceBadge({ source }: { source: LeadSource }) {
  switch (source) {
    case "Facebook Lead Ads":
      return (
        <Badge
          variant="outline"
          className="bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25 gap-1.5 whitespace-nowrap"
        >
          <Facebook className="w-3 h-3" />
          Facebook Ads
        </Badge>
      );
    case "WhatsApp Business":
      return (
        <Badge
          variant="outline"
          className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 gap-1.5 whitespace-nowrap"
        >
          <MessageCircle className="w-3 h-3" />
          WhatsApp
        </Badge>
      );
    case "Website Form":
      return (
        <Badge
          variant="outline"
          className="bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/25 gap-1.5 whitespace-nowrap"
        >
          <Globe className="w-3 h-3" />
          Website
        </Badge>
      );
    case "Manual Entry":
      return (
        <Badge
          variant="outline"
          className="bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/25 gap-1.5 whitespace-nowrap"
        >
          <PenLine className="w-3 h-3" />
          Manual
        </Badge>
      );
  }
}

export function TripTypeBadge({ tripType }: { tripType: TripType }) {
  const styles: Record<TripType, string> = {
    Family: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/25",
    Honeymoon: "bg-pink-500/10 text-pink-700 dark:text-pink-300 border-pink-500/25",
    Solo: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25",
    Group: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
    Corporate: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25",
  };
  return (
    <Badge variant="outline" className={`${styles[tripType]} text-[11px] whitespace-nowrap`}>
      {tripType}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: LeadPriority }) {
  switch (priority) {
    case "high":
      return (
        <Badge
          variant="outline"
          className="bg-red-500/10 text-red-400 border-red-500/20 uppercase text-[10px] tracking-wider font-semibold"
        >
          High
        </Badge>
      );
    case "medium":
      return (
        <Badge
          variant="outline"
          className="bg-amber-500/10 text-amber-400 border-amber-500/20 uppercase text-[10px] tracking-wider font-semibold"
        >
          Medium
        </Badge>
      );
    case "low":
      return (
        <Badge
          variant="outline"
          className="bg-zinc-500/10 text-zinc-400 border-zinc-500/20 uppercase text-[10px] tracking-wider font-semibold"
        >
          Low
        </Badge>
      );
  }
}

export function QuotationStatusBadge({ status }: { status: QuotationStatus }) {
  const styles: Record<QuotationStatus, string> = {
    Draft: "bg-zinc-500/10 text-zinc-300 border-zinc-500/25",
    Sent: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    Revised: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    Accepted: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    Expired: "bg-red-500/10 text-red-400 border-red-500/20",
  };
  return (
    <Badge variant="outline" className={`${styles[status]} whitespace-nowrap`}>
      {status}
    </Badge>
  );
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const styles: Record<BookingStatus, string> = {
    Confirmed: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    "Vouchers Issued": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    "In Progress": "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
    Completed: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    Cancelled: "bg-red-500/10 text-red-400 border-red-500/20",
  };
  return (
    <Badge variant="outline" className={`${styles[status]} whitespace-nowrap`}>
      {status}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const styles: Record<PaymentStatus, string> = {
    Pending: "bg-red-500/10 text-red-400 border-red-500/20",
    Partial: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    Paid: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    Refunded: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
  };
  return (
    <Badge variant="outline" className={`${styles[status]} whitespace-nowrap`}>
      {status}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  switch (role) {
    case "Admin":
      return (
        <Badge variant="outline" className="bg-primary/15 text-primary border-primary/30">
          Admin
        </Badge>
      );
    case "Sales Manager":
      return (
        <Badge variant="outline" className="bg-purple-500/10 text-purple-400 border-purple-500/20">
          Sales Manager
        </Badge>
      );
    case "Sales Executive":
      return (
        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
          Sales Executive
        </Badge>
      );
    case "Operations":
      return (
        <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/20">
          Operations
        </Badge>
      );
  }
}

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  switch (status) {
    case "Active":
      return (
        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
          Active
        </Badge>
      );
    case "Paused":
      return (
        <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/20">
          Paused
        </Badge>
      );
    case "Completed":
      return (
        <Badge variant="outline" className="bg-zinc-500/10 text-zinc-400 border-zinc-500/20">
          Completed
        </Badge>
      );
  }
}

export function LeadScoreBadge({ score }: { score: number }) {
  const colorClass =
    score >= 80
      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
      : score >= 60
        ? "bg-blue-500/10 text-blue-400 border-blue-500/25"
        : "bg-zinc-500/10 text-zinc-400 border-zinc-500/25";

  return (
    <Badge variant="outline" className={`${colorClass} font-mono text-xs`}>
      {score}/100
    </Badge>
  );
}
