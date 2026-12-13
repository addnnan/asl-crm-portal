import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Layers,
  Moon,
  Play,
  Shield,
  Sun,
  Users,
  Workflow,
  XCircle,
} from "lucide-react";
import {
  CRM_MODULES,
  JOURNEY_STEPS,
  ModuleGuideItem,
  ROLE_GUIDES,
} from "@/data/guideData";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { LeadStatusBadge, RoleBadge } from "@/components/common/StatusBadge";
import { GuideStepPreview, SandboxDemo } from "@/components/guide/GuideStepPreview";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type GuideSection = "journey" | "roles" | "modules" | "overview" | "sandbox";

const SIMPLE_FLOW = [
  { title: "1. Enquiry", desc: "Customer asks for a trip (Facebook, WhatsApp, or Call)" },
  { title: "2. Follow-up", desc: "Executive calls, chats & confirms travel wishes" },
  { title: "3. Plan & Quote", desc: "Day-wise trip plan & ₹40,000 customer quote PDF" },
  { title: "4. Booking", desc: "Customer approves & pays 50% advance to confirm" },
  { title: "5. Vouchers & Bill", desc: "Hotels/cabs confirmed, vouchers & GST bill sent" },
  { title: "6. Trip Complete", desc: "Final payment collected & trip marked completed" },
];

