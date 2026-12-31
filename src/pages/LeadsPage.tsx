import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Download,
  Edit,
  Eye,
  FileText,
  FilterX,
  MapPin,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useAuth } from "@/context/AuthContext";
import { Lead, LeadStatus } from "@/types/crm";
import {
  TRIP_TYPES,
  exportLeadsToCsv,
  formatCurrency,
  formatPax,
  getInitials,
} from "@/utils/crmHelpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LeadStatusBadge,
  PriorityBadge,
  SourceBadge,
  TripTypeBadge,
} from "@/components/common/StatusBadge";
import { DataPagination } from "@/components/common/DataPagination";
import { DateRangePicker } from "@/components/common/DatePickers";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { TableSkeleton } from "@/components/common/Skeletons";
import { EmptyState } from "@/components/common/EmptyState";
import { LeadFormModal } from "@/components/leads/LeadFormModal";
import { QuotationFormModal } from "@/components/quotations/QuotationFormModal";
import { ConvertToBookingModal } from "@/components/leads/ConvertToBookingModal";
import { useToast } from "@/hooks/use-toast";

type SortKey =
  | "leadNumber"
  | "name"
  | "destination"
  | "travelStartDate"
  | "budget"
  | "priority"
  | "status"
  | "assignedTo"
  | "createdAt";

