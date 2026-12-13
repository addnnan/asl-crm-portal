import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, UserCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  HotelPreference,
  Lead,
  LeadPriority,
  LeadSource,
  LeadStatus,
  TripType,
} from "@/types/crm";
import { useCrm } from "@/context/CrmContext";
import {
  DEPARTURE_CITIES,
  HOTEL_PREFERENCES,
  LEAD_PRIORITIES,
  LEAD_SOURCES,
  PIPELINE_STAGES,
  POPULAR_DESTINATIONS,
  TRIP_TYPES,
} from "@/utils/crmHelpers";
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

const leadSchema = z.object({
  name: z.string().trim().min(2, "Customer name must be at least 2 characters"),
  phone: z.string().trim().min(7, "Enter a valid phone number"),
  whatsapp: z.string().trim().optional(),
  email: z.string().trim().email("Enter a valid email address"),
  destination: z.string().trim().min(2, "Select or enter destination"),
  departureCity: z.string().trim().min(2, "Enter departure city"),
  travelStartDate: z.string().min(1, "Select travel start date"),
  travelEndDate: z.string().min(1, "Select travel end date"),
  adults: z.coerce.number().min(1, "At least 1 adult"),
  children: z.coerce.number().min(0),
  tripType: z.enum(["Family", "Honeymoon", "Solo", "Group", "Corporate"]),
  hotelPreference: z.enum(["3-Star", "4-Star", "5-Star", "Luxury Resort", "Houseboat / Boutique"]),
  budget: z.coerce.number().min(0),
  packageId: z.string(),
  source: z.enum(["Facebook Lead Ads", "WhatsApp Business", "Manual Entry", "Website Form"]),
  campaignId: z.string().min(1, "Select a campaign"),
  status: z.enum([
    "new",
    "contacted",
    "interested",
    "qualified",
    "proposal_sent",
    "negotiation",
    "converted",
    "lost",
  ]),
  priority: z.enum(["high", "medium", "low"]),
  assignedToId: z.string(),
  leadScore: z.coerce.number().min(1).max(100),
  followUpDate: z.string().optional(),
  initialNote: z.string().optional(),
});

type LeadFormValues = z.infer<typeof leadSchema>;

interface LeadFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead?: Lead | null;
  defaultStatus?: LeadStatus;
  defaultDestination?: string;
  defaultPackageId?: string;
}

