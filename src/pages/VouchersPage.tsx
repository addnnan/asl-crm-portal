import React, { useMemo, useState } from "react";
import {
  BedDouble,
  Car,
  Compass,
  FileCheck2,
  Plus,
  Printer,
  Search,
  Trash2,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import { Voucher, VoucherType } from "@/types/crm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { DataPagination } from "@/components/common/DataPagination";
import { StatCardsSkeleton, TableSkeleton } from "@/components/common/Skeletons";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DatePicker } from "@/components/common/DatePickers";
import { useToast } from "@/hooks/use-toast";

const TYPE_STYLES: Record<VoucherType, string> = {
  Hotel: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25",
  Transport: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  Activity: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
};

export default function VouchersPage() {
  const { vouchers, bookings, settings, addVoucher, generateDefaultVouchersForBooking, deleteVoucher } =
    useCrm();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(260);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [createOpen, setCreateOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [formBookingId, setFormBookingId] = useState(bookings[0]?.id || "");
  const [formType, setFormType] = useState<VoucherType>("Hotel");
  const [formSupplier, setFormSupplier] = useState("");
  const [formConfNo, setFormConfNo] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formServiceDate, setFormServiceDate] = useState("");
  const [formEndDate, setFormEndDate] = useState("");
  const [formDetails, setFormDetails] = useState("");
  const [formInclusions, setFormInclusions] = useState("");
  const [formPickup, setFormPickup] = useState("Check-in: 14:00 hrs | Valid Photo ID Mandatory");
  const [formInstructions, setFormInstructions] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...vouchers]
      .filter((v) => {
        if (typeFilter !== "all" && v.type !== typeFilter) return false;
        if (
          q &&
          !v.voucherNumber.toLowerCase().includes(q) &&
          !v.bookingNumber.toLowerCase().includes(q) &&
          !v.customerName.toLowerCase().includes(q) &&
          !v.supplierName.toLowerCase().includes(q) &&
          !v.confirmationNumber.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime());
  }, [vouchers, search, typeFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openCreateModal = () => {
    const bk = bookings[0];
    if (bk) {
      setFormBookingId(bk.id);
      setFormSupplier(bk.hotelName);
      setFormConfNo(`CONF-${bk.bookingNumber.slice(-4)}`);
      setFormTitle(`${bk.packageTitle} — Service Voucher`);
      setFormServiceDate(bk.travelStartDate);
      setFormEndDate(bk.travelEndDate);
      setFormDetails(`${bk.adults} Adults${bk.children ? `, ${bk.children} Children` : ""} • ${bk.hotelPreference}`);
      setFormInclusions("Breakfast & Dinner (MAP) + Airport Transfers");
    }
    setFormType("Hotel");
    setCreateOpen(true);
  };

  const handleBookingPick = (bkId: string) => {
    setFormBookingId(bkId);
    const bk = bookings.find((b) => b.id === bkId);
    if (!bk) return;
    setFormSupplier(formType === "Hotel" ? bk.hotelName : bk.operations?.transportVendor || `${bk.destination} Partner`);
    setFormConfNo(bk.operations?.hotelConfirmationNo || `CONF-${bk.bookingNumber.slice(-4)}`);
    setFormTitle(`${bk.destination} — ${formType} Confirmation`);
    setFormServiceDate(bk.travelStartDate);
    setFormEndDate(bk.travelEndDate);
    setFormDetails(`${bk.adults}A${bk.children ? ` + ${bk.children}C` : ""} • ${bk.hotelPreference}`);
  };

  const handleCreateVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    const bk = bookings.find((b) => b.id === formBookingId);
    if (!bk || !formSupplier.trim()) return;
    const created = addVoucher({
      bookingId: bk.id,
      bookingNumber: bk.bookingNumber,
      type: formType,
      customerName: bk.customerName,
      customerPhone: bk.phone,
      destination: bk.destination,
      supplierName: formSupplier.trim(),
      confirmationNumber: formConfNo.trim() || `ASL-${Date.now().toString().slice(-5)}`,
      serviceDate: formServiceDate || bk.travelStartDate,
      endDate: formEndDate || bk.travelEndDate,
      title: formTitle.trim() || `${formType} Voucher`,
      details: formDetails.trim(),
      inclusionsOrMealPlan: formInclusions.trim(),
      pickupOrCheckInInfo: formPickup.trim(),
      emergencyContact: settings.company?.phone || "+91 22 4890 7200",
      specialInstructions: formInstructions.trim(),
    });
    toast({
      title: `Voucher ${created.voucherNumber} generated`,
      description: `Ready to print/download PDF for ${created.customerName}.`,
    });
    setCreateOpen(false);
  };

  const handlePrintPdf = async (v: Voucher) => {
    const { exportVoucherPdf } = await import("@/utils/pdfExport");
    exportVoucherPdf({
      voucher: v,
      company: settings.company,
      terms: settings.documentTemplates?.voucherTerms,
    });
  };

  const bookingsMissingVouchers = bookings.filter(
    (b) => b.bookingStatus !== "Cancelled" && !vouchers.some((v) => v.bookingId === b.id),
  );

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Voucher Generator</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Issue ASL-branded Hotel, Transport, and Activity confirmation vouchers with printable PDF output.
          </p>
        </div>

        <Button
          onClick={openCreateModal}
          className="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4 mr-2" />
          Generate Voucher
        </Button>
      </div>

      {isLoading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="glass-panel border-l-4 border-l-blue-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Vouchers</CardTitle>
              <FileCheck2 className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">{vouchers.length}</div>
            </CardContent>
          </Card>
          <Card className="glass-panel border-l-4 border-l-cyan-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Hotel Vouchers</CardTitle>
              <BedDouble className="w-4 h-4 text-cyan-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">
                {vouchers.filter((v) => v.type === "Hotel").length}
              </div>
            </CardContent>
          </Card>
          <Card className="glass-panel border-l-4 border-l-amber-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Transport Vouchers</CardTitle>
              <Car className="w-4 h-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">
                {vouchers.filter((v) => v.type === "Transport").length}
              </div>
            </CardContent>
          </Card>
          <Card className="glass-panel border-l-4 border-l-emerald-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Activity Vouchers</CardTitle>
              <Compass className="w-4 h-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">
                {vouchers.filter((v) => v.type === "Activity").length}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {bookingsMissingVouchers.length > 0 && (
        <div className="bg-card border border-border/60 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="text-xs">
            <p className="font-semibold text-foreground">
              {bookingsMissingVouchers.length} Confirmed Booking(s) Pending Vouchers
            </p>
            <p className="text-muted-foreground">
              Quick-generate Hotel & Transport vouchers for #{bookingsMissingVouchers[0].bookingNumber} (
              {bookingsMissingVouchers[0].customerName})
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
            onClick={() => {
              const target = bookingsMissingVouchers[0];
              generateDefaultVouchersForBooking(target);
              toast({
                title: `Generated Hotel & Transport vouchers for #${target.bookingNumber}`,
              });
            }}
          >
            Auto-Generate for #{bookingsMissingVouchers[0].bookingNumber}
          </Button>
        </div>
      )}

      <div className="bg-card border border-border/60 rounded-xl shadow-xl overflow-hidden">
        <div className="p-4 border-b border-border/50 bg-muted/20 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search voucher #, booking #, traveller, supplier, conf #..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 bg-background/60 border-border/60 h-9"
            />
          </div>

          <Select
            value={typeFilter}
            onValueChange={(v) => {
              setTypeFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[165px] bg-background/60 border-border/60 h-9 text-xs">
              <SelectValue placeholder="Voucher Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="Hotel">Hotel Vouchers</SelectItem>
              <SelectItem value="Transport">Transport Vouchers</SelectItem>
              <SelectItem value="Activity">Activity Vouchers</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <TableSkeleton rows={5} />
          ) : paginated.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={FileCheck2}
                title="No vouchers found"
                description="Generate Hotel, Transport, or Activity vouchers for confirmed bookings."
              />
            </div>
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Voucher #</th>
                  <th className="px-4 py-3.5 font-medium">Type</th>
                  <th className="px-4 py-3.5 font-medium">Traveller & Booking</th>
                  <th className="px-4 py-3.5 font-medium">Supplier & Service</th>
                  <th className="px-4 py-3.5 font-medium">Confirmation #</th>
                  <th className="px-4 py-3.5 font-medium">Service Dates</th>
                  <th className="px-4 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {paginated.map((v) => (
                  <tr key={v.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-xs text-primary font-semibold">
                      #{v.voucherNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant="outline" className={TYPE_STYLES[v.type]}>
                        {v.type}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-foreground">{v.customerName}</p>
                      <p className="text-xs font-mono text-muted-foreground">
                        #{v.bookingNumber} • {v.destination}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-foreground">{v.supplierName}</p>
                      <p className="text-xs text-muted-foreground max-w-[240px] truncate">
                        {v.title}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-foreground">
                      {v.confirmationNumber}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                      {v.serviceDate} &rarr; {v.endDate}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs bg-background/60 border-border/60"
                          onClick={() => handlePrintPdf(v)}
                        >
                          <Printer className="w-3.5 h-3.5 mr-1.5" />
                          PDF Voucher
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-red-500"
                          onClick={() => setConfirmDeleteId(v.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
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
            itemLabel="vouchers"
          />
        )}
      </div>

      {/* Create Voucher Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[620px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Generate Travel Voucher</DialogTitle>
            <DialogDescription>
              Create a printable Hotel, Transport, or Activity voucher linked to a confirmed booking.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateVoucher} className="space-y-4 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Booking Reference *</Label>
                <Select value={formBookingId} onValueChange={handleBookingPick}>
                  <SelectTrigger className="bg-background/60"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {bookings.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        #{b.bookingNumber} • {b.customerName} ({b.destination})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Voucher Type</Label>
                <Select value={formType} onValueChange={(v) => setFormType(v as VoucherType)}>
                  <SelectTrigger className="bg-background/60"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Hotel">Hotel Voucher</SelectItem>
                    <SelectItem value="Transport">Transport Voucher</SelectItem>
                    <SelectItem value="Activity">Activity Voucher</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Supplier / Property Name *</Label>
                <Input value={formSupplier} onChange={(e) => setFormSupplier(e.target.value)} required className="bg-background/60" />
              </div>
              <div className="space-y-1.5">
                <Label>Supplier Confirmation #</Label>
                <Input value={formConfNo} onChange={(e) => setFormConfNo(e.target.value)} className="bg-background/60 font-mono" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Voucher Service Title</Label>
                <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} className="bg-background/60" />
              </div>
              <div className="space-y-1.5">
                <Label>Service Start Date</Label>
                <DatePicker value={formServiceDate} onChange={setFormServiceDate} />
              </div>
              <div className="space-y-1.5">
                <Label>Service End Date</Label>
                <DatePicker value={formEndDate} onChange={setFormEndDate} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Room / Vehicle / Slot Details</Label>
                <Input value={formDetails} onChange={(e) => setFormDetails(e.target.value)} className="bg-background/60" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Meal Plan / Service Inclusions</Label>
                <Input value={formInclusions} onChange={(e) => setFormInclusions(e.target.value)} className="bg-background/60" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Check-in / Pickup Info</Label>
                <Input value={formPickup} onChange={(e) => setFormPickup(e.target.value)} className="bg-background/60" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Special Instructions</Label>
                <Textarea value={formInstructions} onChange={(e) => setFormInstructions(e.target.value)} className="bg-background/60 min-h-[56px] resize-none" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit">Generate Voucher</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteId(null);
        }}
        title="Delete voucher?"
        description="Removes this voucher record from LocalStorage."
        confirmLabel="Delete Voucher"
        onConfirm={() => {
          if (confirmDeleteId) {
            deleteVoucher(confirmDeleteId);
            toast({ title: "Voucher removed" });
          }
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