export default function HowItWorksPage() {
  const { isAuthenticated, user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [activeSection, setActiveSection] = useState<GuideSection>("journey");
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [selectedRoleId, setSelectedRoleId] = useState("admin");
  const [moduleCategory, setModuleCategory] = useState<string>("all");

  const activeStep = JOURNEY_STEPS[currentStepIdx];
  const selectedRole =
    ROLE_GUIDES.find((r) => r.id === selectedRoleId) || ROLE_GUIDES[0];

  const filteredModules = useMemo(() => {
    if (moduleCategory === "all") return CRM_MODULES;
    return CRM_MODULES.filter((m) => m.category === moduleCategory);
  }, [moduleCategory]);

  const navTabs: Array<{ id: GuideSection; label: string; icon: typeof Workflow }> = [
    { id: "journey", label: "Step-by-Step Guide", icon: Workflow },
    { id: "roles", label: "User Roles", icon: Users },
    { id: "modules", label: "CRM Sections", icon: Layers },
    { id: "overview", label: "Big Picture Flow", icon: Compass },
    { id: "sandbox", label: "Try Demo", icon: Play },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Clean Header with Top-Left Back to Portal Button */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/95 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Button asChild variant="outline" size="sm" className="h-9 shrink-0 bg-card border-border/60">
              <Link to={isAuthenticated ? "/" : "/login"}>
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                Back to Portal
              </Link>
            </Button>

            <div className="h-5 w-px bg-border/60 hidden sm:block" />

            <div className="min-w-0 hidden sm:block">
              <span className="font-bold text-sm md:text-base tracking-tight truncate block">
                How the CRM Works
              </span>
              <p className="text-[11px] text-muted-foreground truncate">
                Beginner-friendly guide to ASL Tours &amp; Travels CRM
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isAuthenticated && user && (
              <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground">
                <span>Signed in as</span>
                <RoleBadge role={user.role} />
              </div>
            )}
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              className="h-9 w-9 bg-card border-border/60"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </Button>
          </div>
        </div>

        {/* Simple Guide Tabs */}
        <div className="border-t border-border/40 bg-muted/20">
          <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-2 flex items-center gap-1.5 overflow-x-auto">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSection(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
        {/* Clean Intro */}
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            {activeSection === "journey" && "How a Travel Enquiry Becomes a Completed Holiday"}
            {activeSection === "roles" && "What Each Team Member Does"}
            {activeSection === "modules" && "Every Section in the CRM Explained Simply"}
            {activeSection === "overview" && "How Everything Connects Together"}
            {activeSection === "sandbox" && "Try the Workflow Yourself"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {activeSection === "journey" &&
              "Example: Rohan Malhotra asks on Facebook for a 5-day Kashmir trip for 2 adults with a ₹40,000 budget."}
            {activeSection === "roles" &&
              "Pick a role below to see what they do each day and which pages they use."}
            {activeSection === "modules" &&
              "Plain-English descriptions of all 18 sections inside the CRM."}
            {activeSection === "overview" &&
              "Follow how customer details move smoothly from enquiry to final payment."}
            {activeSection === "sandbox" &&
              "Click through each step safely using practice data—nothing here changes your real CRM records."}
          </p>
        </div>

        {/* SECTION 1: STEP-BY-STEP LEAD JOURNEY */}
        {activeSection === "journey" && (
          <section className="space-y-6 animate-in fade-in duration-200">
            {/* Step Pills */}
            <div className="bg-card border border-border/60 rounded-xl p-2.5 overflow-x-auto">
              <div className="flex items-center gap-1.5 min-w-max">
                {JOURNEY_STEPS.map((st, idx) => {
                  const isCurrent = idx === currentStepIdx;
                  const isDone = idx < currentStepIdx;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setCurrentStepIdx(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                        isCurrent
                          ? "bg-primary/15 text-primary border-primary/40"
                          : isDone
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                            : "bg-background/50 text-muted-foreground border-transparent hover:bg-muted/50"
                      }`}
                    >
                      {st.shortTitle}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <Card className="lg:col-span-6 glass-panel border-border/70">
                <CardHeader className="border-b border-border/50 pb-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <Badge variant="outline" className="font-mono text-xs bg-primary/10 text-primary border-primary/25">
                      Step {activeStep.stepNumber} of {JOURNEY_STEPS.length}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      Result: <strong className="text-foreground">{activeStep.secondaryStatusLabel}</strong>
                    </span>
                  </div>
                  <CardTitle className="text-xl pt-2">{activeStep.title}</CardTitle>
                  <CardDescription className="text-sm leading-relaxed">
                    {activeStep.summary}
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-5 space-y-5 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-background/60 border border-border/50">
                      <p className="text-muted-foreground text-[11px]">Who handles this step</p>
                      <p className="font-semibold text-foreground mt-0.5">{activeStep.actorRole}</p>
                      <p className="text-muted-foreground">{activeStep.actorName}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-background/60 border border-border/50">
                      <p className="text-muted-foreground text-[11px]">Where to go in CRM</p>
                      <p className="font-semibold text-foreground mt-0.5">{activeStep.moduleName}</p>
                      {isAuthenticated && (
                        <Link
                          to={activeStep.moduleRoute}
                          className="text-primary hover:underline inline-flex items-center gap-1 mt-0.5"
                        >
                          Open page <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      What Happens
                    </h3>
                    <ul className="space-y-2">
                      {activeStep.whatHappens.map((point, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-foreground/90 leading-relaxed">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Buttons Used
                    </h3>
                    <div className="space-y-2">
                      {activeStep.buttonsToUse.map((b) => (
                        <div
                          key={b.label}
                          className="p-2.5 rounded-xl bg-muted/30 border border-border/50 flex flex-col sm:flex-row sm:items-center gap-2 text-xs"
                        >
                          <span className="px-2.5 py-1 rounded-md bg-primary/15 text-primary font-medium border border-primary/25 shrink-0 w-fit">
                            {b.label}
                          </span>
                          <span className="text-muted-foreground">{b.purpose}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border/50 flex items-center justify-between gap-3">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentStepIdx === 0}
                      onClick={() => setCurrentStepIdx((p) => Math.max(0, p - 1))}
                    >
                      <ChevronLeft className="w-4 h-4 mr-1" />
                      Previous
                    </Button>
                    <span className="text-xs font-mono text-muted-foreground">
                      {currentStepIdx + 1} / {JOURNEY_STEPS.length}
                    </span>
                    {currentStepIdx < JOURNEY_STEPS.length - 1 ? (
                      <Button
                        size="sm"
                        onClick={() =>
                          setCurrentStepIdx((p) => Math.min(JOURNEY_STEPS.length - 1, p + 1))
                        }
                      >
                        Next Step
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-500 text-white"
                        onClick={() => setActiveSection("sandbox")}
                      >
                        Try Demo Yourself
                        <Play className="w-3.5 h-3.5 ml-1.5" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              <div className="lg:col-span-6">
                <GuideStepPreview step={activeStep} />
              </div>
            </div>

            {/* Quick Summary Table */}
            <Card className="bg-card border-border/60 overflow-hidden">
              <CardHeader className="border-b border-border/50 bg-muted/20 py-4">
                <CardTitle className="text-base">All 11 Steps at a Glance</CardTitle>
                <CardDescription>Click any row to view that step above.</CardDescription>
              </CardHeader>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-muted/40 text-muted-foreground uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-4 py-3">Step</th>
                      <th className="px-4 py-3">What Happens</th>
                      <th className="px-4 py-3">Who Does It</th>
                      <th className="px-4 py-3">CRM Section</th>
                      <th className="px-4 py-3">Enquiry Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {JOURNEY_STEPS.map((st, idx) => (
                      <tr
                        key={st.id}
                        onClick={() => setCurrentStepIdx(idx)}
                        className={`cursor-pointer transition-colors ${
                          idx === currentStepIdx ? "bg-primary/10" : "hover:bg-muted/25"
                        }`}
                      >
                        <td className="px-4 py-2.5 font-mono font-bold text-primary">
                          {st.stepNumber}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-foreground">{st.title}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{st.actorRole}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{st.moduleName}</td>
                        <td className="px-4 py-2.5">
                          <LeadStatusBadge status={st.leadStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </section>
        )}

        {/* SECTION 2: ROLE WALKTHROUGHS */}
        {activeSection === "roles" && (
          <section className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-wrap gap-2.5">
              {ROLE_GUIDES.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRoleId(role.id)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                    selectedRole.id === role.id
                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                      : "bg-card text-foreground border-border/60 hover:border-primary/40"
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>{role.roleTitle}</span>
                </button>
              ))}
            </div>

            <Card className="glass-panel border-border/70">
              <CardHeader className="border-b border-border/50">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-xl">{selectedRole.roleTitle}</CardTitle>
                      {selectedRole.badgeRole ? (
                        <RoleBadge role={selectedRole.badgeRole} />
                      ) : (
                        <Badge
                          variant="outline"
                          className="bg-amber-500/15 text-amber-900 dark:text-amber-300 border-amber-600/30"
                        >
                          Not a Separate Login Yet
                        </Badge>
                      )}
                    </div>
                    <CardDescription>{selectedRole.tagline}</CardDescription>
                  </div>

                  {selectedRole.loginEmail && (
                    <div className="px-3.5 py-2 rounded-xl bg-background/60 border border-border/60 text-xs font-mono">
                      <span className="text-muted-foreground block">Demo Login:</span>
                      <span className="text-foreground">
                        {selectedRole.loginEmail} / {selectedRole.loginPassword}
                      </span>
                    </div>
                  )}
                </div>
              </CardHeader>

              <CardContent className="p-6 space-y-6">
                {!selectedRole.isImplemented && selectedRole.note && (
                  <div className="p-4 rounded-xl bg-amber-500/15 dark:bg-amber-500/10 border border-amber-600/30 dark:border-amber-500/25 flex items-start gap-3 text-xs">
                    <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                    <p className="text-amber-900 dark:text-amber-200 leading-relaxed">
                      <strong>Good to know:</strong> {selectedRole.note}
                    </p>
                  </div>
                )}

                <p className="text-sm text-foreground/90 leading-relaxed">{selectedRole.overview}</p>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Daily Tasks
                    </h3>
                    <div className="space-y-2.5">
                      {selectedRole.dailyWorkflow.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-background/60 border border-border/50 flex items-start gap-2.5 text-xs"
                        >
                          <span className="w-5 h-5 rounded-full bg-primary/15 text-primary font-mono font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="leading-relaxed text-foreground">{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-5">
                    <div className="space-y-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        What They Can &amp; Cannot Do
                      </h3>
                      <div className="space-y-2">
                        {selectedRole.permissionsSummary.map((p) => (
                          <div
                            key={p.capability}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-background/60 border border-border/50 text-xs"
                          >
                            <span className="text-foreground">{p.capability}</span>
                            {p.allowed ? (
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Yes
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-red-500 font-semibold shrink-0">
                                <XCircle className="w-3.5 h-3.5" /> No
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Main Pages Used
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {selectedRole.keyModules.map((km) => (
                          <div
                            key={km.name}
                            className="p-3 rounded-xl bg-muted/30 border border-border/50 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-foreground">{km.name}</span>
                              {isAuthenticated && (
                                <Link to={km.route} className="text-primary hover:underline">
                                  Open
                                </Link>
                              )}
                            </div>
                            <p className="text-muted-foreground">{km.reason}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>
        )}

        {/* SECTION 3: SIMPLE MODULES EXPLORER */}
        {activeSection === "modules" && (
          <section className="space-y-5 animate-in fade-in duration-200">
            <div className="flex flex-wrap gap-1.5">
              {["all", "Overview", "Sales & Customers", "Trips & Billing", "Team & Setup"].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setModuleCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      moduleCategory === cat
                        ? "bg-primary/15 text-primary border-primary/30"
                        : "bg-card text-muted-foreground border-border/60 hover:text-foreground"
                    }`}
                  >
                    {cat === "all" ? `All Sections (${CRM_MODULES.length})` : cat}
                  </button>
                ),
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredModules.map((mod: ModuleGuideItem) => (
                <Card key={mod.name} className="glass-panel border-border/60 flex flex-col justify-between">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="text-[10px]">
                        {mod.category}
                      </Badge>
                      {isAuthenticated && (
                        <Link
                          to={mod.route}
                          className="text-xs text-primary font-medium hover:underline inline-flex items-center gap-1"
                        >
                          Open <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                    <CardTitle className="text-base pt-1.5">{mod.name}</CardTitle>
                    <CardDescription className="text-xs">Who uses it: {mod.primaryUsers}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <p className="text-foreground/90 leading-relaxed">{mod.purpose}</p>
                    <p className="text-muted-foreground pt-2 border-t border-border/40">
                      {mod.connectsTo}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* SECTION 4: SIMPLE BIG PICTURE FLOW */}
        {activeSection === "overview" && (
          <section className="space-y-6 animate-in fade-in duration-200">
            <Card className="glass-panel border-border/70">
              <CardHeader>
                <CardTitle className="text-lg">How Information Moves Through the CRM</CardTitle>
                <CardDescription>
                  You enter customer details once—the CRM carries them forward automatically to every next step.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {SIMPLE_FLOW.map((item, idx) => (
                    <div
                      key={item.title}
                      className="p-4 rounded-xl bg-background/60 border border-border/60 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-primary">{item.title}</span>
                        {idx < SIMPLE_FLOW.length - 1 && (
                          <ArrowRight className="w-4 h-4 text-muted-foreground hidden lg:block" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </section>
        )}

        {/* SECTION 5: TRY DEMO SANDBOX */}
        {activeSection === "sandbox" && (
          <section className="space-y-4 animate-in fade-in duration-200">
            <SandboxDemo />
          </section>
        )}
      </main>
    </div>
  );
}
