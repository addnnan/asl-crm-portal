import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { format, formatDistanceToNow } from "date-fns";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Edit,
  FileText,
  Hotel,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Phone,
  PlaneTakeoff,
  Plus,
  Send,
  Sparkles,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useAuth } from "@/context/AuthContext";
import { ActivityType, LeadStatus } from "@/types/crm";
import { formatCurrency, formatPax } from "@/utils/crmHelpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  LeadScoreBadge,
  LeadStatusBadge,
  PriorityBadge,
  QuotationStatusBadge,
  SourceBadge,
  TripTypeBadge,
} from "@/components/common/StatusBadge";
import { LeadProfileSkeleton } from "@/components/common/Skeletons";
import { DatePicker } from "@/components/common/DatePickers";
import { LeadFormModal } from "@/components/leads/LeadFormModal";
import { QuotationFormModal } from "@/components/quotations/QuotationFormModal";
import { ConvertToBookingModal } from "@/components/leads/ConvertToBookingModal";
import { useToast } from "@/hooks/use-toast";

export default function LeadDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const { user } = useAuth();
  const {
    getLeadById,
    quotations,
    bookings,
    leadOptions,
    settings,
    leadLoading,
    leadError,
    refreshLeads,
    updateLead,
    addLeadNote,
    addLeadInteraction,
    markLeadLost,
    convertLeadToCustomer,
  } = useCrm();

  const lead = getLeadById(id || null);

  const [editOpen, setEditOpen] = useState(false);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [convertingCustomer, setConvertingCustomer] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [interactionType, setInteractionType] = useState<
    Extract<ActivityType, "call" | "email" | "whatsapp" | "meeting">
  >("call");
  const [interactionSummary, setInteractionSummary] = useState("");
  const [followUpDateInput, setFollowUpDateInput] = useState("");
  const [lostDialogOpen, setLostDialogOpen] = useState(false);
  const [lostReason, setLostReason] = useState("");

  if (leadLoading) {
    return <LeadProfileSkeleton />;
  }

  if (!lead) {
    return (
      <div className="p-8 max-w-3xl mx-auto text-center space-y-4">
        <p className="text-lg font-semibold text-foreground">
          {leadError ? "Unable to load travel enquiry" : "Travel enquiry not found"}
        </p>
        <p className="text-sm text-muted-foreground">
          {leadError || "The requested enquiry record does not exist or may have been archived."}
        </p>
        {leadError && (
          <Button variant="outline" onClick={() => void refreshLeads().catch(() => undefined)}>
            Retry
          </Button>
        )}
        <Button asChild variant="outline">
          <Link to="/leads">Back to Enquiries Queue</Link>
        </Button>
      </div>
    );
  }

  const leadTasks = lead.activities.filter((activity) => activity.type === "task");
  const leadQuotations = quotations.filter((q) => q.leadId === lead.id);
  const leadBookings = bookings.filter((b) => b.leadId === lead.id);
  const linkedPkg = leadOptions.packages.find((pkg) => pkg.id === lead.packageId);
  const activeMembers = leadOptions.assignees;

  const handleStatusChange = async (nextStatus: LeadStatus) => {
    if (nextStatus === "lost") {
      setLostDialogOpen(true);
      return;
    }
    try {
      await updateLead(lead.id, { status: nextStatus });
      toast({
        title: "Status updated",
        description: `Enquiry moved to ${leadOptions.stages.find((s) => s.key === nextStatus)?.label || nextStatus}.`,
      });
    } catch (error) {
      toast({ title: "Status update failed", description: error instanceof Error ? error.message : "The stage was not changed.", variant: "destructive" });
    }
  };

  const handleAssigneeChange = async (val: string) => {
    const assignedToId = val === "unassigned" ? null : val;
    try {
      await updateLead(lead.id, { assignedToId });
      toast({ title: "Travel consultant reassigned" });
    } catch (error) {
      toast({ title: "Assignment failed", description: error instanceof Error ? error.message : "The lead was not reassigned.", variant: "destructive" });
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      await addLeadNote(lead.id, noteText);
      setNoteText("");
      toast({ title: "Note added to activity timeline" });
    } catch (error) {
      toast({ title: "Note could not be saved", description: error instanceof Error ? error.message : "The note was not saved.", variant: "destructive" });
    }
  };

  const handleLogInteraction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interactionSummary.trim()) return;
    try {
      await addLeadInteraction(lead.id, interactionType, interactionSummary);
      setInteractionSummary("");
      toast({ title: "Interaction logged", description: "Last contacted timestamp updated." });
    } catch (error) {
      toast({ title: "Interaction could not be saved", description: error instanceof Error ? error.message : "The interaction was not saved.", variant: "destructive" });
    }
  };

  const handleScheduleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetDate = followUpDateInput || lead.followUpDate || new Date().toISOString().slice(0, 10);
    try {
      await updateLead(lead.id, { followUpDate: targetDate });
      setFollowUpDateInput("");
      toast({ title: "Follow-up scheduled", description: `Follow-up set for ${targetDate}.` });
    } catch (error) {
      toast({ title: "Follow-up could not be saved", description: error instanceof Error ? error.message : "The follow-up was not saved.", variant: "destructive" });
    }
  };

  const handleMarkLost = async () => {
    try {
      await markLeadLost(lead.id, lostReason || "Closed lost");
      setLostDialogOpen(false);
      setLostReason("");
      toast({ title: "Enquiry marked as Lost" });
    } catch (error) {
      toast({ title: "Lead could not be marked lost", description: error instanceof Error ? error.message : "The lead was not changed.", variant: "destructive" });
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1280px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <Link
          to="/leads"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Enquiries Queue
        </Link>

        <div className="flex items-center gap-2 flex-wrap">
          {lead.customerId ? (
            <Button asChild variant="outline" size="sm" className="bg-card border-emerald-500/30 text-emerald-400">
              <Link to="/customers">
                <UserCheck className="w-4 h-4 mr-1.5" />
                Customer Linked
              </Link>
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={convertingCustomer}
              onClick={async () => {
                setConvertingCustomer(true);
                try {
                  const res = await convertLeadToCustomer(lead.id);
                  toast({
                    title: res.created ? "Converted to Customer" : "Matched Existing Customer",
                    description: `${res.customer.customerCode || res.customer.name} linked without duplication.`,
                  });
                } catch (err) {
                  toast({
                    title: "Customer conversion failed",
                    description: err instanceof Error ? err.message : "Could not convert lead.",
                    variant: "destructive",
                  });
                } finally {
                  setConvertingCustomer(false);
                }
              }}
              className="bg-card border-border/60"
            >
              <UserCheck className="w-4 h-4 mr-1.5 text-primary" />
              {convertingCustomer ? "Linking..." : "Convert to Customer"}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setQuoteModalOpen(true)}
            className="bg-card border-border/60"
          >
            <FileText className="w-4 h-4 mr-1.5 text-primary" />
            Create Quote
          </Button>
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)} className="bg-card border-border/60">
            <Edit className="w-4 h-4 mr-1.5" />
            Edit Enquiry
          </Button>
          {lead.status !== "converted" && (
            <Button
              size="sm"
              onClick={() => setBookingModalOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              Convert to Booking
            </Button>
          )}
          {lead.status !== "lost" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setLostDialogOpen(true)}
              className="border-red-500/30 text-red-400 hover:bg-red-500/10"
            >
              <XCircle className="w-4 h-4 mr-1.5" />
              Mark Lost
            </Button>
          )}
        </div>
      </div>

      {/* Signature Detail Header Card */}
      <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />

        <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-6 relative z-10">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-3xl font-bold text-foreground tracking-tight">{lead.name}</h1>
              <LeadStatusBadge status={lead.status} />
              <TripTypeBadge tripType={lead.tripType} />
              <SourceBadge source={lead.source} />
              <PriorityBadge priority={lead.priority} />
              <LeadScoreBadge score={lead.leadScore} />
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <span className="font-mono text-xs bg-muted/60 px-2.5 py-1 rounded border border-border/50">
                #TRV-{lead.leadNumber}
              </span>
              <div className="flex items-center gap-1.5 text-foreground font-medium">
                <MapPin className="w-4 h-4 text-primary" />
                <span>{lead.destination}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <PlaneTakeoff className="w-4 h-4 opacity-70" />
                <span>From {lead.departureCity}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 opacity-70" />
                <span className="font-mono text-xs">
                  {lead.travelStartDate} &rarr; {lead.travelEndDate}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4 opacity-70" />
                <span className="font-mono text-xs">{formatPax(lead.adults, lead.children)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Hotel className="w-4 h-4 opacity-70" />
                <span>{lead.hotelPreference}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-muted-foreground pt-1">
              <span className="flex items-center gap-1.5 font-mono">
                <Phone className="w-3.5 h-3.5" /> {lead.phone}
              </span>
              <span className="flex items-center gap-1.5 font-mono text-emerald-400">
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp: {lead.whatsapp}
              </span>
              <span className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> {lead.email}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6 shrink-0 bg-background/40 border border-border/50 rounded-xl px-5 py-3.5">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Est. Budget</p>
              <p className="text-xl font-bold font-mono text-emerald-400">
                {formatCurrency(lead.budget, settings.currency)}
              </p>
            </div>
            <div className="h-8 w-px bg-border/60" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Follow-up</p>
              <p className="text-sm font-mono font-medium text-foreground">
                {lead.followUpDate || "Not scheduled"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="glass-panel border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Enquiry Stage & Ownership</CardTitle>
              <CardDescription>Update pipeline stage or reassign travel consultant</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Pipeline Stage</Label>
                <Select value={lead.status} onValueChange={(v) => handleStatusChange(v as LeadStatus)}>
                  <SelectTrigger className="bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {leadOptions.stages.map((stage) => (
                      <SelectItem key={stage.key} value={stage.key}>
                        {stage.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Assigned Consultant</Label>
                <Select
                  value={lead.assignedToId || "unassigned"}
                  onValueChange={handleAssigneeChange}
                  disabled={user?.role === "Sales Executive"}
                >
                  <SelectTrigger className="bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {activeMembers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name} ({m.department})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="pt-2 border-t border-border/50 space-y-2.5 text-xs">
                {linkedPkg && (
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-muted-foreground shrink-0">Package</span>
                    <span className="text-foreground font-medium text-right">{linkedPkg.title}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Megaphone className="w-3.5 h-3.5" /> Campaign
                  </span>
                  <span
                    className="text-foreground font-medium text-right max-w-[190px] truncate"
                    title={lead.campaignName}
                  >
                    {lead.campaignName}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Captured
                  </span>
                  <span className="font-mono text-foreground">
                    {format(new Date(lead.createdAt), "MMM d, yyyy")}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5" /> Last Contacted
                  </span>
                  <span className="font-mono text-foreground">
                    {lead.lastContactedAt
                      ? formatDistanceToNow(new Date(lead.lastContactedAt), { addSuffix: true })
                      : "Never"}
                  </span>
                </div>
              </div>

              {lead.status === "lost" && lead.lostReason && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-300">
                  <span className="font-semibold block mb-0.5">Lost Reason:</span>
                  {lead.lostReason}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                Schedule Follow-up
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleScheduleFollowUp} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="followup-date" className="text-xs">Follow-up Date</Label>
                  <DatePicker
                    id="followup-date"
                    value={followUpDateInput || lead.followUpDate || ""}
                    onChange={(val) => setFollowUpDateInput(val)}
                    placeholder="Select follow-up date"
                    clearable
                  />
                </div>
                <Button type="submit" size="sm" className="w-full">
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  Schedule Follow-up
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Column Tabs */}
        <div className="lg:col-span-8">
          <Tabs defaultValue="timeline" className="w-full">
            <TabsList className="bg-muted/50 p-1 rounded-xl mb-5 border border-border/50 flex-wrap h-auto">
              <TabsTrigger value="timeline" className="rounded-lg px-4 data-[state=active]:bg-card">
                Timeline
                <span className="ml-2 bg-primary/20 text-primary text-[10px] py-0.5 px-2 rounded-full font-bold">
                  {lead.activities.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="notes" className="rounded-lg px-4 data-[state=active]:bg-card">
                Notes & Outreach
                <span className="ml-2 bg-muted-foreground/20 text-muted-foreground text-[10px] py-0.5 px-2 rounded-full font-bold">
                  {lead.notes.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="quotes" className="rounded-lg px-4 data-[state=active]:bg-card">
                Quotes & Bookings
                <span className="ml-2 bg-muted-foreground/20 text-muted-foreground text-[10px] py-0.5 px-2 rounded-full font-bold">
                  {leadQuotations.length + leadBookings.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="tasks" className="rounded-lg px-4 data-[state=active]:bg-card">
                Follow-ups
                <span className="ml-2 bg-muted-foreground/20 text-muted-foreground text-[10px] py-0.5 px-2 rounded-full font-bold">
                  {leadTasks.length}
                </span>
              </TabsTrigger>
            </TabsList>

            {/* Activity Timeline */}
            <TabsContent value="timeline" className="space-y-4 outline-none">
              <Card className="bg-card border-border/60">
                <CardHeader className="pb-3 border-b border-border/50">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    Complete Enquiry Timeline
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-5">
                  <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-border">
                    {lead.activities.map((act) => (
                      <div key={act.id} className="relative">
                        <span className="absolute -left-[22px] top-1.5 w-3 h-3 rounded-full bg-primary/20 border-2 border-primary" />
                        <div className="bg-background/40 border border-border/50 rounded-xl p-3.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-foreground">{act.title}</span>
                            <span className="text-[11px] font-mono text-muted-foreground">
                              {format(new Date(act.timestamp), "MMM d, yyyy • h:mm a")}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                            {act.description}
                          </p>
                          <p className="text-[11px] text-primary/80 mt-2">By {act.actor}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Notes & Outreach */}
            <TabsContent value="notes" className="space-y-5 outline-none">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Card className="bg-card border-border/60">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-primary" />
                      Add Internal Note
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleAddNote} className="space-y-3">
                      <Textarea
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Hotel preferences, flight timings, visa status, meal notes..."
                        className="min-h-[100px] bg-background/50 resize-none"
                        required
                      />
                      <Button type="submit" size="sm" className="w-full">
                        Save Note
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border/60">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Send className="w-4 h-4 text-emerald-400" />
                      Log Customer Interaction
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleLogInteraction} className="space-y-3">
                      <Select
                        value={interactionType}
                        onValueChange={(v) => setInteractionType(v as typeof interactionType)}
                      >
                        <SelectTrigger className="bg-background/50">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="call">Phone Call</SelectItem>
                          <SelectItem value="whatsapp">WhatsApp Outreach</SelectItem>
                          <SelectItem value="email">Itinerary Email</SelectItem>
                          <SelectItem value="meeting">Consultation Call</SelectItem>
                        </SelectContent>
                      </Select>
                      <Textarea
                        value={interactionSummary}
                        onChange={(e) => setInteractionSummary(e.target.value)}
                        placeholder="Summarize customer feedback on package or dates..."
                        className="min-h-[60px] bg-background/50 resize-none"
                        required
                      />
                      <Button type="submit" size="sm" variant="secondary" className="w-full">
                        Log Interaction
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-3">
                {lead.notes.length > 0 ? (
                  lead.notes.map((note) => (
                    <div
                      key={note.id}
                      className="bg-card border border-border/50 rounded-xl p-4 flex gap-3.5"
                    >
                      <div className="w-9 h-9 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                        {note.author.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline mb-1">
                          <span className="font-medium text-sm text-foreground">{note.author}</span>
                          <span className="text-xs text-muted-foreground font-mono">
                            {format(new Date(note.createdAt), "MMM d, h:mm a")}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                          {note.text}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 text-muted-foreground bg-card/30 rounded-xl border border-dashed border-border/60 text-sm">
                    No notes yet. Add a note above to document travel preferences.
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Linked Quotations & Bookings */}
            <TabsContent value="quotes" className="space-y-5 outline-none">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" /> Quotations ({leadQuotations.length})
                </h3>
                <Button size="sm" variant="outline" disabled title="Quotation API is part of a later milestone">
                  <Plus className="w-3.5 h-3.5 mr-1.5" /> New Quote
                </Button>
              </div>

              {leadQuotations.length > 0 ? (
                <div className="space-y-3">
                  {leadQuotations.map((qt) => (
                    <div
                      key={qt.id}
                      className="bg-card border border-border/60 rounded-xl p-4 flex items-center justify-between gap-4 flex-wrap"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-primary font-semibold">
                            #{qt.quoteNumber}
                          </span>
                          <QuotationStatusBadge status={qt.status} />
                        </div>
                        <p className="text-sm font-medium text-foreground mt-1">{qt.packageTitle}</p>
                        <p className="text-xs text-muted-foreground">
                          Valid until {qt.validUntil} • {formatPax(qt.adults, qt.children)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-base font-bold text-emerald-400">
                          {formatCurrency(qt.totalAmount, settings.currency)}
                        </p>
                        <Link to="/quotations" className="text-xs text-primary hover:underline">
                          Manage in Quotations &rarr;
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground bg-card/30 rounded-xl border border-dashed border-border/60 text-xs">
                  No quotations created for this enquiry yet.
                </div>
              )}

              <div className="pt-2 space-y-3">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-emerald-400" /> Bookings ({leadBookings.length})
                </h3>
                {leadBookings.length > 0 ? (
                  leadBookings.map((bk) => (
                    <div
                      key={bk.id}
                      className="bg-card border border-emerald-500/30 rounded-xl p-4 flex items-center justify-between gap-4 flex-wrap"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-emerald-400 font-semibold">
                            #{bk.bookingNumber}
                          </span>
                          <BookingStatusBadge status={bk.bookingStatus} />
                        </div>
                        <p className="text-sm font-medium text-foreground mt-1">{bk.hotelName}</p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {bk.travelStartDate} &rarr; {bk.travelEndDate}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-base font-bold text-foreground">
                          {formatCurrency(bk.totalAmount, settings.currency)}
                        </p>
                        <Link to="/bookings" className="text-xs text-primary hover:underline">
                          View in Bookings &rarr;
                        </Link>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground bg-card/30 rounded-xl border border-dashed border-border/60 text-xs">
                    Not converted to a booking yet. Click &ldquo;Convert to Booking&rdquo; above when ready.
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Follow-ups */}
            <TabsContent value="tasks" className="space-y-3 outline-none">
              {leadTasks.length > 0 ? (
                leadTasks.map((activity) => (
                  <div
                    key={activity.id}
                    className="bg-card border border-border/60 rounded-xl p-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{activity.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {activity.description || activity.timestamp}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(activity.timestamp), "MMM d, yyyy h:mm a")}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-muted-foreground bg-card/30 rounded-xl border border-dashed border-border/60 text-sm">
                  No follow-up history for this enquiry yet.
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <LeadFormModal open={editOpen} onOpenChange={setEditOpen} lead={lead} />
      <QuotationFormModal open={quoteModalOpen} onOpenChange={setQuoteModalOpen} defaultLead={lead} />
      <ConvertToBookingModal open={bookingModalOpen} onOpenChange={setBookingModalOpen} lead={lead} />

      <Dialog open={lostDialogOpen} onOpenChange={setLostDialogOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Mark Enquiry as Lost</DialogTitle>
            <DialogDescription>
              Capture why {lead.name} did not book their {lead.destination} trip.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="lost-reason">Lost Reason</Label>
            <Textarea
              id="lost-reason"
              value={lostReason}
              onChange={(e) => setLostReason(e.target.value)}
              placeholder="e.g., Postponed travel dates, budget mismatch, booked elsewhere..."
              className="bg-background/60 min-h-[90px] resize-none"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLostDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleMarkLost()}
            >
              Confirm Lost
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