export default function LeadsPage() {
  const {
    leads,
    leadOptions,
    leadLoading,
    leadError,
    refreshLeads,
    settings,
    getMemberById,
    getMemberName,
    deleteLeads,
    bulkUpdateLeadStatus,
    bulkAssignLeads,
  } = useCrm();
  const { hasPermission } = useAuth();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [destinationFilter, setDestinationFilter] = useState<string>("all");
  const [tripTypeFilter, setTripTypeFilter] = useState<string>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(settings.defaultPageSize || 10);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<string>("");
  const [bulkAssignee, setBulkAssignee] = useState<string>("");
  const [isBulkAssigning, setIsBulkAssigning] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [quoteLead, setQuoteLead] = useState<Lead | null>(null);
  const [bookingLead, setBookingLead] = useState<Lead | null>(null);
  const [confirmDeleteIds, setConfirmDeleteIds] = useState<string[] | null>(null);

  const uniqueDestinations = useMemo(
    () => Array.from(new Set(leads.map((l) => l.destination))).sort(),
    [leads],
  );

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();

    return leads
      .filter((lead) => {
        if (q) {
          const matchesQuery =
            lead.name.toLowerCase().includes(q) ||
            lead.phone.toLowerCase().includes(q) ||
            lead.whatsapp.toLowerCase().includes(q) ||
            lead.email.toLowerCase().includes(q) ||
            lead.destination.toLowerCase().includes(q) ||
            lead.departureCity.toLowerCase().includes(q) ||
            `trv-${lead.leadNumber}`.includes(q) ||
            String(lead.leadNumber).includes(q);
          if (!matchesQuery) return false;
        }

        if (statusFilter !== "all" && lead.status !== statusFilter) return false;
        if (sourceFilter !== "all" && lead.source !== sourceFilter) return false;
        if (destinationFilter !== "all" && lead.destination !== destinationFilter) return false;
        if (tripTypeFilter !== "all" && lead.tripType !== tripTypeFilter) return false;

        if (assigneeFilter === "unassigned" && lead.assignedToId !== null) return false;
        if (
          assigneeFilter !== "all" &&
          assigneeFilter !== "unassigned" &&
          lead.assignedToId !== assigneeFilter
        ) {
          return false;
        }

        if (dateFrom && lead.travelStartDate < dateFrom) return false;
        if (dateTo && lead.travelStartDate > dateTo) return false;

        return true;
      })
      .sort((a, b) => {
        const dir = sortDir === "asc" ? 1 : -1;
        switch (sortKey) {
          case "leadNumber":
            return (a.leadNumber - b.leadNumber) * dir;
          case "name":
            return a.name.localeCompare(b.name) * dir;
          case "destination":
            return a.destination.localeCompare(b.destination) * dir;
          case "travelStartDate":
            return a.travelStartDate.localeCompare(b.travelStartDate) * dir;
          case "budget":
            return (a.budget - b.budget) * dir;
          case "priority": {
            const weight = { high: 3, medium: 2, low: 1 };
            return (weight[a.priority] - weight[b.priority]) * dir;
          }
          case "status":
            return a.status.localeCompare(b.status) * dir;
          case "assignedTo":
            return getMemberName(a.assignedToId).localeCompare(getMemberName(b.assignedToId)) * dir;
          case "createdAt":
          default:
            return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
        }
      });
  }, [
    leads,
    search,
    statusFilter,
    sourceFilter,
    destinationFilter,
    tripTypeFilter,
    assigneeFilter,
    dateFrom,
    dateTo,
    sortKey,
    sortDir,
    getMemberName,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedLeads = filteredLeads.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const pageIds = paginatedLeads.map((l) => l.id);
  const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="w-3.5 h-3.5 ml-1 opacity-40" />;
    return sortDir === "asc" ? (
      <ArrowUp className="w-3.5 h-3.5 ml-1 text-primary" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 ml-1 text-primary" />
    );
  };

  const toggleSelectAllOnPage = (checked: boolean) => {
    if (checked) {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    } else {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    }
  };

  const toggleRowSelection = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? [...prev, id] : prev.filter((item) => item !== id),
    );
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setSourceFilter("all");
    setDestinationFilter("all");
    setTripTypeFilter("all");
    setAssigneeFilter("all");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(search) ||
    statusFilter !== "all" ||
    sourceFilter !== "all" ||
    destinationFilter !== "all" ||
    tripTypeFilter !== "all" ||
    assigneeFilter !== "all" ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const handleBulkStatusApply = async () => {
    if (!bulkStatus || selectedIds.length === 0) return;
    try {
      await bulkUpdateLeadStatus(selectedIds, bulkStatus as LeadStatus);
    } catch (error) {
      toast({
        title: "Bulk status update failed",
        description: error instanceof Error ? error.message : "The selected leads were not updated.",
        variant: "destructive",
      });
      return;
    }
    toast({
      title: "Bulk status updated",
      description: `Updated ${selectedIds.length} enquiry record(s).`,
    });
    setBulkStatus("");
    setSelectedIds([]);
  };

  const handleBulkAssignApply = async () => {
    if (!bulkAssignee || selectedIds.length === 0 || isBulkAssigning) return;
    const targetId = bulkAssignee === "unassigned" ? null : bulkAssignee;
    setIsBulkAssigning(true);
    try {
      const assignedCount = await bulkAssignLeads(selectedIds, targetId);
      toast({
        title: "Enquiries reassigned",
        description: `Assigned ${assignedCount} enquiry record(s) to ${targetId ? getMemberName(targetId) : "Unassigned"}.`,
      });
      setBulkAssignee("");
      setSelectedIds([]);
    } catch (error) {
      toast({
        title: "Lead assignment failed",
        description: error instanceof Error ? error.message : "The selected leads were not assigned.",
        variant: "destructive",
      });
    } finally {
      setIsBulkAssigning(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDeleteIds) return;
    try {
      await deleteLeads(confirmDeleteIds);
      setSelectedIds((prev) => prev.filter((id) => !confirmDeleteIds.includes(id)));
      toast({
        title: "Enquiry archived",
        description: `${confirmDeleteIds.length} record(s) archived.`,
      });
      setConfirmDeleteIds(null);
    } catch (error) {
      toast({
        title: "Lead archive failed",
        description: error instanceof Error ? error.message : "The lead records were not archived.",
        variant: "destructive",
      });
    }
  };

  const handleExportCsv = () => {
    const targetLeads =
      selectedIds.length > 0
        ? filteredLeads.filter((l) => selectedIds.includes(l.id))
        : filteredLeads;
    exportLeadsToCsv(targetLeads, getMemberName);
    toast({
      title: "CSV exported",
      description: `Downloaded ${targetLeads.length} travel enquiry record(s).`,
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto flex flex-col gap-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Travel Enquiries</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage holiday enquiries across Kashmir, Ladakh, Goa, Dubai, and convert to bookings.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            onClick={handleExportCsv}
            className="bg-card border-border/60"
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV {selectedIds.length > 0 ? `(${selectedIds.length})` : ""}
          </Button>
          <Button
            onClick={() => {
              setEditingLead(null);
              setFormOpen(true);
            }}
            className="bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all font-medium"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Enquiry
          </Button>
        </div>
        {leadError && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            <span>{leadError}</span>
            <Button variant="outline" size="sm" onClick={() => void refreshLeads().catch(() => undefined)}>
              Retry
            </Button>
          </div>
        )}
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="sticky top-2 z-20 rounded-xl bg-card shadow-lg shadow-black/10">
          <div className="bg-primary/10 border border-primary/30 rounded-xl p-3.5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <span className="px-2 py-0.5 rounded bg-primary text-primary-foreground font-mono text-xs font-bold">
                {selectedIds.length}
              </span>
              <span>enquir{selectedIds.length > 1 ? "ies" : "y"} selected</span>
              <button
                onClick={() => setSelectedIds([])}
                className="text-xs text-muted-foreground hover:text-foreground underline ml-2"
              >
                Clear selection
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <Select value={bulkStatus} onValueChange={setBulkStatus}>
                  <SelectTrigger className="h-8 w-[160px] bg-background/80 text-xs">
                    <SelectValue placeholder="Change status..." />
                  </SelectTrigger>
                  <SelectContent>
                    {leadOptions.stages.map((stage) => (
                      <SelectItem key={stage.key} value={stage.key}>
                        {stage.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" variant="secondary" className="h-8 text-xs" onClick={handleBulkStatusApply} disabled={!bulkStatus}>
                  Apply
                </Button>
              </div>

              {hasPermission("assign_leads") && <div className="flex items-center gap-1.5">
                <Select value={bulkAssignee} onValueChange={setBulkAssignee} disabled={isBulkAssigning}>
                  <SelectTrigger className="h-8 w-[170px] bg-background/80 text-xs">
                    <SelectValue placeholder="Assign consultant..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {leadOptions.assignees.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-8 text-xs"
                  onClick={handleBulkAssignApply}
                  disabled={!bulkAssignee || isBulkAssigning}
                >
                  {isBulkAssigning ? "Assigning..." : "Assign"}
                </Button>
              </div>}

              {hasPermission("bulk_delete_leads") && (
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-8 text-xs"
                  onClick={() => setConfirmDeleteIds(selectedIds)}
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                  Delete
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Table Card */}
      <div className="bg-card border border-border/60 rounded-xl shadow-xl shadow-black/10 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-border/50 bg-muted/20 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div className="relative lg:col-span-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search customer, phone, WhatsApp, destination, city..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9 bg-background/60 border-border/60"
              />
            </div>

            <div className="lg:col-span-2">
              <Select
                value={destinationFilter}
                onValueChange={(val) => {
                  setDestinationFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="bg-background/60 border-border/60">
                  <SelectValue placeholder="All Destinations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Destinations</SelectItem>
                  {uniqueDestinations.map((dest) => (
                    <SelectItem key={dest} value={dest}>
                      {dest}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="lg:col-span-2">
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="bg-background/60 border-border/60">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {leadOptions.stages.map((s) => (
                    <SelectItem key={s.key} value={s.key}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="lg:col-span-2">
              <Select
                value={tripTypeFilter}
                onValueChange={(val) => {
                  setTripTypeFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="bg-background/60 border-border/60">
                  <SelectValue placeholder="All Trip Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Trip Types</SelectItem>
                  {TRIP_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="lg:col-span-2">
              <Select
                value={sourceFilter}
                onValueChange={(val) => {
                  setSourceFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="bg-background/60 border-border/60">
                  <SelectValue placeholder="All Sources" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  {leadOptions.sources.map((source) => (
                    <SelectItem key={source.id} value={source.label}>
                      {source.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span>Travel date range:</span>
                <DateRangePicker
                  from={dateFrom}
                  to={dateTo}
                  onChange={({ from, to }) => {
                    setDateFrom(from);
                    setDateTo(to);
                    setPage(1);
                  }}
                  placeholder="Select travel dates"
                  className="h-8"
                />
              </div>

              <Select
                value={assigneeFilter}
                onValueChange={(val) => {
                  setAssigneeFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-8 w-[170px] bg-background/60 border-border/60 text-xs">
                  <SelectValue placeholder="All Consultants" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Consultants</SelectItem>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {leadOptions.assignees.map((member) => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-8 text-xs text-muted-foreground hover:text-foreground"
              >
                <FilterX className="w-3.5 h-3.5 mr-1.5" />
                Clear Filters
              </Button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {leadLoading ? (
            <TableSkeleton rows={8} />
          ) : leadError ? (
            <div className="p-8 text-center text-sm text-muted-foreground" role="alert">
              Lead data could not be loaded. Use Retry above to try again.
            </div>
          ) : paginatedLeads.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Users}
                title={leads.length ? "No travel enquiries match your filters" : "No travel enquiries yet"}
                description={leads.length
                  ? "Try clearing or adjusting your destination, trip type, status, or travel dates."
                  : "Create a lead here or add one in Django Admin."}
                action={
                  hasActiveFilters ? (
                    <Button variant="outline" size="sm" onClick={resetFilters}>
                      Reset Filters
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold sticky top-0 backdrop-blur-md z-10">
                <tr>
                  <th className="pl-4 pr-2 py-3.5 w-10">
                    <Checkbox
                      checked={allOnPageSelected}
                      onCheckedChange={(checked) => toggleSelectAllOnPage(Boolean(checked))}
                      aria-label="Select all enquiries on page"
                    />
                  </th>
                  <th className="px-4 py-3.5 font-medium">Actions</th>
                  <th className="px-4 py-3.5 font-medium">
                    <button onClick={() => toggleSort("leadNumber")} className="inline-flex items-center hover:text-foreground">
                      ID {renderSortIcon("leadNumber")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-medium">
                    <button onClick={() => toggleSort("name")} className="inline-flex items-center hover:text-foreground">
                      Customer {renderSortIcon("name")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-medium">
                    <button onClick={() => toggleSort("destination")} className="inline-flex items-center hover:text-foreground">
                      Destination {renderSortIcon("destination")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-medium">
                    <button onClick={() => toggleSort("travelStartDate")} className="inline-flex items-center hover:text-foreground">
                      Travel Dates & Pax {renderSortIcon("travelStartDate")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-medium">
                    <button onClick={() => toggleSort("status")} className="inline-flex items-center hover:text-foreground">
                      Status {renderSortIcon("status")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-medium">
                    <button onClick={() => toggleSort("assignedTo")} className="inline-flex items-center hover:text-foreground">
                      Consultant {renderSortIcon("assignedTo")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-medium">
                    <button onClick={() => toggleSort("budget")} className="inline-flex items-center hover:text-foreground">
                      Budget {renderSortIcon("budget")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-medium">Source</th>
                  <th className="px-4 py-3.5 font-medium">
                    <button onClick={() => toggleSort("priority")} className="inline-flex items-center hover:text-foreground">
                      Priority {renderSortIcon("priority")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 font-medium">Trip & Hotel</th>
                  <th className="px-4 py-3.5 font-medium">Follow-up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {paginatedLeads.map((lead) => {
                  const assignee = getMemberById(lead.assignedToId);
                  const checked = selectedIds.includes(lead.id);

                  return (
                    <tr
                      key={lead.id}
                      className={`hover:bg-muted/20 transition-colors group ${
                        checked ? "bg-primary/5" : ""
                      }`}
                    >
                      <td className="pl-4 pr-2 py-3.5">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(val) => toggleRowSelection(lead.id, Boolean(val))}
                          aria-label={`Select ${lead.name}`}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                            >
                              Actions
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="w-48 bg-card border-border/60">
                            <DropdownMenuItem asChild className="cursor-pointer">
                              <Link to={`/leads/${lead.id}`} className="flex items-center">
                                <Eye className="w-3.5 h-3.5 mr-2" />
                                View Enquiry
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setEditingLead(lead);
                                setFormOpen(true);
                              }}
                              className="cursor-pointer"
                            >
                              <Edit className="w-3.5 h-3.5 mr-2" />
                              Edit Enquiry
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setQuoteLead(lead)}
                              className="cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5 mr-2 text-primary" />
                              Create Quotation
                            </DropdownMenuItem>
                            {lead.status !== "converted" && (
                              <DropdownMenuItem
                                onClick={() => setBookingLead(lead)}
                                className="cursor-pointer text-emerald-400 focus:text-emerald-400"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 mr-2" />
                                Convert to Booking
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            {hasPermission("bulk_delete_leads") && (
                              <DropdownMenuItem
                                onClick={() => setConfirmDeleteIds([lead.id])}
                                className="cursor-pointer text-red-400 focus:text-red-400"
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-2" />
                                Archive Enquiry
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                        <Link to={`/leads/${lead.id}`} className="hover:text-primary">
                          #TRV-{lead.leadNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <div>
                          <Link
                            to={`/leads/${lead.id}`}
                            className="font-medium text-foreground hover:text-primary transition-colors"
                          >
                            {lead.name}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted-foreground font-mono">
                            {lead.phone}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 font-medium text-foreground">
                          <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>{lead.destination}</span>
                        </div>
                        <p className="text-xs text-muted-foreground pl-5">From {lead.departureCity}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-mono text-xs text-foreground">
                          {lead.travelStartDate} &rarr; {lead.travelEndDate}
                        </p>
                        <p className="text-xs font-mono text-muted-foreground">
                          {formatPax(lead.adults, lead.children)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <LeadStatusBadge status={lead.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        {assignee ? (
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border ${assignee.avatarColor}`}
                            >
                              {getInitials(assignee.name)}
                            </span>
                            <span className="text-xs text-foreground">{assignee.name}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-emerald-400">
                        {formatCurrency(lead.budget, settings.currency)}
                      </td>
                      <td className="px-4 py-3.5">
                        <SourceBadge source={lead.source} />
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={lead.priority} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <TripTypeBadge tripType={lead.tripType} />
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{lead.hotelPreference}</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                        {lead.followUpDate || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {!leadLoading && !leadError && filteredLeads.length > 0 && (
          <DataPagination
            currentPage={currentPage}
            totalItems={filteredLeads.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            itemLabel="enquiries"
          />
        )}
      </div>

      <LeadFormModal
        open={formOpen}
        onOpenChange={(val) => {
          setFormOpen(val);
          if (!val) setEditingLead(null);
        }}
        lead={editingLead}
      />

      <QuotationFormModal
        open={Boolean(quoteLead)}
        onOpenChange={(val) => {
          if (!val) setQuoteLead(null);
        }}
        defaultLead={quoteLead}
      />

      <ConvertToBookingModal
        open={Boolean(bookingLead)}
        onOpenChange={(val) => {
          if (!val) setBookingLead(null);
        }}
        lead={bookingLead}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteIds)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteIds(null);
        }}
        title={`Delete ${confirmDeleteIds?.length || 0} travel enquir${
          (confirmDeleteIds?.length || 0) > 1 ? "ies" : "y"
        }?`}
        description="This archives the selected enquiry record(s)."
        confirmLabel="Delete Enquiry"
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
