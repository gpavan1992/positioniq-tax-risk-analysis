import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Printer, Bookmark, Check, Archive, Mail, Lock, Sparkles, Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { generatePDF } from "@/lib/generatePDF";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { useUpgradeModal } from "@/contexts/UpgradeModalContext";
import { Button } from "@/components/ui/button";
import { StrengtheningTab } from "@/components/StrengtheningTab";
import type { TaxAnalysis } from "@/types/analysis";
import type { TaxFormData } from "@/data/sampleScenarios";
import type { Json } from "@/integrations/supabase/types";
import type { StrengtheningPlan } from "@/types/strengthening";
import ComparablePositions from "@/components/ComparablePositions";
import { JurisdictionIntelligencePanel } from "@/components/JurisdictionIntelligence";
import { inferTaxType } from "@/lib/inferTaxType";
import ProfessionalReviewBanner from "@/components/ProfessionalReviewBanner";

interface Props {
  analysis: TaxAnalysis;
  formData: TaxFormData;
  onBack: () => void;
  analysisId?: string | null;
  initialStrengthening?: StrengtheningPlan | null;
}

/* ── Colour helpers ── */

const strengthColor = (s: string) => {
  if (s === "Strong") return "text-sage border-sage/30";
  if (s === "Moderate") return "text-primary border-primary/30";
  return "text-crimson border-crimson/30";
};

const priorityStrip = (p: string) => {
  if (p === "Immediate") return "bg-crimson";
  if (p === "Short-term") return "bg-primary";
  return "bg-muted-foreground";
};

const priorityBadge = (p: string) => {
  if (p === "Immediate") return "text-crimson border-crimson/30";
  if (p === "Short-term") return "text-primary border-primary/30";
  return "text-muted-foreground border-border";
};

const outcomeColor = (o: string) => {
  if (o === "Taxpayer Win") return "text-sage border-sage/30";
  if (o === "Authority Win") return "text-crimson border-crimson/30";
  if (o === "Settled") return "text-primary border-primary/30";
  return "text-muted-foreground border-border";
};

const riskBadgeStyle = (level: string) => {
  if (level === "CRITICAL") return "bg-crimson text-white";
  if (level === "HIGH") return "bg-crimson/70 text-white";
  if (level === "MEDIUM") return "bg-primary/80 text-primary-foreground";
  return "bg-sage text-white";
};

const riskBarColor = (level: string) => {
  if (level === "CRITICAL") return "bg-crimson";
  if (level === "HIGH") return "bg-crimson/70";
  if (level === "MEDIUM") return "bg-primary";
  return "bg-sage";
};

/* ── Layout helpers ── */

const STAGGER = 80;

const AnimateIn = ({ children, index = 0, className = "" }: { children: React.ReactNode; index?: number; className?: string }) => (
  <div
    className={`opacity-0 animate-fade-in-up ${className}`}
    style={{ animationDelay: `${index * STAGGER}ms`, animationFillMode: "forwards" }}
  >
    {children}
  </div>
);

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <h3 className="text-xl sm:text-2xl font-serif font-semibold text-foreground mb-4 pb-2 border-b border-border">
    {children}
  </h3>
);

const confidenceColor = (c: string) => {
  if (c === "HIGH") return "text-sage border-sage/30";
  if (c === "MEDIUM") return "text-amber-600 border-amber-500/40";
  return "text-muted-foreground border-border";
};

/* ── Argument card ── */
const ArgumentCard = ({ a }: { a: { argument: string; legalAuthority: string; strength: string; confidence?: string; caveat?: string } }) => (
  <div className="border border-border p-4 space-y-2 page-break-inside-avoid">
    <div className="flex items-start justify-between gap-3">
      <p className="text-sm font-sans text-foreground leading-relaxed flex-1">{a.argument}</p>
      <div className="flex items-center gap-1.5 shrink-0">
        <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 border ${strengthColor(a.strength)}`}>
          {a.strength}
        </span>
        {a.confidence && (
          <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 border ${confidenceColor(a.confidence)}`}>
            {a.confidence}
          </span>
        )}
      </div>
    </div>
    <p className="text-xs font-mono text-muted-foreground">
      <span className="text-foreground/60">Authority:</span> {a.legalAuthority}
    </p>
    {a.caveat && (
      <p className="text-xs font-sans text-muted-foreground italic">
        <span className="not-italic text-foreground/60">Caveat:</span> {a.caveat}
      </p>
    )}
  </div>
);

