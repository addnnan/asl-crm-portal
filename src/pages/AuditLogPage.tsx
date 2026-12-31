import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Download, History, Search, ShieldCheck } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import { AuditLogEntityType } from "@/types/crm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataPagination } from "@/components/common/DataPagination";
import { TableSkeleton } from "@/components/common/Skeletons";
import { EmptyState } from "@/components/common/EmptyState";
import { useToast } from "@/hooks/use-toast";

const ENTITY_OPTIONS: Array<{ value: AuditLogEntityType | "all"; label: string }> = [
  { value: "all", label: "All Modules" },
  { value: "lead", label: "Enquiries (Leads)" },
  { value: "customer", label: "Customers" },
  { value: "itinerary", label: "Itineraries" },
  { value: "quotation", label: "Quotations" },
  { value: "booking", label: "Bookings" },
  { value: "voucher", label: "Vouchers" },
  { value: "invoice", label: "Invoices" },
  { value: "payment", label: "Payments" },
  { value: "supplier", label: "Hotels & Suppliers" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "settings", label: "Settings" },
];

export default function AuditLogPage() {
  const { auditLogs } = useCrm();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(250);

  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      if (entityFilter !== "all" && entry.entityType !== entityFilter) return false;
      if (
        q &&
        !entry.entityLabel.toLowerCase().includes(q) &&
        !entry.action.toLowerCase().includes(q) &&
        !entry.details.toLowerCase().includes(q) &&
        !entry.actor.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [auditLogs, search, entityFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleExport = async () => {
    const { exportRowsToCsv } = await import("@/utils/pdfExport");
    exportRowsToCsv(
      ["Timestamp", "Module", "Record", "Action", "Details", "Actor", "Role"],
      filtered.map((a) => [
        a.timestamp,
        a.entityType,
        a.entityLabel,
        a.action,
        a.details,
        a.actor,
        a.actorRole,
      ]),
      "asl-crm-audit-trail.csv",
    );
    toast({ title: `Exported ${filtered.length} audit entries` });
  };

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">System Audit Trail</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Database change history for enquiries, customers, itineraries, quotations, bookings, vouchers, invoices & payments.
          </p>
        </div>

        <Button variant="outline" onClick={handleExport} className="bg-card border-border/60">
          <Download className="w-4 h-4 mr-2" />
          Export Audit CSV
        </Button>
      </div>

      <div className="bg-card border border-border/60 rounded-xl shadow-xl overflow-hidden">
        <div className="p-4 border-b border-border/50 bg-muted/20 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search action, record, actor, details..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 bg-background/60 border-border/60 h-9"
            />
          </div>

          <Select
            value={entityFilter}
            onValueChange={(v) => {
              setEntityFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[190px] bg-background/60 border-border/60 h-9 text-xs">
              <SelectValue placeholder="Filter by module" />
            </SelectTrigger>
            <SelectContent>
              {ENTITY_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <TableSkeleton rows={6} />
          ) : paginated.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={History}
                title="No audit events match your filter"
                description="Actions across leads, quotes, bookings, and invoices are logged here automatically."
              />
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-4 py-3.5 font-medium">When</th>
                  <th className="px-4 py-3.5 font-medium">Module</th>
                  <th className="px-4 py-3.5 font-medium">Action & Record</th>
                  <th className="px-4 py-3.5 font-medium">Change Details</th>
                  <th className="px-4 py-3.5 font-medium">Performed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {paginated.map((entry) => (
                  <tr key={entry.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground whitespace-nowrap">
                      <p className="text-foreground">
                        {formatDistanceToNow(new Date(entry.timestamp), { addSuffix: true })}
                      </p>
                      <p className="text-[10px]">{entry.timestamp.slice(0, 16).replace("T", " ")}</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <Badge variant="outline" className="uppercase text-[10px] font-mono">
                        {entry.entityType}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-foreground text-xs">{entry.action}</p>
                      <p className="text-xs text-primary font-mono">{entry.entityLabel}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground max-w-md">
                      {entry.details}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs">
                      <div className="flex items-center gap-1.5 font-medium text-foreground">
                        <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                        {entry.actor}
                      </div>
                      <p className="text-[11px] text-muted-foreground">{entry.actorRole}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {!isLoading && filtered.length > 0 && (
          <DataPagination
            currentPage={page}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setPage(1);
            }}
            itemLabel="audit records"
          />
        )}
      </div>
    </div>
  );
}
