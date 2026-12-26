import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { format, formatDistanceToNow } from "date-fns";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarClock,
  Check,
  CheckCheck,
  Facebook,
  FileText,
  Mail,
  MessageCircle,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import { LeadStatus, WhatsAppConsentStatus } from "@/types/crm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import { DatePicker } from "@/components/common/DatePickers";
import {
  LeadScoreBadge,
  LeadStatusBadge,
  SourceBadge,
  TripTypeBadge,
} from "@/components/common/StatusBadge";
import { ConversationListSkeleton } from "@/components/common/Skeletons";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency, formatPax, getInitials, PIPELINE_STAGES } from "@/utils/crmHelpers";

const QUICK_REPLIES = [
  "Hi! I've shared your customized itinerary & hotel options—let me know your preferred dates.",
  "Your Kashmir package includes Dal Lake houseboat, Gulmarg sightseeing, and private Innova transfers.",
  "Could you confirm your departure city and number of adults/children so I can finalize the quote?",
];

export default function InboxPage() {
  const {
    conversations,
    whatsappTemplates,
    whatsappReminders,
    settings,
    getLeadById,
    getCustomerForLead,
    getMemberName,
    sendMessage,
    markConversationRead,
    updateLead,
    updateCustomerConsent,
    scheduleWhatsAppReminder,
    updateWhatsAppReminderStatus,
  } = useCrm();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(320);

  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedConvId, setSelectedConvId] = useState<string>(conversations[0]?.id || "");
  const [draft, setDraft] = useState("");

  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [remDate, setRemDate] = useState(
    new Date(Date.now() + 86400 * 1000).toISOString().slice(0, 10),
  );
  const [remTemplateName, setRemTemplateName] = useState(
    whatsappTemplates[0]?.name || "Follow-up Offer Check",
  );
  const [remMessage, setRemMessage] = useState("");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const filteredConvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...conversations]
      .sort(
        (a, b) =>
          new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime(),
      )
      .filter((conv) => {
        if (channelFilter === "unread" && conv.unreadCount === 0) return false;
        if (
          channelFilter !== "all" &&
          channelFilter !== "unread" &&
          conv.channel !== channelFilter
        ) {
          return false;
        }
        if (q) {
          const lead = getLeadById(conv.leadId);
          const matchLead =
            lead?.name.toLowerCase().includes(q) ||
            lead?.destination.toLowerCase().includes(q) ||
            lead?.phone.toLowerCase().includes(q);
          const matchMsg = conv.messages.some((m) => m.text.toLowerCase().includes(q));
          if (!matchLead && !matchMsg) return false;
        }
        return true;
      });
  }, [conversations, channelFilter, search, getLeadById]);

  const activeConv = useMemo(
    () =>
      conversations.find((c) => c.id === selectedConvId) || filteredConvs[0] || null,
    [conversations, selectedConvId, filteredConvs],
  );

  const activeLead = activeConv ? getLeadById(activeConv.leadId) : undefined;
  const activeCustomer = getCustomerForLead(activeLead);
  const leadReminders = activeLead
    ? whatsappReminders.filter((r) => r.leadId === activeLead.id && r.status === "Scheduled")
    : [];

  const interpolateTemplate = (body: string) => {
    if (!activeLead) return body;
    return body
      .replace(/\{customerName\}/g, activeLead.name)
      .replace(/\{destination\}/g, activeLead.destination)
      .replace(/\{departureCity\}/g, activeLead.departureCity)
      .replace(/\{hotelPreference\}/g, activeLead.hotelPreference);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConv?.id, activeConv?.messages.length]);

  const handleSelectConversation = (convId: string) => {
    setSelectedConvId(convId);
    markConversationRead(convId);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim()) return;
    sendMessage(activeConv.id, draft);
    setDraft("");
    toast({
      title: "Message sent (simulated)",
      description: `Delivered via ${activeConv.channel} local preview.`,
    });
  };

  return (
    <div className="p-4 md:p-6 max-w-[1440px] mx-auto h-[calc(100vh-4rem)] flex flex-col gap-4 animate-in fade-in duration-300">
      {/* Integration Notice Banner */}
      <div className="bg-amber-500/15 dark:bg-amber-500/10 border border-amber-600/30 dark:border-amber-500/25 rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-amber-900 dark:text-amber-300">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-300" />
          <span>
            <strong>Integration Placeholder:</strong> WhatsApp Business & Facebook Messenger APIs are
            not connected yet. Messages update local frontend state only.
          </span>
        </div>
        <Link to="/campaigns" className="text-primary hover:underline font-medium shrink-0">
          View Integration Settings &rarr;
        </Link>
      </div>

      {/* Main Unified Inbox Container */}
      <div className="flex-1 min-h-0 bg-card border border-border/60 rounded-xl shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Conversations List */}
        <div className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-border/50 flex flex-col min-h-0 max-h-[300px] lg:max-h-none">
          <div className="p-3.5 border-b border-border/50 space-y-2.5 bg-muted/20">
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search conversations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 bg-background/60 border-border/60 text-xs"
              />
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              {[
                { key: "all", label: "All" },
                { key: "WhatsApp", label: "WhatsApp" },
                { key: "Facebook Messenger", label: "Messenger" },
                { key: "unread", label: "Unread" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setChannelFilter(tab.key)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    channelFilter === tab.key
                      ? "bg-primary/15 text-primary border border-primary/25"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border/40">
            {isLoading ? (
              <ConversationListSkeleton />
            ) : filteredConvs.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                No conversations match your filter.
              </div>
            ) : (
              filteredConvs.map((conv) => {
                const lead = getLeadById(conv.leadId);
                const lastMsg = conv.messages[conv.messages.length - 1];
                const isSelected = activeConv?.id === conv.id;

                return (
                  <button
                    key={conv.id}
                    onClick={() => handleSelectConversation(conv.id)}
                    className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 ${
                      isSelected ? "bg-primary/10" : "hover:bg-muted/25"
                    }`}
                  >
                    <div className="relative shrink-0">
                      <div className="w-10 h-10 rounded-full bg-primary/15 border border-primary/25 text-primary flex items-center justify-center text-xs font-bold">
                        {getInitials(lead?.name || "LD")}
                      </div>
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border border-card flex items-center justify-center ${
                          conv.channel === "WhatsApp" ? "bg-emerald-500" : "bg-blue-500"
                        }`}
                      >
                        {conv.channel === "WhatsApp" ? (
                          <MessageCircle className="w-2.5 h-2.5 text-white" />
                        ) : (
                          <Facebook className="w-2.5 h-2.5 text-white" />
                        )}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground truncate">
                          {lead?.name || "Unknown Lead"}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                          {formatDistanceToNow(new Date(conv.lastMessageAt), { addSuffix: false })}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p className="text-xs text-muted-foreground truncate">
                          {lastMsg ? lastMsg.text : "Start a conversation..."}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-mono font-bold shrink-0">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Center: Message Thread */}
        <div className="lg:col-span-5 xl:col-span-6 flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-border/50">
          {activeConv && activeLead ? (
            <>
              <div className="px-5 py-3.5 border-b border-border/50 bg-muted/20 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground truncate">
                      {activeLead.name}
                    </h3>
                    <Badge
                      variant="outline"
                      className={
                        activeConv.channel === "WhatsApp"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px]"
                          : "bg-blue-500/10 text-blue-400 border-blue-500/20 text-[10px]"
                      }
                    >
                      {activeConv.channel}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {activeLead.destination} (from {activeLead.departureCity}) • {activeLead.phone}
                  </p>
                </div>
                <LeadStatusBadge status={activeLead.status} />
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-background/30">
                {activeConv.messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-xs">
                    <MessageCircle className="w-8 h-8 mb-2 opacity-25" />
                    No messages yet. Send a greeting below.
                  </div>
                ) : (
                  activeConv.messages.map((msg) => {
                    const isAgent = msg.sender === "agent";
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isAgent ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            isAgent
                              ? "bg-primary text-primary-foreground rounded-br-sm"
                              : "bg-card border border-border/60 text-foreground rounded-bl-sm"
                          }`}
                        >
                          <p>{msg.text}</p>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 px-1 text-[10px] text-muted-foreground font-mono">
                          <span>{msg.senderName}</span>
                          <span>•</span>
                          <span>{format(new Date(msg.timestamp), "h:mm a")}</span>
                          {isAgent &&
                            (msg.status === "read" ? (
                              <CheckCheck className="w-3 h-3 text-blue-400" />
                            ) : (
                              <Check className="w-3 h-3" />
                            ))}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Replies + Templates + Composer */}
              <div className="p-3.5 border-t border-border/50 bg-card space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setTemplateModalOpen(true)}
                    className="h-7 text-[11px] shrink-0 bg-primary/10 text-primary border-primary/25"
                  >
                    <FileText className="w-3 h-3 mr-1" />
                    Templates ({whatsappTemplates.length})
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const firstTpl = whatsappTemplates[0];
                      setRemTemplateName(firstTpl?.name || "Follow-up");
                      setRemMessage(
                        firstTpl ? interpolateTemplate(firstTpl.body) : `Follow up on ${activeLead.destination} trip.`,
                      );
                      setReminderModalOpen(true);
                    }}
                    className="h-7 text-[11px] shrink-0"
                  >
                    <CalendarClock className="w-3 h-3 mr-1" />
                    Schedule Reminder
                  </Button>
                  <Sparkles className="w-3.5 h-3.5 text-primary shrink-0 ml-1" />
                  {QUICK_REPLIES.map((snippet, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setDraft(snippet)}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground border border-border/50 whitespace-nowrap transition-colors"
                    >
                      {snippet.slice(0, 32)}...
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSend} className="flex items-center gap-2">
                  <Input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Reply via ${activeConv.channel} (local simulation)...`}
                    className="bg-background/60 border-border/60"
                  />
                  <Button type="submit" disabled={!draft.trim()} className="shrink-0">
                    <Send className="w-4 h-4 mr-1.5" />
                    Send
                  </Button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
              Select a conversation to view messages
            </div>
          )}
        </div>

        {/* Right: Customer Context Panel */}
        <div className="lg:col-span-3 hidden lg:flex flex-col p-4 space-y-4 overflow-y-auto bg-muted/10">
          {activeLead ? (
            <>
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Traveller Context
                </p>
                <h4 className="text-base font-bold text-foreground">{activeLead.name}</h4>
                <p className="text-xs text-primary font-medium">
                  {activeLead.destination} • From {activeLead.departureCity}
                </p>
              </div>

              <div className="space-y-2 text-xs bg-card border border-border/50 rounded-xl p-3.5">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span className="font-mono text-foreground">{activeLead.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-foreground truncate">{activeLead.email}</span>
                </div>
                <div className="pt-2 flex items-center justify-between gap-2 flex-wrap">
                  <TripTypeBadge tripType={activeLead.tripType} />
                  <SourceBadge source={activeLead.source} />
                  <LeadScoreBadge score={activeLead.leadScore} />
                </div>
              </div>

              <div className="bg-card border border-border/50 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Travel Dates</span>
                  <span className="font-mono text-foreground">{activeLead.travelStartDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pax</span>
                  <span className="font-mono text-foreground">
                    {formatPax(activeLead.adults, activeLead.children)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Hotel</span>
                  <span className="text-foreground">{activeLead.hotelPreference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Budget</span>
                  <span className="font-mono text-emerald-400 font-semibold">
                    {formatCurrency(activeLead.budget, settings.currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Consultant</span>
                  <span className="font-medium text-foreground">
                    {getMemberName(activeLead.assignedToId)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Follow-up</span>
                  <span className="font-mono text-foreground">
                    {activeLead.followUpDate || "None"}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs text-muted-foreground">Update Stage</span>
                <Select
                  value={activeLead.status}
                  onValueChange={(v) => {
                    void updateLead(activeLead.id, { status: v as LeadStatus })
                      .then(() => toast({ title: "Lead status updated" }))
                      .catch((error: unknown) =>
                        toast({
                          title: "Lead status update failed",
                          description: error instanceof Error ? error.message : "The stage was not changed.",
                          variant: "destructive",
                        }),
                      );
                  }}
                >
                  <SelectTrigger className="bg-background/60 h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PIPELINE_STAGES.map((s) => (
                      <SelectItem key={s.key} value={s.key}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* WhatsApp Consent Record */}
              {activeCustomer && (
                <div className="bg-card border border-border/50 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                      WhatsApp Consent
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {activeCustomer.whatsappConsent}
                    </Badge>
                  </div>
                  <Select
                    value={activeCustomer.whatsappConsent}
                    onValueChange={(v) => {
                      updateCustomerConsent(activeCustomer.id, v as WhatsAppConsentStatus);
                      toast({ title: `Consent set to ${v}` });
                    }}
                  >
                    <SelectTrigger className="bg-background/60 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Opted In">Opted In (Approved)</SelectItem>
                      <SelectItem value="Pending">Pending Confirmation</SelectItem>
                      <SelectItem value="Opted Out">Opted Out (Do Not Message)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Scheduled WhatsApp Reminders */}
              {leadReminders.length > 0 && (
                <div className="bg-card border border-border/50 rounded-xl p-3.5 space-y-2 text-xs">
                  <p className="font-semibold text-foreground flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-primary" />
                    Scheduled Reminders ({leadReminders.length})
                  </p>
                  {leadReminders.map((r) => (
                    <div key={r.id} className="p-2 rounded-lg bg-background/50 border border-border/40 space-y-1">
                      <div className="flex items-center justify-between font-mono text-[10px] text-primary">
                        <span>{r.scheduledFor}</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (activeConv) sendMessage(activeConv.id, r.message);
                            updateWhatsAppReminderStatus(r.id, "Sent");
                            toast({ title: "Simulated reminder sent to chat" });
                          }}
                          className="underline hover:text-foreground"
                        >
                          Send Now
                        </button>
                      </div>
                      <p className="text-muted-foreground line-clamp-2">{r.message}</p>
                    </div>
                  ))}
                </div>
              )}

              <Button asChild variant="outline" size="sm" className="w-full bg-card border-border/60">
                <Link to={`/leads/${activeLead.id}`}>
                  View Full Enquiry Profile
                  <ArrowUpRight className="w-3.5 h-3.5 ml-1.5" />
                </Link>
              </Button>
            </>
          ) : (
            <div className="text-xs text-muted-foreground">No lead selected</div>
          )}
        </div>
      </div>

      {/* WhatsApp Templates Picker Modal */}
      <Dialog open={templateModalOpen} onOpenChange={setTemplateModalOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>WhatsApp Message Templates (Simulated)</DialogTitle>
            <DialogDescription>
              Select a template to insert personalized travel details into the message composer.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto">
            {whatsappTemplates.map((tpl) => {
              const preview = interpolateTemplate(tpl.body);
              return (
                <div
                  key={tpl.id}
                  className="p-3 rounded-xl bg-background/50 border border-border/60 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{tpl.name}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {tpl.category}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">{preview}</p>
                  <div className="pt-1 flex justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => {
                        setDraft(preview);
                        setTemplateModalOpen(false);
                      }}
                    >
                      Insert Template
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* Schedule WhatsApp Follow-up Reminder Modal */}
      <Dialog open={reminderModalOpen} onOpenChange={setReminderModalOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Schedule WhatsApp Reminder (Simulated)</DialogTitle>
            <DialogDescription>
              Queue a follow-up WhatsApp message reminder for {activeLead?.name}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!activeLead || !remMessage.trim()) return;
              scheduleWhatsAppReminder({
                leadId: activeLead.id,
                customerName: activeLead.name,
                phone: activeLead.whatsapp || activeLead.phone,
                templateName: remTemplateName,
                message: remMessage.trim(),
                scheduledFor: remDate,
              });
              toast({
                title: "WhatsApp reminder scheduled",
                description: `Queued for ${activeLead.name} on ${remDate}.`,
              });
              setReminderModalOpen(false);
            }}
            className="space-y-4 mt-2"
          >
            <div className="space-y-1.5">
              <Label>Scheduled Date</Label>
              <DatePicker value={remDate} onChange={setRemDate} />
            </div>
            <div className="space-y-1.5">
              <Label>Message Template</Label>
              <Select
                value={remTemplateName}
                onValueChange={(v) => {
                  setRemTemplateName(v);
                  const found = whatsappTemplates.find((t) => t.name === v);
                  if (found) setRemMessage(interpolateTemplate(found.body));
                }}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {whatsappTemplates.map((t) => (
                    <SelectItem key={t.id} value={t.name}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Reminder Message</Label>
              <Textarea
                value={remMessage}
                onChange={(e) => setRemMessage(e.target.value)}
                required
                className="bg-background/60 min-h-[85px] text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReminderModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Reminder</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