export function LeadFormModal({
  open,
  onOpenChange,
  lead,
  defaultStatus = "new",
  defaultDestination,
  defaultPackageId,
}: LeadFormModalProps) {
  const { campaigns, packages, teamMembers, addLead, updateLead, findDuplicateCustomers } = useCrm();
  const { toast } = useToast();
  const isEditing = Boolean(lead);
  const [linkedCustomerId, setLinkedCustomerId] = useState<string | null>(null);

  const activeReps = teamMembers.filter((m) => m.active);
  const defaultStart = new Date(Date.now() + 20 * 86400 * 1000).toISOString().slice(0, 10);
  const defaultEnd = new Date(Date.now() + 25 * 86400 * 1000).toISOString().slice(0, 10);

  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      name: "",
      phone: "",
      whatsapp: "",
      email: "",
      destination: defaultDestination || "Kashmir",
      departureCity: "Mumbai",
      travelStartDate: defaultStart,
      travelEndDate: defaultEnd,
      adults: 2,
      children: 0,
      tripType: "Family",
      hotelPreference: "4-Star",
      budget: 110000,
      packageId: defaultPackageId || "none",
      source: "Manual Entry",
      campaignId: campaigns[0]?.id || "cmp-5",
      status: defaultStatus,
      priority: "medium",
      assignedToId: "unassigned",
      leadScore: 75,
      followUpDate: new Date().toISOString().slice(0, 10),
      initialNote: "",
    },
  });

  const watchedPhone = form.watch("phone");
  const watchedWhatsapp = form.watch("whatsapp");
  const watchedEmail = form.watch("email");

  const duplicateMatches = useMemo(() => {
    if (isEditing || !open) return [];
    return findDuplicateCustomers({
      phone: watchedPhone,
      whatsapp: watchedWhatsapp,
      email: watchedEmail,
    });
  }, [isEditing, open, watchedPhone, watchedWhatsapp, watchedEmail, findDuplicateCustomers]);

  useEffect(() => {
    if (open) {
      setLinkedCustomerId(lead?.customerId || null);
      if (lead) {
        form.reset({
          name: lead.name,
          phone: lead.phone,
          whatsapp: lead.whatsapp,
          email: lead.email,
          destination: lead.destination,
          departureCity: lead.departureCity,
          travelStartDate: lead.travelStartDate,
          travelEndDate: lead.travelEndDate,
          adults: lead.adults,
          children: lead.children,
          tripType: lead.tripType,
          hotelPreference: lead.hotelPreference,
          budget: lead.budget,
          packageId: lead.packageId || "none",
          source: lead.source,
          campaignId: lead.campaignId,
          status: lead.status,
          priority: lead.priority,
          assignedToId: lead.assignedToId || "unassigned",
          leadScore: lead.leadScore,
          followUpDate: lead.followUpDate || "",
          initialNote: "",
        });
      } else {
        form.reset({
          name: "",
          phone: "",
          whatsapp: "",
          email: "",
          destination: defaultDestination || "Kashmir",
          departureCity: "Mumbai",
          travelStartDate: defaultStart,
          travelEndDate: defaultEnd,
          adults: 2,
          children: 0,
          tripType: "Family",
          hotelPreference: "4-Star",
          budget: 115000,
          packageId: defaultPackageId || "none",
          source: "Manual Entry",
          campaignId: campaigns.find((c) => c.source === "Manual Entry")?.id || campaigns[0]?.id || "",
          status: defaultStatus,
          priority: "medium",
          assignedToId: activeReps[0]?.id || "unassigned",
          leadScore: 75,
          followUpDate: new Date().toISOString().slice(0, 10),
          initialNote: "",
        });
      }
    }
  }, [open, lead, defaultStatus, defaultDestination, defaultPackageId]);

  const onSubmit = (values: LeadFormValues) => {
    const assignedToId = values.assignedToId === "unassigned" ? null : values.assignedToId;
    const packageId = values.packageId === "none" ? null : values.packageId;
    const whatsapp = values.whatsapp?.trim() || values.phone;

    if (lead) {
      updateLead(
        lead.id,
        {
          name: values.name,
          phone: values.phone,
          whatsapp,
          email: values.email,
          destination: values.destination,
          departureCity: values.departureCity,
          travelStartDate: values.travelStartDate,
          travelEndDate: values.travelEndDate,
          adults: values.adults,
          children: values.children,
          tripType: values.tripType as TripType,
          hotelPreference: values.hotelPreference as HotelPreference,
          budget: values.budget,
          packageId,
          source: values.source as LeadSource,
          campaignId: values.campaignId,
          status: values.status as LeadStatus,
          priority: values.priority as LeadPriority,
          assignedToId,
          leadScore: values.leadScore,
          followUpDate: values.followUpDate || null,
        },
        "Travel Enquiry Updated",
      );
      toast({
        title: "Enquiry updated",
        description: `${values.name} (${values.destination}) updated.`,
      });
    } else {
      const created = addLead({
        customerId: linkedCustomerId,
        name: values.name,
        phone: values.phone,
        whatsapp,
        email: values.email,
        destination: values.destination,
        departureCity: values.departureCity,
        travelStartDate: values.travelStartDate,
        travelEndDate: values.travelEndDate,
        adults: values.adults,
        children: values.children,
        tripType: values.tripType as TripType,
        hotelPreference: values.hotelPreference as HotelPreference,
        budget: values.budget,
        packageId,
        source: values.source as LeadSource,
        campaignId: values.campaignId,
        status: values.status as LeadStatus,
        priority: values.priority as LeadPriority,
        assignedToId,
        leadScore: values.leadScore,
        followUpDate: values.followUpDate || null,
        initialNote: values.initialNote,
      });
      toast({
        title: "New travel enquiry added",
        description: `${created.name} (#TRV-${created.leadNumber}) for ${created.destination}.`,
      });
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border/60 sm:max-w-[720px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? `Edit Travel Enquiry — ${lead?.name}` : "Add Travel Enquiry"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update traveller contact details, itinerary dates, hotel preference, and consultant assignment."
              : "Capture a new customer holiday enquiry with destination, travel dates, and budget details."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          {!isEditing && duplicateMatches.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-500/15 dark:bg-amber-500/10 border border-amber-600/30 dark:border-amber-500/25 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
                Existing Customer Detected ({duplicateMatches[0].customerCode})
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-foreground">
                  <strong>{duplicateMatches[0].name}</strong> • {duplicateMatches[0].phone} •{" "}
                  {duplicateMatches[0].email}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs bg-background"
                  onClick={() => {
                    const c = duplicateMatches[0];
                    setLinkedCustomerId(c.id);
                    form.setValue("name", c.name);
                    form.setValue("phone", c.phone);
                    form.setValue("whatsapp", c.whatsapp);
                    form.setValue("email", c.email);
                    if (c.city) form.setValue("departureCity", c.city);
                    toast({ title: `Linked to customer ${c.customerCode}` });
                  }}
                >
                  <UserCheck className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                  {linkedCustomerId === duplicateMatches[0].id ? "Linked" : "Link Existing Profile"}
                </Button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="lead-name">Customer Name *</Label>
              <Input
                id="lead-name"
                placeholder="e.g., Aarav & Meera Kapoor"
                className="bg-background/60"
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-email">Email Address *</Label>
              <Input
                id="lead-email"
                type="email"
                placeholder="customer@gmail.com"
                className="bg-background/60"
                {...form.register("email")}
              />
              {form.formState.errors.email && (
                <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-phone">Phone Number *</Label>
              <Input
                id="lead-phone"
                placeholder="+91 98204 11882"
                className="bg-background/60 font-mono text-sm"
                {...form.register("phone")}
              />
              {form.formState.errors.phone && (
                <p className="text-xs text-destructive">{form.formState.errors.phone.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-whatsapp">WhatsApp Number</Label>
              <Input
                id="lead-whatsapp"
                placeholder="Same as phone if blank"
                className="bg-background/60 font-mono text-sm"
                {...form.register("whatsapp")}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Destination *</Label>
              <Select
                value={form.watch("destination")}
                onValueChange={(v) => form.setValue("destination", v)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue placeholder="Select destination" />
                </SelectTrigger>
                <SelectContent>
                  {POPULAR_DESTINATIONS.map((dest) => (
                    <SelectItem key={dest} value={dest}>
                      {dest}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Departure City *</Label>
              <Select
                value={form.watch("departureCity")}
                onValueChange={(v) => form.setValue("departureCity", v)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue placeholder="Select departure city" />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTURE_CITIES.map((city) => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="travel-start">Travel Start Date *</Label>
              <DatePicker
                id="travel-start"
                value={form.watch("travelStartDate")}
                onChange={(val) => form.setValue("travelStartDate", val, { shouldValidate: true })}
                placeholder="Select start date"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="travel-end">Travel End Date *</Label>
              <DatePicker
                id="travel-end"
                value={form.watch("travelEndDate")}
                onChange={(val) => form.setValue("travelEndDate", val, { shouldValidate: true })}
                placeholder="Select end date"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="lead-adults">Adults *</Label>
                <Input
                  id="lead-adults"
                  type="number"
                  min={1}
                  className="bg-background/60 font-mono"
                  {...form.register("adults")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-children">Children</Label>
                <Input
                  id="lead-children"
                  type="number"
                  min={0}
                  className="bg-background/60 font-mono"
                  {...form.register("children")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Trip Type</Label>
              <Select
                value={form.watch("tripType")}
                onValueChange={(v) => form.setValue("tripType", v as TripType)}
              >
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
              <Label>Hotel Preference</Label>
              <Select
                value={form.watch("hotelPreference")}
                onValueChange={(v) => form.setValue("hotelPreference", v as HotelPreference)}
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

            <div className="space-y-1.5">
              <Label htmlFor="lead-budget">Estimated Budget</Label>
              <Input
                id="lead-budget"
                type="number"
                min={0}
                step={1000}
                className="bg-background/60 font-mono"
                {...form.register("budget")}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Interested Tour Package</Label>
              <Select
                value={form.watch("packageId")}
                onValueChange={(v) => form.setValue("packageId", v)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue placeholder="Custom / None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Custom / Flexible Itinerary</SelectItem>
                  {packages.map((pkg) => (
                    <SelectItem key={pkg.id} value={pkg.id}>
                      {pkg.destination} — {pkg.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Lead Source</Label>
              <Select
                value={form.watch("source")}
                onValueChange={(v) => form.setValue("source", v as LeadSource)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEAD_SOURCES.map((src) => (
                    <SelectItem key={src} value={src}>
                      {src}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Campaign</Label>
              <Select
                value={form.watch("campaignId")}
                onValueChange={(v) => form.setValue("campaignId", v)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue placeholder="Select campaign" />
                </SelectTrigger>
                <SelectContent>
                  {campaigns.map((cmp) => (
                    <SelectItem key={cmp.id} value={cmp.id}>
                      {cmp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Pipeline Status</Label>
              <Select
                value={form.watch("status")}
                onValueChange={(v) => form.setValue("status", v as LeadStatus)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PIPELINE_STAGES.map((stage) => (
                    <SelectItem key={stage.key} value={stage.key}>
                      {stage.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Assigned Consultant</Label>
              <Select
                value={form.watch("assignedToId")}
                onValueChange={(v) => form.setValue("assignedToId", v)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {activeReps.map((member) => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.name} ({member.department})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select
                  value={form.watch("priority")}
                  onValueChange={(v) => form.setValue("priority", v as LeadPriority)}
                >
                  <SelectTrigger className="bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LEAD_PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p} className="capitalize">
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-followup">Follow-up Date</Label>
                <DatePicker
                  id="lead-followup"
                  value={form.watch("followUpDate")}
                  onChange={(val) => form.setValue("followUpDate", val)}
                  placeholder="Optional follow-up"
                  clearable
                />
              </div>
            </div>

            {!isEditing && (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="lead-note">Special Requirements / Initial Note</Label>
                <Textarea
                  id="lead-note"
                  placeholder="Houseboat stay, flight inclusion, meal preference, sightseeing notes..."
                  className="bg-background/60 min-h-[75px] resize-none"
                  {...form.register("initialNote")}
                />
              </div>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="bg-background/60 border-border/60"
            >
              Cancel
            </Button>
            <Button type="submit" className="bg-primary text-primary-foreground">
              {isEditing ? "Save Changes" : "Create Enquiry"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