/* ── Outcome column ── */
const OutcomeColumn = ({ pct, label, sublabel, color, delay }: { pct: number; label: string; sublabel: string; color: string; delay: number }) => (
  <div className="text-center sm:text-left">
    <div className={`opacity-0 animate-number-in ${color}`} style={{ animationDelay: `${delay}ms`, animationFillMode: "forwards" }}>
      <span className="text-3xl sm:text-4xl font-serif font-bold">{pct}</span>
      <span className="text-sm font-mono ml-0.5">%</span>
    </div>
    <p className="text-xs font-mono text-muted-foreground mt-1">{label}</p>
    <p className="text-[10px] font-sans text-muted-foreground/60">{sublabel}</p>
  </div>
);

/* ── Main component ── */

const AnalysisReport = ({
  analysis,
  formData,
  onBack,
  alreadySaved = false,
  analysisId = null,
  initialStrengthening = null,
}: Props & { alreadySaved?: boolean }) => {
  type ArgTab = "for" | "against" | "strengthen";
  const [argTab, setArgTab] = useState<ArgTab>("for");
  const [saved, setSaved] = useState(alreadySaved);
  const [saving, setSaving] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const [strengthening, setStrengthening] = useState<StrengtheningPlan | null>(
    initialStrengthening,
  );
  const [strengthLoading, setStrengthLoading] = useState(false);
  const [strengthError, setStrengthError] = useState<string | null>(null);
  const persistedRef = useRef(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const { show: showUpgrade } = useUpgradeModal();
  const navigate = useNavigate();

  // Background strengthening pass (Pro only). Skip if we already have a plan.
  useEffect(() => {
    if (!isPro) return;
    if (strengthening) return;
    if (!analysis?.criticalWeaknesses?.length) return;

    let cancelled = false;
    setStrengthLoading(true);
    setStrengthError(null);

    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke(
          "strengthen-position",
          { body: { analysis } },
        );
        if (cancelled) return;

        if (error) {
          let msg = "Couldn't generate strengthening plan.";
          try {
            const ctxBody = (error as any)?.context?.body;
            if (ctxBody?.error) msg = ctxBody.error;
            else if (typeof error.message === "string" && error.message) msg = error.message;
          } catch {
            /* keep default */
          }
          setStrengthError(msg);
          return;
        }

        if (data?.error) {
          setStrengthError(data.error);
          return;
        }

        setStrengthening(data as StrengtheningPlan);
      } catch (e: any) {
        if (!cancelled) {
          setStrengthError(e?.message || "Network error");
        }
      } finally {
        if (!cancelled) setStrengthLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isPro, analysis, strengthening]);

  // Persist strengthening output to the saved row once both are available
  useEffect(() => {
    if (!strengthening) return;
    if (!analysisId) return;
    if (persistedRef.current) return;
    persistedRef.current = true;
    supabase
      .from("saved_analyses")
      .update({ strengthening_data: strengthening as unknown as Json })
      .eq("id", analysisId)
      .then(({ error }) => {
        if (error) {
          persistedRef.current = false;
          console.warn("Failed to persist strengthening_data:", error.message);
        }
      });
  }, [strengthening, analysisId]);

  const handleExportPDF = () => {
    if (!isPro) {
      showUpgrade("PDF export is a Pro feature");
      return;
    }
    generatePDF(analysis, formData);
  };

  const handlePrint = () => {
    if (!isPro) {
      showUpgrade("Print is a Pro feature");
      return;
    }
    window.print();
  };

  const handleEmail = async () => {
    if (!isPro) {
      showUpgrade("Email brief delivery is a Pro feature");
      return;
    }
    if (!user?.email) return;
    setEmailing(true);
    try {
      const { getPaddleEnv } = await import("@/lib/paddle");
      const { data, error } = await supabase.functions.invoke("send-brief", {
        body: {
          analysis,
          form: {
            jurisdiction: formData.jurisdiction,
            clientType: formData.clientType,
            taxYear: formData.taxYear,
            taxPosition: formData.taxPosition,
          },
          environment: getPaddleEnv(),
        },
      });
      if (error || (data && (data as any).error)) {
        const msg =
          (data as any)?.error ||
          (error as any)?.context?.body?.error ||
          error?.message ||
          "Couldn't send the brief.";
        throw new Error(msg);
      }
      toast({
        title: "Email brief sent",
        description: `Delivered to ${user.email}.`,
      });
    } catch (e: any) {
      toast({
        title: "Couldn't send brief",
        description: e?.message || "Please try again shortly.",
        variant: "destructive",
      });
    } finally {
      setEmailing(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const label = `${formData.jurisdiction} ${formData.clientType} — ${formData.taxYear || "undated"}`;
    const { error } = await supabase.from("saved_analyses").insert({
      label,
      jurisdiction: formData.jurisdiction,
      client_type: formData.clientType,
      tax_year: formData.taxYear,
      tax_position: formData.taxPosition,
      analysis_data: analysis as unknown as Json,
      user_id: user.id,
    });
    setSaving(false);
    if (error) {
      toast({ title: "Save failed", description: error.message, variant: "destructive" });
    } else {
      setSaved(true);
      toast({ title: "Analysis saved", description: "You can find it in My Analyses." });
    }
  };

  const hasDisclosure =
    analysis.disclosureObligations &&
    analysis.disclosureObligations.toLowerCase() !== "none" &&
    analysis.disclosureObligations.toLowerCase() !== "n/a" &&
    analysis.disclosureObligations.trim().length > 10;

  const sortedSteps = [...analysis.recommendedNextSteps].sort((a, b) => {
    const order = { Immediate: 0, "Short-term": 1, "Long-term": 2 };
    return (order[a.priority] ?? 3) - (order[b.priority] ?? 3);
  });

  return (
    <div className="space-y-8">
      {/* ── Metadata bar ── */}
      <AnimateIn index={0}>
        <div className="flex items-center justify-between flex-wrap gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground flex-wrap">
            <span className="text-foreground">{formData.jurisdiction}</span>
            <span className="text-border">|</span>
            <span>{formData.clientType}</span>
            <span className="text-border">|</span>
            <span>TY {formData.taxYear || "—"}</span>
          </div>
          <div className="flex gap-2 no-print flex-wrap">
            {user && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleSave}
                disabled={saved || saving}
                className="gap-1.5 font-mono text-xs border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
              >
                {saved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                {saved ? "Saved" : saving ? "Saving" : "Save"}
              </Button>
            )}
            {saved && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/history")}
                className="gap-1.5 font-mono text-xs border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
              >
                <Archive className="h-3.5 w-3.5" />
                View Saved
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportPDF}
              className="gap-1.5 font-mono text-xs border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
              title={isPro ? "Export PDF" : "Pro feature"}
            >
              {isPro ? <Download className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="gap-1.5 font-mono text-xs border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
              title={isPro ? "Print" : "Pro feature"}
            >
              {isPro ? <Printer className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              Print
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleEmail}
              disabled={emailing}
              className="gap-1.5 font-mono text-xs border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
              title={isPro ? "Email brief" : "Pro feature"}
            >
              {isPro ? <Mail className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {emailing ? "Sending" : "Email"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onBack}
              className="font-mono text-xs border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
            >
              New Analysis
            </Button>
          </div>
        </div>
      </AnimateIn>

      {/* ── Position restatement ── */}
      <AnimateIn index={1}>
        <p className="text-foreground/80 leading-relaxed italic border-l-2 border-primary pl-4 text-sm font-serif text-lg">
          {analysis.restatement}
        </p>
      </AnimateIn>

      {/* ── Risk section ── */}
      <AnimateIn index={2}>
        <div className="bg-card border border-border p-6">
          <div className="flex flex-col sm:flex-row sm:items-start gap-6">
            <div className="flex items-baseline gap-3 shrink-0">
              <div
                className="opacity-0 animate-number-in"
                style={{ animationDelay: "300ms", animationFillMode: "forwards" }}
              >
                <span className="text-5xl sm:text-6xl font-serif font-bold text-foreground">{analysis.riskScore}</span>
                <span className="text-lg font-mono text-primary ml-1">/ 100</span>
              </div>
              <span
                className={`text-[10px] font-mono uppercase tracking-[0.2em] px-2.5 py-1 opacity-0 animate-scale-in ${riskBadgeStyle(analysis.riskLevel)}`}
                style={{ animationDelay: "400ms", animationFillMode: "forwards" }}
              >
                {analysis.riskLevel}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="w-full h-1 bg-border overflow-hidden mb-4">
                <div
                  className={`h-full animate-bar-fill ${riskBarColor(analysis.riskLevel)}`}
                  style={{
                    "--bar-width": `${analysis.riskScore}%`,
                    animationDelay: "500ms",
                    animationFillMode: "forwards",
                    width: "0%",
                  } as React.CSSProperties}
                />
              </div>
              <p className="text-sm font-sans text-muted-foreground leading-relaxed">{analysis.riskExplanation}</p>
            </div>
          </div>
        </div>
      </AnimateIn>

      {/* ── Comparable positions (auto-hidden if <50 samples) ── */}
      <AnimateIn index={3}>
        <ComparablePositions
          jurisdiction={formData.jurisdiction}
          taxType={inferTaxType(analysis, formData)}
        />
      </AnimateIn>

      {/* ── Jurisdiction intelligence context ── */}
      <AnimateIn index={3} className="no-print">
        <JurisdictionIntelligencePanel
          jurisdiction={formData.jurisdiction}
          highlightTaxType={inferTaxType(analysis, formData)}
        />
      </AnimateIn>

      {/* ── Outcome probabilities ── */}
      <AnimateIn index={3}>
        <div className="bg-card border border-border p-6">
          <SectionLabel>Projected Outcomes</SectionLabel>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
            <OutcomeColumn pct={analysis.outcomeProbabilities.favourable} label="Favourable" sublabel="Taxpayer succeeds" color="text-sage" delay={400} />
            <OutcomeColumn pct={analysis.outcomeProbabilities.unfavourable} label="Unfavourable" sublabel="Authority succeeds" color="text-crimson" delay={500} />
            <OutcomeColumn pct={analysis.outcomeProbabilities.settled} label="Settled" sublabel="Negotiated settlement" color="text-primary" delay={600} />
          </div>
          {/* Segmented bar */}
          <div className="w-full h-1.5 overflow-hidden flex bg-border">
            <div className="h-full bg-sage animate-bar-fill" style={{ "--bar-width": `${analysis.outcomeProbabilities.favourable}%`, animationDelay: "700ms", animationFillMode: "forwards", width: "0%" } as React.CSSProperties} />
            <div className="h-full bg-crimson animate-bar-fill" style={{ "--bar-width": `${analysis.outcomeProbabilities.unfavourable}%`, animationDelay: "800ms", animationFillMode: "forwards", width: "0%" } as React.CSSProperties} />
            <div className="h-full bg-primary animate-bar-fill" style={{ "--bar-width": `${analysis.outcomeProbabilities.settled}%`, animationDelay: "900ms", animationFillMode: "forwards", width: "0%" } as React.CSSProperties} />
          </div>
        </div>
      </AnimateIn>

      {/* ── Arguments (tabbed on screen, stacked on print) ── */}
      <AnimateIn index={4}>
        <section className="bg-card border border-border print:hidden">
          <div className="flex items-stretch border-b border-border screen-tab-bar">
            <button
              type="button"
              onClick={() => setArgTab("for")}
              className={`flex-1 py-3 text-xs font-mono uppercase tracking-[0.15em] transition-colors ${
                argTab === "for"
                  ? "text-primary border-b border-primary -mb-px"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              &#9650; For the Position
            </button>
            <button
              type="button"
              onClick={() => setArgTab("against")}
              className={`flex-1 py-3 text-xs font-mono uppercase tracking-[0.15em] transition-colors ${
                argTab === "against"
                  ? "text-primary border-b border-primary -mb-px"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              &#9660; Authority's Case
            </button>
            <button
              type="button"
              onClick={() => setArgTab("strengthen")}
              className={`flex-1 py-3 text-xs font-mono uppercase tracking-[0.15em] transition-colors flex items-center justify-center gap-1.5 ${
                argTab === "strengthen"
                  ? "text-primary border-b border-primary -mb-px"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Strengthen This Position
              {isPro && strengthLoading && (
                <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              )}
            </button>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="What do confidence levels mean?"
                  className="px-3 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors border-l border-border"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                side="bottom"
                className="w-72 p-4 text-xs font-sans"
              >
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-3">
                  Confidence Levels
                </p>
                <ul className="space-y-2.5">
                  <li className="flex gap-2.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 border text-sage border-sage/30 h-fit shrink-0">
                      HIGH
                    </span>
                    <span className="text-foreground/80 leading-relaxed">
                      Settled law or clear statutory authority directly on point.
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 border text-amber-600 border-amber-500/40 h-fit shrink-0">
                      MEDIUM
                    </span>
                    <span className="text-foreground/80 leading-relaxed">
                      Reasoned position supported by analogous authority — open to challenge.
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 border text-destructive border-destructive/30 h-fit shrink-0">
                      LOW
                    </span>
                    <span className="text-foreground/80 leading-relaxed">
                      Novel, unsettled, or relies on facts that may not survive scrutiny.
                    </span>
                  </li>
                </ul>
              </PopoverContent>
            </Popover>
          </div>
          {argTab === "strengthen" ? (
            <StrengtheningTab
              isPro={isPro}
              loading={strengthLoading}
              error={strengthError}
              plan={strengthening}
              originalScore={analysis.riskScore}
              onUpgrade={() => showUpgrade("Position Strengthening is a Pro feature")}
            />
          ) : (
            <div className="p-5 space-y-3">
              {(argTab === "for" ? analysis.supportingArguments : analysis.counterArguments).map((a, i) => (
                <ArgumentCard key={i} a={a} />
              ))}
            </div>
          )}
        </section>

        {/* Print: both stacked */}
        <div className="hidden print-args-for">
          <section className="bg-card border border-border p-5 mb-6">
            <SectionLabel>Arguments Supporting the Position</SectionLabel>
            <div className="space-y-3">
              {analysis.supportingArguments.map((a, i) => <ArgumentCard key={i} a={a} />)}
            </div>
          </section>
          <section className="bg-card border border-border p-5">
            <SectionLabel>Revenue Authority Counterarguments</SectionLabel>
            <div className="space-y-3">
              {analysis.counterArguments.map((a, i) => <ArgumentCard key={i} a={a} />)}
            </div>
          </section>
        </div>
      </AnimateIn>

      {/* ── Critical Weaknesses ── */}
      <AnimateIn index={5}>
        <section className="border border-crimson/30 bg-crimson/5 page-break-inside-avoid">
          <div className="p-5">
            <h3 className="text-xl sm:text-2xl font-serif font-semibold text-crimson mb-4 pb-2 border-b border-crimson/20">
              Critical Weaknesses
            </h3>
            <ul className="space-y-3">
              {analysis.criticalWeaknesses.map((w, i) => (
                <li key={i} className="flex gap-3 text-sm font-sans text-foreground/80 leading-relaxed">
                  <span className="text-crimson shrink-0 mt-0.5">—</span>
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </AnimateIn>

      {/* ── Analogous Cases ── */}
      <AnimateIn index={6}>
        <section className="bg-card border border-border p-5">
          <div className="flex items-start justify-between gap-3 mb-4 pb-2 border-b border-border">
            <h3 className="text-xl sm:text-2xl font-serif font-semibold text-foreground">
              Analogous Cases
            </h3>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="What do confidence levels mean?"
                  className="mt-1 p-1 -mr-1 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors no-print"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                side="bottom"
                className="w-72 p-4 text-xs font-sans"
              >
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-3">
                  Confidence Levels
                </p>
                <ul className="space-y-2.5">
                  <li className="flex gap-2.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 border text-sage border-sage/30 h-fit shrink-0">
                      HIGH
                    </span>
                    <span className="text-foreground/80 leading-relaxed">
                      Settled law or clear statutory authority directly on point.
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 border text-amber-600 border-amber-500/40 h-fit shrink-0">
                      MEDIUM
                    </span>
                    <span className="text-foreground/80 leading-relaxed">
                      Reasoned position supported by analogous authority — open to challenge.
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 border text-destructive border-destructive/30 h-fit shrink-0">
                      LOW
                    </span>
                    <span className="text-foreground/80 leading-relaxed">
                      Novel, unsettled, or relies on facts that may not survive scrutiny.
                    </span>
                  </li>
                </ul>
              </PopoverContent>
            </Popover>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.analogousCases.map((c, i) => (
              <div key={i} className="border border-border p-4 space-y-2 page-break-inside-avoid">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-mono text-foreground">{c.caseName}</p>
                  <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 border shrink-0 ${outcomeColor(c.outcome)}`}>
                    {c.outcome}
                  </span>
                </div>
                <p className="text-xs font-sans text-muted-foreground leading-relaxed">{c.relevance}</p>
                {c.applicability && (
                  <p className="text-xs font-sans text-muted-foreground italic">
                    <span className="not-italic text-foreground/60">Applicability:</span> {c.applicability}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      </AnimateIn>

      {/* ── Recommended Next Steps ── */}
      <AnimateIn index={7}>
        <section className="bg-card border border-border p-5">
          <SectionLabel>Recommended Next Steps</SectionLabel>
          <div className="space-y-2">
            {sortedSteps.map((s, i) => (
              <div key={i} className="flex border border-border overflow-hidden page-break-inside-avoid">
                <div className={`w-1 shrink-0 ${priorityStrip(s.priority)}`} />
                <div className="flex-1 p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-sans text-foreground">{s.step}</p>
                    <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 border shrink-0 ${priorityBadge(s.priority)}`}>
                      {s.priority}
                    </span>
                  </div>
                  <p className="text-xs font-sans text-muted-foreground leading-relaxed">{s.rationale}</p>
                  <p className="text-xs font-mono text-muted-foreground">
                    <span className="text-foreground/60">Owner:</span> {s.owner}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </AnimateIn>

      {/* ── Documentation Checklist ── */}
      <AnimateIn index={8}>
        <section className="bg-card border border-border p-5">
          <SectionLabel>Documentation Checklist</SectionLabel>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
            {analysis.documentationChecklist.map((d, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm font-sans text-foreground/80 py-0.5">
                <span className="shrink-0 mt-1 w-3 h-3 border border-border bg-background" />
                {d}
              </li>
            ))}
          </ul>
        </section>
      </AnimateIn>

      {/* ── Jurisdiction & Disclosure Notes ── */}
      <AnimateIn index={9}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-card border border-border p-5 page-break-inside-avoid">
            <SectionLabel>Procedural Notes</SectionLabel>
            <p className="text-sm font-sans text-muted-foreground leading-relaxed whitespace-pre-wrap">{analysis.proceduralNotes}</p>
          </div>
          <div className={`p-5 border page-break-inside-avoid ${hasDisclosure ? "bg-primary/5 border-primary/30" : "bg-card border-border"}`}>
            <h3
              className={`text-xl sm:text-2xl font-serif font-semibold mb-4 pb-2 border-b ${
                hasDisclosure ? "text-primary border-primary/20" : "text-foreground border-border"
              }`}
            >
              Disclosure Obligations
              {hasDisclosure && (
                <span className="ml-2 text-[10px] font-mono uppercase tracking-wider align-middle text-primary">Review Required</span>
              )}
            </h3>
            <p className="text-sm font-sans text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {analysis.disclosureObligations || "No specific disclosure obligations identified."}
            </p>
          </div>
        </div>
      </AnimateIn>

      <ProfessionalReviewBanner analysisId={analysisId} />
    </div>
  );
};

export default AnalysisReport;
