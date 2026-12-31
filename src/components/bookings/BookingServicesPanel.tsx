import { useMemo, useState } from "react";
import {
  AlertCircle,
  BedDouble,
  Car,
  CheckCircle2,
  Compass,
  Edit,
  Hotel,
  Mail,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { Booking, BookingServiceItem, BookingServiceStatus } from "@/types/crm";
import { formatCurrency } from "@/utils/crmHelpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EntityCombobox } from "@/components/common/EntityCombobox";
import { useToast } from "@/hooks/use-toast";

const SERVICE_TYPES: BookingServiceItem["serviceType"][] = [
  "Hotel",
  "Transport",
  "Activity",
  "DMC",
  "Airline",
  "Other",
];

const SERVICE_STATUSES: BookingServiceStatus[] = [
  "Pending",
  "Requested",
  "Confirmed",
  "Completed",
  "Cancelled",
];

const STATUS_BADGE: Record<BookingServiceStatus, string> = {
  Pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  Requested: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
  Confirmed: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  Completed: "bg-teal-500/15 text-teal-700 dark:text-teal-400 border-teal-500/30",
  Cancelled: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-400 border-zinc-500/30",
};

interface BookingServicesPanelProps {
  booking: Booking;
}

export function BookingServicesPanel({ booking }: BookingServicesPanelProps) {
  const {
    bookings,
    hotels,
    suppliers,
    settings,
    addBookingService,
    updateBookingService,
    deleteBookingService,
  } = useCrm();
  const { toast } = useToast();

  const liveBooking = bookings.find((b) => b.id === booking.id) || booking;
  const services = liveBooking.services || [];

  const [formOpen, setFormOpen] = useState(false);
  const [editingService, setEditingService] = useState<BookingServiceItem | null>(null);
  const [svcType, setSvcType] = useState<BookingServiceItem["serviceType"]>("Hotel");
  const [hotelId, setHotelId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [providerName, setProviderName] = useState("");
  const [providerPhone, setProviderPhone] = useState("");
  const [providerEmail, setProviderEmail] = useState("");
  const [roomType, setRoomType] = useState("");
  const [mealPlan, setMealPlan] = useState("MAP");
  const [svcDate, setSvcDate] = useState(liveBooking.travelStartDate || "");
  const [endDate, setEndDate] = useState(liveBooking.travelEndDate || "");
  const [confNo, setConfNo] = useState("");
  const [status, setStatus] = useState<BookingServiceStatus>("Pending");
  const [actualCost, setActualCost] = useState("0");
  const [notes, setNotes] = useState("");
  const [saveToDirectory, setSaveToDirectory] = useState(false);
  const [saving, setSaving] = useState(false);

  const pendingCount = services.filter(
    (s) => s.status === "Pending" || s.status === "Requested",
  ).length;

  const hotelOptions = useMemo(
    () =>
      hotels
        .filter((h) => h.active)
        .map((h) => ({
          value: h.id,
          label: h.name,
          badge: h.starCategory,
          sublabel: `${h.destination} • ${h.contactPhone || "No phone"}`,
        })),
    [hotels],
  );

  const supplierOptions = useMemo(
    () =>
      suppliers
        .filter((s) => s.active)
        .map((s) => ({
          value: s.id,
          label: s.name,
          badge: s.category,
          sublabel: `${s.destination || s.city} • ${s.contactPerson} • ${s.phone}`,
        })),
    [suppliers],
  );

  const openAddForm = () => {
    setEditingService(null);
    setSvcType("Transport");
    setHotelId("");
    setSupplierId("");
    setProviderName("");
    setProviderPhone("");
    setProviderEmail("");
    setRoomType("");
    setMealPlan("MAP");
    setSvcDate(liveBooking.travelStartDate || "");
    setEndDate(liveBooking.travelEndDate || "");
    setConfNo("");
    setStatus("Pending");
    setActualCost("0");
    setNotes("");
    setSaveToDirectory(false);
    setFormOpen(true);
  };

  const openEditForm = (svc: BookingServiceItem) => {
    setEditingService(svc);
    setSvcType(svc.serviceType);
    setHotelId(svc.hotelId || "");
    setSupplierId(svc.supplierId || "");
    setProviderName(svc.providerName || "");
    setProviderPhone(svc.providerPhone || "");
    setProviderEmail(svc.providerEmail || "");
    setRoomType(svc.roomType || "");
    setMealPlan(svc.mealPlan || "MAP");
    setSvcDate(svc.serviceDate || liveBooking.travelStartDate || "");
    setEndDate(svc.endDate || liveBooking.travelEndDate || "");
    setConfNo(svc.confirmationNumber || "");
    setStatus(svc.status);
    setActualCost(String(svc.actualCost || svc.quotedCost || 0));
    setNotes(svc.notes || "");
    setSaveToDirectory(false);
    setFormOpen(true);
  };

  const handleSaveService = async () => {
    if (!providerName.trim() && !hotelId && !supplierId) {
      toast({
        title: "Select a hotel/supplier or enter a provider name",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        bookingId: liveBooking.id,
        serviceType: svcType,
        hotelId: hotelId || null,
        supplierId: supplierId || null,
        title:
          providerName.trim() ||
          `${liveBooking.destination} ${svcType}`,
        providerName: providerName.trim(),
        providerPhone: providerPhone.trim(),
        providerEmail: providerEmail.trim(),
        roomType: svcType === "Hotel" ? roomType.trim() : "",
        mealPlan: svcType === "Hotel" ? mealPlan : "",
        serviceDate: svcDate || null,
        endDate: endDate || null,
        confirmationNumber: confNo.trim(),
        status,
        actualCost: Math.max(0, Number(actualCost) || 0),
        notes: notes.trim(),
        createSupplier: Boolean(saveToDirectory && !supplierId && svcType !== "Hotel"),
      };
      if (editingService) {
        await updateBookingService(editingService.id, payload);
        toast({ title: "Booking service updated" });
      } else {
        await addBookingService(payload);
        toast({ title: `${svcType} service added to #${liveBooking.bookingNumber}` });
      }
      setFormOpen(false);
    } catch (error) {
      toast({
        title: "Could not save service",
        description: error instanceof Error ? error.message : "Failed to save booking service.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveService = async (svc: BookingServiceItem) => {
    try {
      await deleteBookingService(svc.id, liveBooking.id);
      toast({ title: "Service removed from booking" });
    } catch (error) {
      toast({
        title: "Service cannot be deleted",
        description: error instanceof Error ? error.message : "Vouchers or payments exist for this service.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-4 rounded-xl bg-muted/25 border border-border/60 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground text-sm">
            Booked Hotels & Vendor Services ({services.length})
          </span>
          {pendingCount > 0 ? (
            <Badge variant="outline" className="text-[10px] bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 gap-1">
              <AlertCircle className="w-3 h-3" />
              {pendingCount} Need Confirmation
            </Badge>
          ) : services.length > 0 ? (
            <Badge variant="outline" className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 gap-1">
              <CheckCircle2 className="w-3 h-3" />
              All Confirmed
            </Badge>
          ) : null}
        </div>
        <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={openAddForm}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Service
        </Button>
      </div>

      {services.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">
          No itemized services linked yet. Add a Hotel, Transport, or Activity service to link directory suppliers, track confirmation #, and issue dedicated vouchers.
        </p>
      ) : (
        <div className="space-y-2.5">
          {services.map((svc) => {
            const Icon =
              svc.serviceType === "Hotel"
                ? BedDouble
                : svc.serviceType === "Transport"
                  ? Car
                  : Compass;
            const contactPhone =
              svc.providerPhone ||
              svc.hotelDetails?.contactPhone ||
              svc.supplierDetails?.phone ||
              "";
            const contactEmail =
              svc.providerEmail ||
              svc.hotelDetails?.contactEmail ||
              svc.supplierDetails?.email ||
              "";
            return (
              <div
                key={svc.id}
                className="p-3 rounded-lg bg-background/70 border border-border/50 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="font-semibold text-foreground text-xs">
                        {svc.providerName || svc.title}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {svc.serviceType}
                      </Badge>
                      <Badge variant="outline" className={`text-[10px] ${STATUS_BADGE[svc.status]}`}>
                        {svc.status}
                      </Badge>
                      {svc.payableStatus && (
                        <Badge variant="secondary" className="text-[10px] font-mono">
                          {svc.payableStatus.payableNumber}: {svc.payableStatus.status}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {svc.serviceDate || "TBD"} &rarr; {svc.endDate || "TBD"}
                      {svc.roomType ? ` • ${svc.roomType}` : ""}
                      {svc.mealPlan ? ` (${svc.mealPlan})` : ""}
                      {svc.confirmationNumber ? ` • Conf #${svc.confirmationNumber}` : " • Conf # pending"}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span className="font-mono text-xs font-semibold text-foreground mr-2">
                      {formatCurrency(svc.actualCost || svc.quotedCost, settings.currency)}
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => openEditForm(svc)}
                      title="Edit service / assign supplier"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => void handleRemoveService(svc)}
                      title="Remove service"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {(contactPhone || contactEmail || svc.hotelDetails?.address || svc.supplierDetails?.paymentTerms) && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                    {svc.supplierDetails?.contactPerson && (
                      <span>Contact: {svc.supplierDetails.contactPerson}</span>
                    )}
                    {contactPhone && (
                      <span className="font-mono inline-flex items-center gap-1">
                        <Phone className="w-3 h-3 text-primary" /> {contactPhone}
                      </span>
                    )}
                    {contactEmail && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3 h-3 text-primary" /> {contactEmail}
                      </span>
                    )}
                    {svc.hotelDetails?.address && (
                      <span className="inline-flex items-center gap-1">
                        <Hotel className="w-3 h-3 text-primary" /> {svc.hotelDetails.address} (In{" "}
                        {svc.hotelDetails.checkInTime})
                      </span>
                    )}
                    {svc.supplierDetails?.paymentTerms && (
                      <span>Terms: {svc.supplierDetails.paymentTerms}</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {formOpen && (
        <div className="p-3.5 rounded-xl bg-card border border-primary/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">
              {editingService ? `Edit ${editingService.serviceType} Service` : "Add Booking Service"}
            </span>
            <Button type="button" variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-[11px]">Service Type</Label>
              <Select
                value={svcType}
                onValueChange={(v) => {
                  setSvcType(v as BookingServiceItem["serviceType"]);
                  setHotelId("");
                  setSupplierId("");
                }}
              >
                <SelectTrigger className="h-8 text-xs bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SERVICE_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-[11px]">Confirmation Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as BookingServiceStatus)}>
                <SelectTrigger className="h-8 text-xs bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SERVICE_STATUSES.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {svcType === "Hotel" ? (
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-[11px]">Select Contracted Hotel</Label>
                <EntityCombobox
                  value={hotelId}
                  onValueChange={(v) => {
                    setHotelId(v);
                    const matched = hotels.find((h) => h.id === v);
                    if (matched) {
                      setProviderName(matched.name);
                      setProviderPhone(matched.contactPhone || "");
                      setProviderEmail(matched.contactEmail || "");
                      setSupplierId(matched.supplierId || "");
                      const r = matched.roomRates?.[0];
                      if (r) {
                        setRoomType(r.roomType);
                        setMealPlan(r.mealPlan);
                      }
                    }
                  }}
                  options={hotelOptions}
                  placeholder="Pick hotel from inventory..."
                  searchPlaceholder="Search hotel by name or city..."
                  clearLabel="Manual / Custom Hotel Name"
                  className="h-8 bg-background/60"
                />
              </div>
            ) : (
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-[11px]">Select Supplier / Vendor</Label>
                <EntityCombobox
                  value={supplierId}
                  onValueChange={(v) => {
                    setSupplierId(v);
                    const matched = suppliers.find((s) => s.id === v);
                    if (matched) {
                      setProviderName(matched.name);
                      setProviderPhone(matched.phone || "");
                      setProviderEmail(matched.email || "");
                      setSaveToDirectory(false);
                    }
                  }}
                  options={supplierOptions}
                  placeholder="Pick supplier from directory..."
                  searchPlaceholder="Search vendor by name, category, city..."
                  clearLabel="Manual Vendor (Not in directory)"
                  className="h-8 bg-background/60"
                />
              </div>
            )}

            <div className="space-y-1">
              <Label className="text-[11px]">Provider / Hotel Name *</Label>
              <Input
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                placeholder="Vendor or hotel name"
                className="h-8 text-xs bg-background/60"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[11px]">Confirmation #</Label>
              <Input
                value={confNo}
                onChange={(e) => setConfNo(e.target.value)}
                placeholder="e.g., HTL-9921 / CAB-410"
                className="h-8 text-xs font-mono bg-background/60"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[11px]">Provider Phone</Label>
              <Input
                value={providerPhone}
                onChange={(e) => setProviderPhone(e.target.value)}
                className="h-8 text-xs font-mono bg-background/60"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[11px]">Agreed Net Cost ({settings.currency})</Label>
              <Input
                type="number"
                min={0}
                value={actualCost}
                onChange={(e) => setActualCost(e.target.value)}
                className="h-8 text-xs font-mono bg-background/60"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[11px]">Service Start</Label>
              <Input
                type="date"
                value={svcDate || ""}
                onChange={(e) => setSvcDate(e.target.value)}
                className="h-8 text-xs font-mono bg-background/60"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[11px]">Service End</Label>
              <Input
                type="date"
                value={endDate || ""}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-8 text-xs font-mono bg-background/60"
              />
            </div>

            {svcType === "Hotel" && (
              <>
                <div className="space-y-1">
                  <Label className="text-[11px]">Room Type</Label>
                  <Input
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value)}
                    className="h-8 text-xs bg-background/60"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Meal Plan</Label>
                  <Input
                    value={mealPlan}
                    onChange={(e) => setMealPlan(e.target.value)}
                    className="h-8 text-xs bg-background/60"
                  />
                </div>
              </>
            )}

            {!supplierId && svcType !== "Hotel" && providerName.trim() && (
              <div className="sm:col-span-2 flex items-center gap-2">
                <Checkbox
                  id="save-sup-dir"
                  checked={saveToDirectory}
                  onCheckedChange={(v) => setSaveToDirectory(Boolean(v))}
                />
                <Label htmlFor="save-sup-dir" className="text-[11px] font-normal cursor-pointer">
                  Save &ldquo;{providerName.trim()}&rdquo; to Suppliers Directory for reuse
                </Label>
              </div>
            )}

            <div className="sm:col-span-2 space-y-1">
              <Label className="text-[11px]">Notes / Dispatch Instructions</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-[44px] text-xs bg-background/60 resize-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="button" size="sm" disabled={saving} onClick={() => void handleSaveService()}>
              {saving ? "Saving..." : "Save Service"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
