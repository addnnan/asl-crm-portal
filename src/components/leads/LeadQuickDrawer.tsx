import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Hotel,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Users,
} from "lucide-react";
import { Lead, LeadStatus } from "@/types/crm";
import { useCrm } from "@/context/CrmContext";
import { useAuth } from "@/context/AuthContext";
import { formatCurrency, formatPax } from "@/utils/crmHelpers";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LeadScoreBadge,
  LeadStatusBadge,
  PriorityBadge,
  SourceBadge,
  TripTypeBadge,
} from "@/components/common/StatusBadge";
import { ConvertToBookingModal } from "@/components/leads/ConvertToBookingModal";
import { useToast } from "@/hooks/use-toast";

interface LeadQuickDrawerProps {
  lead: Lead | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LeadQuickDrawer({ lead, open, onOpenChange }: LeadQuickDrawerProps) {
  const { leadOptions, settings, updateLead, addLeadNote } = useCrm();
  const { user } = useAuth();
  const { toast } = useToast();
  const [quickNote, setQuickNote] = useState("");
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  if (!lead) return null;
  const activeMembers = leadOptions.assignees;

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNote.trim()) return;
    try {
      await addLeadNote(lead.id, quickNote);
      setQuickNote("");
      toast({ title: "Quick note added" });
    } catch (error) {
      toast({ title: "Note could not be saved", description: error instanceof Error ? error.message : "The note was not saved.", variant: "destructive" });
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="bg-card border-border/60 w-full sm:max-w-[460px] overflow-y-auto">
          <SheetHeader className="pb-4 border-b border-border/50">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs text-muted-foreground">#TRV-{lead.leadNumber}</span>
              <LeadStatusBadge status={lead.status} />
              <TripTypeBadge tripType={lead.tripType} />
              <PriorityBadge priority={lead.priority} />
            </div>
            <SheetTitle className="text-xl pt-1">{lead.name}</SheetTitle>
            <SheetDescription className="flex items-center gap-2 text-foreground/80">
              <MapPin className="w-3.5 h-3.5 text-primary" />
              {lead.destination} (from {lead.departureCity})
            </SheetDescription>
          </SheetHeader>

          <div className="py-5 space-y-5">
            <div className="flex items-center justify-between bg-background/50 border border-border/50 rounded-xl p-3.5">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Budget</p>
                <p className="text-lg font-bold font-mono text-emerald-400">
                  {formatCurrency(lead.budget, settings.currency)}
                </p>
              </div>
              <LeadScoreBadge score={lead.leadScore} />
            </div>

            <div className="space-y-2 text-xs bg-background/30 border border-border/40 rounded-xl p-3.5">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Calendar className="w-3.5 h-3.5 text-primary" />
                <span className="font-mono text-foreground">
                  {lead.travelStartDate} &rarr; {lead.travelEndDate}
                </span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Users className="w-3.5 h-3.5" />
                <span className="font-mono text-foreground">{formatPax(lead.adults, lead.children)}</span>
                <span>•</span>
                <Hotel className="w-3.5 h-3.5" />
                <span className="text-foreground">{lead.hotelPreference}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="w-3.5 h-3.5" />
                <span className="font-mono text-foreground">{lead.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="w-3.5 h-3.5" />
                <span className="text-foreground">{lead.email}</span>
              </div>
              <div className="pt-1 flex items-center gap-2">
                <SourceBadge source={lead.source} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Stage</Label>
                <Select
                  value={lead.status}
                  onValueChange={(v) => {
                    void updateLead(lead.id, { status: v as LeadStatus })
                      .then(() => toast({ title: "Pipeline stage updated" }))
                      .catch((error: unknown) =>
                        toast({ title: "Stage update failed", description: error instanceof Error ? error.message : "The stage was not changed.", variant: "destructive" }),
                      );
                  }}
                >
                  <SelectTrigger className="bg-background/60 h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {leadOptions.stages.map((s) => (
                      <SelectItem key={s.key} value={s.key}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Consultant</Label>
                <Select
                  value={lead.assignedToId || "unassigned"}
                  disabled={user?.role === "Sales Executive"}
                  onValueChange={(v) => {
                    void updateLead(lead.id, { assignedToId: v === "unassigned" ? null : v })
                      .then(() => toast({ title: "Consultant reassigned" }))
                      .catch((error: unknown) =>
                        toast({ title: "Assignment failed", description: error instanceof Error ? error.message : "The lead was not reassigned.", variant: "destructive" }),
                      );
                  }}
                >
                  <SelectTrigger className="bg-background/60 h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {activeMembers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <form onSubmit={handleAddNote} className="space-y-2.5 pt-2 border-t border-border/50">
              <Label className="text-xs flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-primary" />
                Quick Note
              </Label>
              <Textarea
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
                placeholder="Log itinerary preferences or call notes..."
                className="bg-background/60 min-h-[75px] resize-none text-xs"
              />
              <Button type="submit" size="sm" variant="secondary" className="w-full h-8 text-xs">
                Add Note
              </Button>
            </form>

            {lead.notes.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Latest Note
                </p>
                <div className="bg-background/40 border border-border/50 rounded-lg p-3 text-xs text-muted-foreground">
                  <p className="text-foreground">{lead.notes[0].text}</p>
                  <p className="text-[11px] mt-1.5 opacity-70">— {lead.notes[0].author}</p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {lead.status !== "converted" && (
                <Button
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white"
                  onClick={() => setBookingModalOpen(true)}
                >
                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                  Convert to Booking
                </Button>
              )}
              <Button asChild variant="outline" className="w-full">
                <Link to={`/leads/${lead.id}`}>
                  Open Full Enquiry Profile
                  <ArrowUpRight className="w-4 h-4 ml-1.5" />
                </Link>
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <ConvertToBookingModal
        open={bookingModalOpen}
        onOpenChange={setBookingModalOpen}
        lead={lead}
      />
    </>
  );
}
