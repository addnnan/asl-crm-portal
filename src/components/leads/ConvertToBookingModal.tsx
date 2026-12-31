import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Hotel } from "lucide-react";
import { BookingStatus, HotelPreference, Lead, Quotation, TripType } from "@/types/crm";
import { useCrm } from "@/context/CrmContext";
import { HOTEL_PREFERENCES, TRIP_TYPES, formatCurrency } from "@/utils/crmHelpers";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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
import { useToast } from "@/hooks/use-toast";
import { DatePicker } from "@/components/common/DatePickers";
import { EntityCombobox } from "@/components/common/EntityCombobox";
import { Badge } from "@/components/ui/badge";

interface ConvertToBookingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead?: Lead | null;
  quotation?: Quotation | null;
}

export function ConvertToBookingModal({
  open,
  onOpenChange,
  lead,
  quotation,
}: ConvertToBookingModalProps) {
  const {
    leads,
    leadOptions,
    packages,
    hotels,
    itineraries,
    teamMembers,
    settings,
    getPackageById,
    convertToBooking,
  } = useCrm();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const sourceLead = lead || (quotation ? leads.find((l) => l.id === quotation.leadId) : undefined);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [destination, setDestination] = useState("");
  const [departureCity, setDepartureCity] = useState("");
  const [packageTitle, setPackageTitle] = useState("");
  const [travelStartDate, setTravelStartDate] = useState("");
  const [travelEndDate, setTravelEndDate] = useState("");
  const [adults, setAdults] = useState("2");
  const [children, setChildren] = useState("0");
  const [tripType, setTripType] = useState<TripType>("Family");
  const [hotelPreference, setHotelPreference] = useState<HotelPreference>("4-Star");
  const [hotelId, setHotelId] = useState("");
  const [hotelName, setHotelName] = useState("");
  const [totalAmount, setTotalAmount] = useState("100000");
  const [paidAmount, setPaidAmount] = useState("50000");
  const [bookingStatus, setBookingStatus] = useState<BookingStatus>("Confirmed");
  const [assignedToId, setAssignedToId] = useState("unassigned");
  const [opsAssigneeId, setOpsAssigneeId] = useState("unassigned");
  const [specialRequests, setSpecialRequests] = useState("");

  const hotelOptions = useMemo(
    () =>
      hotels
        .filter((h) => h.active)
        .map((h) => ({
          value: h.id,
          label: h.name,
          badge: h.starCategory,
          sublabel: `${h.destination} • ${h.roomRates?.[0]?.roomType || "Standard"}`,
        })),
    [hotels],
  );

  const carriedStays = useMemo(() => {
    if (!quotation) return [] as { name: string; roomType: string; mealPlan: string }[];
    const revDays = (quotation.revisions?.[0]?.itinerarySnapshot?.days as
      | Array<Record<string, unknown>>
      | undefined) || [];
    const itin = quotation.itineraryId
      ? itineraries.find((i) => i.id === quotation.itineraryId)
      : undefined;
    const rawDays: Array<Record<string, unknown>> =
      revDays.length > 0
        ? revDays
        : (itin?.days as unknown as Array<Record<string, unknown>>) || [];
    const seen = new Set<string>();
    const out: { name: string; roomType: string; mealPlan: string }[] = [];
    rawDays.forEach((d) => {
      const hName = String(d.hotelName || "").trim();
      if (!hName) return;
      const key = `${hName.toLowerCase()}|${String(d.roomType || "")}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push({
          name: hName,
          roomType: String(d.roomType || "Deluxe Room"),
          mealPlan: String(d.mealPlan || "MAP"),
        });
      }
    });
    return out;
  }, [quotation, itineraries]);

  useEffect(() => {
    if (!open) return;
    const pkg = getPackageById(quotation?.packageId || sourceLead?.packageId);
    const name = quotation?.customerName || sourceLead?.name || "";
    const dest = quotation?.destination || sourceLead?.destination || "Kashmir";
    const total = quotation?.totalAmount || sourceLead?.budget || 100000;

    setCustomerName(name);
    setPhone(sourceLead?.phone || quotation?.customerPhone || "");
    setWhatsapp(sourceLead?.whatsapp || sourceLead?.phone || quotation?.customerPhone || "");
    setEmail(sourceLead?.email || quotation?.customerEmail || "");
    setDestination(dest);
    setDepartureCity(quotation?.departureCity || sourceLead?.departureCity || "New Delhi");
    setPackageTitle(
      quotation?.packageTitle ||
        pkg?.title ||
        `${dest} Custom Holiday Package`,
    );
    setTravelStartDate(
      quotation?.travelStartDate ||
        sourceLead?.travelStartDate ||
        new Date(Date.now() + 20 * 86400 * 1000).toISOString().slice(0, 10),
    );
    setTravelEndDate(
      quotation?.travelEndDate ||
        sourceLead?.travelEndDate ||
        new Date(Date.now() + 25 * 86400 * 1000).toISOString().slice(0, 10),
    );
    setAdults(String(quotation?.adults ?? sourceLead?.adults ?? 2));
    setChildren(String(quotation?.children ?? sourceLead?.children ?? 0));
    setTripType(quotation?.tripType || sourceLead?.tripType || "Family");
    setHotelPreference(quotation?.hotelPreference || sourceLead?.hotelPreference || "4-Star");
    const revDays = (quotation?.revisions?.[0]?.itinerarySnapshot?.days as
      | Array<Record<string, unknown>>
      | undefined) || [];
    const itin = quotation?.itineraryId
      ? itineraries.find((i) => i.id === quotation.itineraryId)
      : undefined;
    const firstDay = revDays[0] || (itin?.days?.[0] as unknown as Record<string, unknown> | undefined);
    setHotelId(firstDay?.hotelRefId ? String(firstDay.hotelRefId) : "");
    setHotelName(firstDay?.hotelName ? String(firstDay.hotelName) : "");
    setTotalAmount(String(total));
    setPaidAmount(String(Math.round(total * 0.5)));
    setBookingStatus("Confirmed");
    setAssignedToId(quotation?.assignedToId || sourceLead?.assignedToId || "unassigned");
    setOpsAssigneeId(leadOptions.opsAssignees[0]?.id || "unassigned");
    setSpecialRequests(quotation?.inclusionsNote || "");
  }, [open, lead, quotation]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !destination.trim()) return;

    setSubmitting(true);
    try {
      const booking = await convertToBooking({
        leadId: sourceLead?.id || null,
        quotationId: quotation?.id || null,
        customerId: quotation?.customerId || sourceLead?.customerId || null,
        customerName: customerName.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim() || phone.trim(),
        email: email.trim(),
        destination: destination.trim(),
        departureCity: departureCity.trim(),
        packageTitle: packageTitle.trim() || `${destination} Holiday Package`,
        travelStartDate,
        travelEndDate,
        adults: Math.max(1, Number(adults) || 2),
        children: Math.max(0, Number(children) || 0),
        tripType,
        hotelPreference,
        hotelId: hotelId || null,
        hotelName: hotelName.trim() || (carriedStays[0]?.name || `${hotelPreference} Partner Property`),
        totalAmount: Math.max(0, Number(totalAmount) || 0),
        paidAmount: Math.max(0, Number(paidAmount) || 0),
        bookingStatus,
        assignedToId: assignedToId === "unassigned" ? null : assignedToId,
        opsAssigneeId: opsAssigneeId === "unassigned" ? null : opsAssigneeId,
        specialRequests: specialRequests.trim(),
      });

      toast({
        title: `Booking ${booking.bookingNumber} confirmed!`,
        description: `${booking.customerName} (${booking.destination}) converted to confirmed booking.`,
      });
      onOpenChange(false);
      navigate("/bookings");
    } catch (error) {
      toast({
        title: "Booking creation failed",
        description: error instanceof Error ? error.message : "Could not create booking.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border/60 sm:max-w-[680px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            Convert Enquiry to Confirmed Booking
          </DialogTitle>
          <DialogDescription>
            Customer contact and travel details are carried forward automatically. Confirm hotel
            property and advance payment below.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Customer Name *</Label>
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="bg-background/60"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-background/60"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Phone *</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="bg-background/60 font-mono text-sm"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>WhatsApp</Label>
              <Input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="bg-background/60 font-mono text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Destination *</Label>
              <Input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="bg-background/60"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Departure City</Label>
              <Input
                value={departureCity}
                onChange={(e) => setDepartureCity(e.target.value)}
                className="bg-background/60"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Tour Package / Itinerary</Label>
              <Select value={packageTitle} onValueChange={setPackageTitle}>
                <SelectTrigger className="bg-background/60">
                  <SelectValue placeholder="Select package or custom" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={`${destination} Custom Holiday Package`}>
                    {destination} Custom Holiday Package
                  </SelectItem>
                  {packages.map((p) => (
                    <SelectItem key={p.id} value={p.title}>
                      {p.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Travel Start Date</Label>
              <DatePicker
                value={travelStartDate}
                onChange={setTravelStartDate}
                placeholder="Select start date"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Travel End Date</Label>
              <DatePicker
                value={travelEndDate}
                onChange={setTravelEndDate}
                placeholder="Select end date"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Adults</Label>
                <Input
                  type="number"
                  min={1}
                  value={adults}
                  onChange={(e) => setAdults(e.target.value)}
                  className="bg-background/60 font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Children</Label>
                <Input
                  type="number"
                  min={0}
                  value={children}
                  onChange={(e) => setChildren(e.target.value)}
                  className="bg-background/60 font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Trip Type</Label>
              <Select value={tripType} onValueChange={(v) => setTripType(v as TripType)}>
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRIP_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Hotel Category</Label>
              <Select
                value={hotelPreference}
                onValueChange={(v) => setHotelPreference(v as HotelPreference)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HOTEL_PREFERENCES.map((h) => (
                    <SelectItem key={h} value={h}>
                      {h}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Primary Contracted Hotel (Carried forward if linked)</Label>
              <EntityCombobox
                value={hotelId}
                onValueChange={(v) => {
                  setHotelId(v);
                  const matched = hotels.find((h) => h.id === v);
                  if (matched) setHotelName(matched.name);
                }}
                options={hotelOptions}
                placeholder={
                  carriedStays.length > 0
                    ? `Carry forward ${carriedStays.map((s) => s.name).join(" + ")}`
                    : "Select contracted hotel..."
                }
                searchPlaceholder="Search hotel by name or destination..."
                clearLabel="Carry forward quotation stays / custom name"
              />
              {carriedStays.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-emerald-700 dark:text-emerald-300">
                  <Hotel className="w-3.5 h-3.5 shrink-0" />
                  <span>Auto-carried into booking services:</span>
                  {carriedStays.map((st, idx) => (
                    <Badge key={idx} variant="outline" className="text-[10px] border-emerald-500/30">
                      {st.name} ({st.roomType})
                    </Badge>
                  ))}
                </div>
              )}
              {!hotelId && carriedStays.length === 0 && (
                <Input
                  value={hotelName}
                  onChange={(e) => setHotelName(e.target.value)}
                  placeholder="Or type hotel name if not in inventory..."
                  className="bg-background/60 mt-1.5"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Total Booking Amount ({settings.currency})</Label>
              <Input
                type="number"
                min={0}
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                className="bg-background/60 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Advance Paid ({settings.currency})</Label>
              <Input
                type="number"
                min={0}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="bg-background/60 font-mono"
              />
              <p className="text-[11px] text-muted-foreground font-mono">
                Balance Due:{" "}
                {formatCurrency(
                  Math.max(0, (Number(totalAmount) || 0) - (Number(paidAmount) || 0)),
                  settings.currency,
                )}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label>Booking Status</Label>
              <Select
                value={bookingStatus}
                onValueChange={(v) => setBookingStatus(v as BookingStatus)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Confirmed">Confirmed</SelectItem>
                  <SelectItem value="Vouchers Issued">Vouchers Issued</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Assigned Consultant</Label>
              <Select value={assignedToId} onValueChange={setAssignedToId}>
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {teamMembers
                    .filter((m) => m.active)
                    .map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Operations Coordinator</Label>
              <Select value={opsAssigneeId} onValueChange={setOpsAssigneeId}>
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Auto / Unassigned</SelectItem>
                  {teamMembers
                    .filter((m) => m.active)
                    .map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name} ({m.role})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Special Requests / Voucher Notes</Label>
              <Textarea
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Flight preferences, meal requirements, room upgrades..."
                className="bg-background/60 min-h-[70px] resize-none"
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} className="bg-emerald-600 hover:bg-emerald-500 text-white">
              {submitting ? "Creating..." : "Confirm & Create Booking"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
