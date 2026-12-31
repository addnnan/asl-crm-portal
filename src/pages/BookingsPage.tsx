import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Briefcase,
  CheckCircle2,
  CreditCard,
  Eye,
  FileCheck2,
  Plus,
  Receipt,
  Search,
  Settings2,
  Wallet,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import {
  Booking,
  BookingOperations,
  BookingStatus,
  OperationalStatus,
  SupplierConfirmationStatus,
} from "@/types/crm";
import { formatCurrency, formatPax } from "@/utils/crmHelpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
  TripTypeBadge,
} from "@/components/common/StatusBadge";
import { DataPagination } from "@/components/common/DataPagination";
import { StatCardsSkeleton, TableSkeleton } from "@/components/common/Skeletons";
import { EmptyState } from "@/components/common/EmptyState";
import { ConvertToBookingModal } from "@/components/leads/ConvertToBookingModal";
import { BookingServicesPanel } from "@/components/bookings/BookingServicesPanel";
import { useToast } from "@/hooks/use-toast";

export default function BookingsPage() {
  const {
    bookings,
    vouchers,
    invoices,
    teamMembers,
    settings,
    getMemberName,
    updateBooking,
    updateBookingOperations,
    completeBooking,
    recordBookingPayment,
    generateDefaultVouchersForBooking,
    createInvoiceFromBooking,
  } = useCrm();
  const { toast } = useToast();
  const navigate = useNavigate();
  const isLoading = useSimulatedLoading(300);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [newBookingOpen, setNewBookingOpen] = useState(false);
  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);
  const [opsAssignee, setOpsAssignee] = useState("unassigned");
  const [opsForm, setOpsForm] = useState<BookingOperations>({
    hotelConfirmationNo: "",
    hotelStatus: "Pending",
    roomType: "Deluxe Room",
    mealPlan: "MAP",
    transportVendor: "",
    vehicleInfo: "Private AC Innova",
    driverContact: "",
    transportStatus: "Pending",
    activitiesNote: "",
    activityStatus: "Pending",
    operationalStatus: "Pre-Departure",
    opsNotes: "",
  });
  const [paymentBooking, setPaymentBooking] = useState<Booking | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");

  const openDetailModal = (bk: Booking) => {
    setDetailBooking(bk);
    setOpsAssignee(bk.opsAssigneeId || bk.assignedToId || "unassigned");
    setOpsForm(
      bk.operations || {
        hotelConfirmationNo: "",
        hotelStatus: bk.bookingStatus === "Vouchers Issued" ? "Confirmed" : "Pending",
        roomType: "Deluxe Room",
        mealPlan: "MAP",
        transportVendor: `${bk.destination} Fleet Partner`,
        vehicleInfo: "Private AC Innova",
        driverContact: "",
        transportStatus: bk.bookingStatus === "Vouchers Issued" ? "Confirmed" : "Pending",
        activitiesNote: bk.specialRequests || "Standard sightseeing",
        activityStatus: "Pending",
        operationalStatus:
          bk.bookingStatus === "Vouchers Issued" ? "Ready for Travel" : "Pre-Departure",
        opsNotes: "",
      },
    );
  };

  const stats = useMemo(() => {
    const active = bookings.filter((b) => b.bookingStatus !== "Cancelled");
    const totalRevenue = active.reduce((s, b) => s + b.totalAmount, 0);
    const totalCollected = active.reduce((s, b) => s + b.paidAmount, 0);
    const balanceDue = Math.max(0, totalRevenue - totalCollected);
    const vouchersIssued = active.filter((b) => b.bookingStatus === "Vouchers Issued").length;
    return {
      total: active.length,
      totalRevenue,
      totalCollected,
      balanceDue,
      vouchersIssued,
    };
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...bookings]
      .filter((b) => {
        if (statusFilter !== "all" && b.bookingStatus !== statusFilter) return false;
        if (paymentFilter !== "all" && b.paymentStatus !== paymentFilter) return false;
        if (
          q &&
          !b.bookingNumber.toLowerCase().includes(q) &&
          !b.customerName.toLowerCase().includes(q) &&
          !b.destination.toLowerCase().includes(q) &&
          !b.hotelName.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [bookings, search, statusFilter, paymentFilter]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentBooking) return;
    const amt = Number(paymentAmount) || 0;
    if (amt <= 0) return;
    try {
      await recordBookingPayment(paymentBooking.id, amt);
      toast({
        title: "Payment recorded",
        description: `Added ${formatCurrency(amt, settings.currency)} to ${paymentBooking.bookingNumber}.`,
      });
      setPaymentBooking(null);
      setPaymentAmount("");
    } catch (error) {
      toast({
        title: "Payment failed",
        description: error instanceof Error ? error.message : "Could not record payment.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Confirmed Bookings</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage booked holidays, hotel vouchers, departure schedules, and payment balances.
          </p>
        </div>

        <Button
          onClick={() => setNewBookingOpen(true)}
          className="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Booking
        </Button>
      </div>

      {isLoading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="glass-panel border-l-4 border-l-blue-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Bookings</CardTitle>
              <Briefcase className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">{stats.total}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.vouchersIssued} vouchers issued
              </p>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-emerald-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Booked Value</CardTitle>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-emerald-400">
                {formatCurrency(stats.totalRevenue, settings.currency)}
              </div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-cyan-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Amount Collected</CardTitle>
              <Wallet className="w-4 h-4 text-cyan-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">
                {formatCurrency(stats.totalCollected, settings.currency)}
              </div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-amber-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Balance Due</CardTitle>
              <CreditCard className="w-4 h-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-amber-400">
                {formatCurrency(stats.balanceDue, settings.currency)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="bg-card border border-border/60 rounded-xl shadow-xl overflow-hidden">
        <div className="p-4 border-b border-border/50 bg-muted/20 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search booking #, traveller, destination, hotel..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 bg-background/60 border-border/60 h-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[165px] bg-background/60 border-border/60 h-9 text-xs">
                <SelectValue placeholder="Booking Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Booking Statuses</SelectItem>
                <SelectItem value="Confirmed">Confirmed</SelectItem>
                <SelectItem value="Vouchers Issued">Vouchers Issued</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={paymentFilter}
              onValueChange={(v) => {
                setPaymentFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[155px] bg-background/60 border-border/60 h-9 text-xs">
                <SelectValue placeholder="Payment Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Payments</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Partial">Partial</SelectItem>
                <SelectItem value="Paid">Paid</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <TableSkeleton rows={6} />
          ) : paginated.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Briefcase}
                title="No bookings found"
                description="Convert an enquiry or quotation into a booking to manage travel departures here."
              />
            </div>
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Booking #</th>
                  <th className="px-4 py-3.5 font-medium">Traveller</th>
                  <th className="px-4 py-3.5 font-medium">Destination & Hotel</th>
                  <th className="px-4 py-3.5 font-medium">Travel Dates</th>
                  <th className="px-4 py-3.5 font-medium">Pax & Type</th>
                  <th className="px-4 py-3.5 font-medium">Total / Paid</th>
                  <th className="px-4 py-3.5 font-medium">Payment</th>
                  <th className="px-4 py-3.5 font-medium">Status & Ops</th>
                  <th className="px-4 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {paginated.map((bk) => {
                  const balance = Math.max(0, bk.totalAmount - bk.paidAmount);
                  return (
                    <tr key={bk.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3.5 font-mono text-xs text-primary font-semibold">
                        #{bk.bookingNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        {bk.leadId ? (
                          <Link
                            to={`/leads/${bk.leadId}`}
                            className="font-medium text-foreground hover:text-primary"
                          >
                            {bk.customerName}
                          </Link>
                        ) : (
                          <span className="font-medium text-foreground">{bk.customerName}</span>
                        )}
                        <p className="text-xs text-muted-foreground font-mono">{bk.phone}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-foreground">
                          {bk.destination}{" "}
                          <span className="text-xs text-muted-foreground font-normal">
                            ({bk.departureCity})
                          </span>
                        </p>
                        <p
                          className="text-xs text-muted-foreground max-w-[210px] truncate"
                          title={bk.hotelName}
                        >
                          {bk.hotelName}
                          {(bk.services?.filter((s) => s.serviceType === "Hotel" && s.status !== "Cancelled").length || 0) > 1
                            ? ` (+${bk.services!.filter((s) => s.serviceType === "Hotel" && s.status !== "Cancelled").length - 1} stay)`
                            : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                        {bk.travelStartDate} &rarr; {bk.travelEndDate}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs">{formatPax(bk.adults, bk.children)}</span>
                          <TripTypeBadge tripType={bk.tripType} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs">
                        <p className="font-semibold text-foreground">
                          {formatCurrency(bk.totalAmount, settings.currency)}
                        </p>
                        <p className="text-emerald-400">
                          Paid: {formatCurrency(bk.paidAmount, settings.currency)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <PaymentStatusBadge status={bk.paymentStatus} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="space-y-1">
                          <BookingStatusBadge status={bk.bookingStatus} />
                          <p className="text-[10px] text-muted-foreground font-mono">
                            Ops: {bk.operations?.operationalStatus || "Pre-Departure"}
                            {bk.opsAssigneeId ? ` • ${getMemberName(bk.opsAssigneeId).split(" ")[0]}` : ""}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs bg-background/60 border-border/60"
                            onClick={() => openDetailModal(bk)}
                            title="Booking Operations & Details"
                          >
                            <Settings2 className="w-3.5 h-3.5 mr-1" />
                            Ops
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            onClick={() => openDetailModal(bk)}
                            title="View booking details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                          {balance > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs bg-background/60 border-border/60"
                              onClick={() => {
                                setPaymentBooking(bk);
                                setPaymentAmount(String(balance));
                              }}
                            >
                              Record Payment
                            </Button>
                          )}
                          {bk.bookingStatus === "Confirmed" && (
                            <Button
                              size="sm"
                              className="h-8 text-xs bg-emerald-600 hover:bg-emerald-500 text-white"
                              onClick={() => {
                                generateDefaultVouchersForBooking(bk);
                                toast({
                                  title: `Vouchers generated for ${bk.bookingNumber}`,
                                  description: "Hotel & Transport vouchers created in Vouchers module.",
                                });
                              }}
                            >
                              Issue Vouchers
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
            itemLabel="bookings"
          />
        )}
      </div>

      {/* Direct New Booking Modal */}
      <ConvertToBookingModal open={newBookingOpen} onOpenChange={setNewBookingOpen} />

      {/* Record Payment Modal */}
      <Dialog
        open={Boolean(paymentBooking)}
        onOpenChange={(open) => {
          if (!open) setPaymentBooking(null);
        }}
      >
        <DialogContent className="bg-card border-border/60 sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Record Payment — #{paymentBooking?.bookingNumber}</DialogTitle>
            <DialogDescription>
              Customer: {paymentBooking?.customerName}. Balance due:{" "}
              {paymentBooking
                ? formatCurrency(
                    Math.max(0, paymentBooking.totalAmount - paymentBooking.paidAmount),
                    settings.currency,
                  )
                : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRecordPayment} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Payment Amount Received ({settings.currency})</Label>
              <Input
                type="number"
                min={1}
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="bg-background/60 font-mono"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPaymentBooking(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Payment</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Booking Details & Operations Modal */}
      <Dialog
        open={Boolean(detailBooking)}
        onOpenChange={(open) => {
          if (!open) setDetailBooking(null);
        }}
      >
        <DialogContent className="bg-card border-border/60 sm:max-w-[820px] max-h-[90vh] overflow-y-auto">
          {detailBooking && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2">
                  <DialogTitle>Booking Operations — #{detailBooking.bookingNumber}</DialogTitle>
                  <BookingStatusBadge status={detailBooking.bookingStatus} />
                </div>
                <DialogDescription>
                  {detailBooking.customerName} • {detailBooking.destination} (from{" "}
                  {detailBooking.departureCity})
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs py-2">
                <div className="bg-background/50 border border-border/50 rounded-xl p-3.5 space-y-1.5">
                  <p className="font-semibold text-sm text-foreground">{detailBooking.packageTitle}</p>
                  <p className="text-muted-foreground">
                    Hotel: <span className="text-foreground">{detailBooking.hotelName}</span> (
                    {detailBooking.hotelPreference})
                  </p>
                  <p className="text-muted-foreground">
                    Dates:{" "}
                    <span className="font-mono text-foreground">
                      {detailBooking.travelStartDate} to {detailBooking.travelEndDate}
                    </span>{" "}
                    • {formatPax(detailBooking.adults, detailBooking.children)} ({detailBooking.tripType})
                  </p>
                  <p className="text-muted-foreground">
                    Contact:{" "}
                    <span className="font-mono text-foreground">{detailBooking.phone}</span> •{" "}
                    {detailBooking.email}
                  </p>
                </div>

                {/* Assigned Services & Supplier Directory Links */}
                <BookingServicesPanel booking={detailBooking} />

                {/* Supplier Confirmation & Operations Tracking */}
                <div className="p-4 rounded-xl bg-muted/25 border border-border/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground text-sm">
                      Supplier Confirmation & Operations
                    </span>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {vouchers.filter((v) => v.bookingId === detailBooking.id).length} Voucher(s)
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[11px]">Booking Lifecycle Status</Label>
                      <Select
                        value={detailBooking.bookingStatus}
                        onValueChange={(v) => {
                          updateBooking(detailBooking.id, { bookingStatus: v as BookingStatus });
                          setDetailBooking({ ...detailBooking, bookingStatus: v as BookingStatus });
                        }}
                      >
                        <SelectTrigger className="bg-background/70 h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Confirmed">Confirmed</SelectItem>
                          <SelectItem value="Vouchers Issued">Vouchers Issued</SelectItem>
                          <SelectItem value="In Progress">In Progress</SelectItem>
                          <SelectItem value="Completed">Completed</SelectItem>
                          <SelectItem value="Cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px]">Operational Status</Label>
                      <Select
                        value={opsForm.operationalStatus}
                        onValueChange={(v) =>
                          setOpsForm({ ...opsForm, operationalStatus: v as OperationalStatus })
                        }
                      >
                        <SelectTrigger className="bg-background/70 h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Pre-Departure">Pre-Departure</SelectItem>
                          <SelectItem value="Supplier Pending">Supplier Pending</SelectItem>
                          <SelectItem value="Ready for Travel">Ready for Travel</SelectItem>
                          <SelectItem value="On Trip">On Trip</SelectItem>
                          <SelectItem value="Completed">Completed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px]">Operations Coordinator</Label>
                      <Select value={opsAssignee} onValueChange={setOpsAssignee}>
                        <SelectTrigger className="bg-background/70 h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unassigned">Unassigned</SelectItem>
                          {teamMembers.filter((m) => m.active).map((m) => (
                            <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px]">Hotel Confirmation #</Label>
                      <Input
                        value={opsForm.hotelConfirmationNo}
                        onChange={(e) =>
                          setOpsForm({ ...opsForm, hotelConfirmationNo: e.target.value })
                        }
                        placeholder="e.g., HTL-88921"
                        className="bg-background/70 h-8 font-mono text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px]">Hotel Status & Meal Plan</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Select
                          value={opsForm.hotelStatus}
                          onValueChange={(v) =>
                            setOpsForm({ ...opsForm, hotelStatus: v as SupplierConfirmationStatus })
                          }
                        >
                          <SelectTrigger className="bg-background/70 h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Pending">Pending</SelectItem>
                            <SelectItem value="Requested">Requested</SelectItem>
                            <SelectItem value="Confirmed">Confirmed</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select
                          value={opsForm.mealPlan}
                          onValueChange={(v) =>
                            setOpsForm({ ...opsForm, mealPlan: v as BookingOperations["mealPlan"] })
                          }
                        >
                          <SelectTrigger className="bg-background/70 h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="EPAI">EPAI</SelectItem>
                            <SelectItem value="CP">CP</SelectItem>
                            <SelectItem value="MAP">MAP</SelectItem>
                            <SelectItem value="AP">AP</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px]">Transport Vendor & Status</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          value={opsForm.transportVendor}
                          onChange={(e) => setOpsForm({ ...opsForm, transportVendor: e.target.value })}
                          placeholder="Fleet vendor"
                          className="bg-background/70 h-8 text-xs"
                        />
                        <Select
                          value={opsForm.transportStatus}
                          onValueChange={(v) =>
                            setOpsForm({ ...opsForm, transportStatus: v as SupplierConfirmationStatus })
                          }
                        >
                          <SelectTrigger className="bg-background/70 h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Pending">Pending</SelectItem>
                            <SelectItem value="Requested">Requested</SelectItem>
                            <SelectItem value="Confirmed">Confirmed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px]">Vehicle & Driver Contact</Label>
                      <Input
                        value={opsForm.vehicleInfo}
                        onChange={(e) => setOpsForm({ ...opsForm, vehicleInfo: e.target.value })}
                        placeholder="Innova Crysta / Driver #..."
                        className="bg-background/70 h-8 text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px]">Activity Confirmation</Label>
                      <Select
                        value={opsForm.activityStatus}
                        onValueChange={(v) =>
                          setOpsForm({ ...opsForm, activityStatus: v as SupplierConfirmationStatus })
                        }
                      >
                        <SelectTrigger className="bg-background/70 h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Pending">Pending</SelectItem>
                          <SelectItem value="Requested">Requested</SelectItem>
                          <SelectItem value="Confirmed">Confirmed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px]">Operations & Activity Notes</Label>
                    <Textarea
                      value={opsForm.opsNotes || opsForm.activitiesNote}
                      onChange={(e) => setOpsForm({ ...opsForm, opsNotes: e.target.value })}
                      placeholder="Gondola slot, shikara decor, driver dispatch notes..."
                      className="bg-background/70 min-h-[54px] text-xs resize-none"
                    />
                  </div>
                </div>
              </div>

              <DialogFooter className="flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await generateDefaultVouchersForBooking(detailBooking);
                      toast({ title: `Vouchers ready for #${detailBooking.bookingNumber}` });
                      setDetailBooking(null);
                      navigate("/vouchers");
                    } catch (err) {
                      toast({
                        title: "Voucher generation failed",
                        description: err instanceof Error ? err.message : "Failed to generate vouchers.",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  <FileCheck2 className="w-4 h-4 mr-1.5" />
                  Generate Vouchers
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    try {
                      const existingInv = invoices.find((i) => i.bookingId === detailBooking.id);
                      const inv = existingInv || (await createInvoiceFromBooking(detailBooking));
                      toast({ title: `Invoice ${inv.invoiceNumber} ready` });
                      setDetailBooking(null);
                      navigate("/invoices");
                    } catch (err) {
                      toast({
                        title: "Invoice creation failed",
                        description: err instanceof Error ? err.message : "Failed to create invoice.",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  <Receipt className="w-4 h-4 mr-1.5" />
                  {invoices.some((i) => i.bookingId === detailBooking.id) ? "View Invoice" : "Generate Invoice"}
                </Button>
                {detailBooking.bookingStatus !== "Completed" &&
                  detailBooking.bookingStatus !== "Cancelled" && (
                    <Button
                      type="button"
                      variant="outline"
                      className="border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10"
                      onClick={async () => {
                        try {
                          await completeBooking(detailBooking.id);
                          toast({
                            title: `Trip #${detailBooking.bookingNumber} marked completed`,
                            description: "Customer travel history and audit log updated.",
                          });
                          setDetailBooking(null);
                        } catch (err) {
                          toast({
                            title: "Trip completion failed",
                            description: err instanceof Error ? err.message : "Could not complete trip.",
                            variant: "destructive",
                          });
                        }
                      }}
                    >
                      <CheckCircle2 className="w-4 h-4 mr-1.5" />
                      Complete Trip
                    </Button>
                  )}
                <Button
                  type="button"
                  onClick={async () => {
                    try {
                      await updateBookingOperations(
                        detailBooking.id,
                        opsForm,
                        opsAssignee === "unassigned" ? null : opsAssignee,
                        detailBooking.bookingStatus,
                      );
                      toast({ title: `Operations updated for #${detailBooking.bookingNumber}` });
                      setDetailBooking(null);
                    } catch (err) {
                      toast({
                        title: "Operations update failed",
                        description: err instanceof Error ? err.message : "Failed to save operations.",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  Save Operations
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
