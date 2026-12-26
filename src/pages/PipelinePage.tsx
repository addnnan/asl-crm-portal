import React, { useMemo, useState } from "react";
import { Calendar, GripVertical, MapPin, MoveRight, Plus, Search } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { LeadStatus } from "@/types/crm";
import {
  PIPELINE_STAGES,
  formatCurrency,
  formatPax,
  getInitials,
} from "@/utils/crmHelpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PriorityBadge, SourceBadge, TripTypeBadge } from "@/components/common/StatusBadge";
import { PipelineSkeleton } from "@/components/common/Skeletons";
import { LeadFormModal } from "@/components/leads/LeadFormModal";
import { LeadQuickDrawer } from "@/components/leads/LeadQuickDrawer";
import { useToast } from "@/hooks/use-toast";

export default function PipelinePage() {
  const { leads, leadOptions, leadLoading, leadError, refreshLeads, settings, getMemberById, updateLead } = useCrm();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStatus | null>(null);

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addDefaultStatus, setAddDefaultStatus] = useState<LeadStatus>("new");

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) || null,
    [leads, selectedLeadId],
  );

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (
        q &&
        !lead.name.toLowerCase().includes(q) &&
        !lead.destination.toLowerCase().includes(q) &&
        !lead.departureCity.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (sourceFilter !== "all" && lead.source !== sourceFilter) return false;
      if (assigneeFilter !== "all" && lead.assignedToId !== assigneeFilter) return false;
      return true;
    });
  }, [leads, search, sourceFilter, assigneeFilter]);

  const moveLeadToStage = async (leadId: string, nextStatus: LeadStatus) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.status === nextStatus) return;

    try {
      await updateLead(leadId, { status: nextStatus });
      const stageLabel = leadOptions.stages.find((stage) => stage.key === nextStatus)?.label || nextStatus;
      toast({
        title: "Stage updated",
        description: `${lead.name} (${lead.destination}) moved to ${stageLabel}.`,
      });
    } catch (error) {
      toast({ title: "Stage update failed", description: error instanceof Error ? error.message : "The stage was not changed.", variant: "destructive" });
    }
  };

  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    setDraggedLeadId(leadId);
    e.dataTransfer.setData("text/plain", leadId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = (e: React.DragEvent, stage: LeadStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || draggedLeadId;
    if (id) {
      void moveLeadToStage(id, stage);
    }
    setDraggedLeadId(null);
    setDragOverStage(null);
  };

  return (
    <div className="p-6 md:p-8 h-full flex flex-col gap-6 animate-in fade-in duration-300">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Enquiry Pipeline</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Drag and drop holiday enquiries across stages or click any card for quick details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search traveller, destination..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-card border-border/60 h-9"
            />
          </div>

          <Select value={sourceFilter} onValueChange={setSourceFilter}>
            <SelectTrigger className="w-[155px] bg-card border-border/60 h-9 text-xs">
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

          <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
            <SelectTrigger className="w-[155px] bg-card border-border/60 h-9 text-xs">
              <SelectValue placeholder="All Consultants" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Consultants</SelectItem>
              {leadOptions.assignees.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {leadError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <span>{leadError}</span>
          <Button variant="outline" size="sm" onClick={() => void refreshLeads().catch(() => undefined)}>
            Retry
          </Button>
        </div>
      )}
      {leadLoading ? (
        <PipelineSkeleton />
      ) : leadError ? (
        <div role="alert" className="py-12 text-center text-sm text-muted-foreground">
          Pipeline data could not be loaded.
        </div>
      ) : leads.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/60 bg-card/30 py-12 text-center">
          <p className="font-medium text-foreground">No enquiries in the pipeline yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Create a lead or add one in Django Admin.</p>
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto pb-4">
          <div className="flex gap-4 min-h-[540px] items-start">
            {leadOptions.stages.map((option) => {
              const stage = {
                ...option,
                ...PIPELINE_STAGES.find((item) => item.key === option.key),
                label: option.label,
              };
              const stageLeads = filteredLeads.filter((l) => l.status === stage.key);
              const stageBudget = stageLeads.reduce((sum, l) => sum + l.budget, 0);
              const isOver = dragOverStage === stage.key;

              return (
                <div
                  key={stage.key}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverStage(stage.key);
                  }}
                  onDragLeave={() => setDragOverStage(null)}
                  onDrop={(e) => handleDrop(e, stage.key)}
                  className={`w-[300px] shrink-0 rounded-xl bg-card/70 border border-border/60 border-t-4 ${
                    stage.accentClass
                  } flex flex-col max-h-[calc(100vh-230px)] transition-colors ${
                    isOver ? "ring-2 ring-primary/50 bg-primary/5" : ""
                  }`}
                >
                  <div className="p-3.5 border-b border-border/50 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-foreground truncate">
                          {stage.label}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-muted text-xs font-mono font-semibold text-foreground">
                          {stageLeads.length}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                        {formatCurrency(stageBudget, settings.currency)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-primary"
                      onClick={() => {
                        setAddDefaultStatus(stage.key);
                        setAddModalOpen(true);
                      }}
                      title={`Add enquiry to ${stage.label}`}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                    {stageLeads.length === 0 ? (
                      <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border/40 rounded-lg">
                        Drop enquiries here
                      </div>
                    ) : (
                      stageLeads.map((lead) => {
                        const assignee = getMemberById(lead.assignedToId);
                        return (
                          <div
                            key={lead.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, lead.id)}
                            onDragEnd={() => {
                              setDraggedLeadId(null);
                              setDragOverStage(null);
                            }}
                            onClick={() => setSelectedLeadId(lead.id)}
                            className={`bg-background/80 border border-border/60 rounded-lg p-3.5 cursor-pointer hover:border-primary/40 transition-all group space-y-2.5 ${
                              draggedLeadId === lead.id ? "opacity-50" : ""
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <GripVertical className="w-3.5 h-3.5 text-muted-foreground/40 shrink-0 cursor-grab" />
                                  <p className="font-semibold text-sm text-foreground truncate group-hover:text-primary">
                                    {lead.name}
                                  </p>
                                </div>
                                <p className="text-xs text-muted-foreground truncate pl-5 flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3 text-primary shrink-0" />
                                  {lead.destination} • From {lead.departureCity}
                                </p>
                              </div>
                              <PriorityBadge priority={lead.priority} />
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground font-mono">
                              <span>{lead.travelStartDate}</span>
                              <span>{formatPax(lead.adults, lead.children)}</span>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <TripTypeBadge tripType={lead.tripType} />
                                <SourceBadge source={lead.source} />
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">{lead.hotelPreference}</span>
                              <span className="font-mono font-semibold text-emerald-400">
                                {formatCurrency(lead.budget, settings.currency)}
                              </span>
                            </div>

                            <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {assignee ? (
                                  <>
                                    <span
                                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold border shrink-0 ${assignee.avatarColor}`}
                                    >
                                      {getInitials(assignee.name)}
                                    </span>
                                    <span className="truncate">{assignee.name.split(" ")[0]}</span>
                                  </>
                                ) : (
                                  <span className="italic">Unassigned</span>
                                )}
                              </div>

                              <div
                                className="flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {lead.followUpDate && (
                                  <span className="font-mono flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {lead.followUpDate.slice(5)}
                                  </span>
                                )}
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-6 w-6 text-muted-foreground hover:text-foreground"
                                      title="Move stage"
                                    >
                                      <MoveRight className="w-3.5 h-3.5" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="bg-card border-border/60">
                                    {leadOptions.stages.filter((s) => s.key !== lead.status).map((s) => (
                                      <DropdownMenuItem
                                        key={s.key}
                                        onClick={() => void moveLeadToStage(lead.id, s.key)}
                                        className="text-xs cursor-pointer"
                                      >
                                        Move to {s.label}
                                      </DropdownMenuItem>
                                    ))}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <LeadQuickDrawer
        lead={selectedLead}
        open={Boolean(selectedLead)}
        onOpenChange={(open) => {
          if (!open) setSelectedLeadId(null);
        }}
      />

      <LeadFormModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        defaultStatus={addDefaultStatus}
      />
    </div>
  );
}
