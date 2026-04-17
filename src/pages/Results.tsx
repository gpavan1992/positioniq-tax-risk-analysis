import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { useUpgradeModal } from "@/contexts/UpgradeModalContext";
import { getPaddleEnv } from "@/lib/paddle";
import type { TaxFormData } from "@/data/sampleScenarios";
import type { TaxAnalysis } from "@/types/analysis";
import CinematicLoading from "@/components/CinematicLoading";
import AnalysisReport from "@/components/AnalysisReport";
import { AppHeader, AppFooter } from "@/components/AppShell";

const Results = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const { isPro, refresh: refreshSub, monthlyLimit } = useSubscription();
  const { show: showUpgrade } = useUpgradeModal();
  const data = location.state as TaxFormData | null;
  const [analysis, setAnalysis] = useState<TaxAnalysis | null>(null);
  const [analysisReady, setAnalysisReady] = useState(false);
  const [autoSaved, setAutoSaved] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [showLoading, setShowLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [postUsageCount, setPostUsageCount] = useState<number | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/auth", { replace: true });
      return;
    }
    if (!data) return;
    runAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const runAnalysis = async () => {
    setShowLoading(true);
    setAnalysisReady(false);
    setError(null);

    try {
      // Server-side gate first — increments usage counter for free users,
      // returns 403 if the monthly limit is reached.
      const env = getPaddleEnv();
      const { data: usageData, error: usageErr } = await supabase.functions.invoke(
        "increment-usage",
        { body: {}, method: "POST" } as any
      ).catch((e) => ({ data: null, error: e }));

      // The functions client returns non-2xx responses as errors but with body in context.
      // Handle the 403 case gracefully.
      if (usageErr) {
        // Re-fetch subscription/usage so the modal & header counter reflect reality
        await refreshSub();
        const msg =
          (usageData as any)?.reason === "free_limit_reached"
            ? "free_limit_reached"
            : (usageErr as any)?.context?.body?.reason || "free_limit_reached";

        if (msg === "free_limit_reached") {
          showUpgrade("You've used all 3 free analyses this month");
          setShowLoading(false);
          setError(
            `You've used your ${monthlyLimit} free analyses this month. Upgrade to Pro for unlimited analyses.`
          );
          return;
        }
        throw new Error("Couldn't verify your usage. Please try again.");
      }

      if (usageData && typeof usageData === "object" && "count" in usageData) {
        setPostUsageCount((usageData as any).count);
      }

      const { data: result, error: fnError } = await supabase.functions.invoke(
        "stress-test",
        { body: data }
      );

      if (fnError) {
        let msg = "The analysis could not be completed. Please try again.";
        try {
          if (typeof fnError.message === "string" && fnError.message.includes("{")) {
            const parsed = JSON.parse(fnError.message);
            msg = parsed.error || msg;
          } else if (fnError.message) {
            msg = fnError.message;
          }
        } catch {
          // keep default
        }
        throw new Error(msg);
      }

      if (result?.error) throw new Error(result.error);

      setAnalysis(result as TaxAnalysis);
      setAnalysisReady(true);

      // Refresh header counter
      refreshSub();

      // Auto-save
      const label = `${data!.jurisdiction} ${data!.clientType} — ${data!.taxYear || "undated"}`;
      const { data: savedRow, error: saveErr } = await supabase
        .from("saved_analyses")
        .insert({
          label,
          jurisdiction: data!.jurisdiction,
          client_type: data!.clientType,
          tax_year: data!.taxYear,
          tax_position: data!.taxPosition,
          analysis_data: result as unknown as Json,
          user_id: user!.id,
        })
        .select("id")
        .single();
      if (!saveErr && savedRow) {
        setAutoSaved(true);
        setSavedId(savedRow.id);
      }

      // Anonymised comparable-outcomes metadata (RLS enforces opt-in)
      try {
        const { inferTaxType } = await import("@/lib/inferTaxType");
        const taxType = inferTaxType(result as TaxAnalysis, data!);
        await supabase.from("comparable_outcomes").insert({
          jurisdiction: data!.jurisdiction,
          tax_type: taxType,
          risk_level: (result as TaxAnalysis).riskLevel,
          risk_score: (result as TaxAnalysis).riskScore,
          client_type: data!.clientType,
          critical_weakness:
            (result as TaxAnalysis).criticalWeaknesses?.[0] ?? null,
        });
        // Silently ignore RLS rejection (user opted out) — no user-facing error.
      } catch {
        /* no-op */
      }
    } catch (e: any) {
      const msg = e?.message || "An unexpected error occurred. Please try again.";
      setError(msg);
      setShowLoading(false);
      toast({ title: "Analysis Failed", description: msg, variant: "destructive" });
    }
  };

  const handleTransitionComplete = useCallback(() => setShowLoading(false), []);

  const showLastFreeBanner =
    !isPro &&
    !showLoading &&
    analysis &&
    postUsageCount !== null &&
    postUsageCount >= monthlyLimit;

  if (authLoading || !user) {
    return <div className="min-h-screen bg-background" />;
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <AppHeader />
        <main className="max-w-4xl mx-auto px-6 py-12 text-center flex-1">
          <p className="text-muted-foreground font-mono text-sm mb-4">No position data submitted.</p>
          <Button variant="outline" onClick={() => navigate("/")} className="font-mono text-xs border-border text-muted-foreground hover:text-foreground">
            ← Back to Form
          </Button>
        </main>
        <AppFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {showLoading && (
        <CinematicLoading
          analysisReady={analysisReady}
          onTransitionComplete={handleTransitionComplete}
        />
      )}

      {!showLoading && <AppHeader />}
      <main className="max-w-6xl mx-auto w-full px-6 py-8 sm:py-12 flex-1 print-container">
        <div className="hidden print-header text-center mb-8">
          <p className="text-xs uppercase tracking-widest text-muted-foreground font-mono">
            PositionIQ — Adversarial Risk Analysis
          </p>
          <div className="border-b border-border mt-3" />
        </div>

        {error && !showLoading && (
          <div className="text-center py-12">
            <h2 className="text-2xl font-serif font-semibold text-foreground mb-2">
              Analysis Could Not Be Completed
            </h2>
            <p className="text-sm font-sans text-muted-foreground mb-6 max-w-md mx-auto">{error}</p>
            <div className="flex gap-3 justify-center">
              <Button onClick={runAnalysis} size="sm" className="font-mono text-xs uppercase tracking-[0.15em] bg-primary text-primary-foreground hover:bg-primary/90">
                Retry Analysis
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate("/")} className="font-mono text-xs border-border text-muted-foreground hover:text-foreground">
                ← Edit Position
              </Button>
            </div>
          </div>
        )}

        {analysis && !showLoading && (
          <AnalysisReport
            analysis={analysis}
            formData={data}
            onBack={() => navigate("/")}
            alreadySaved={autoSaved}
            analysisId={savedId}
          />
        )}
      </main>

      {showLastFreeBanner && (
        <div className="bg-primary/10 border-t border-primary/30 no-print">
          <div className="max-w-6xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="text-sm font-serif font-semibold text-foreground">
                You've used your last free analysis this month.
              </p>
              <p className="text-xs font-sans text-muted-foreground mt-1">
                Upgrade to Pro for unlimited analyses, document upload, and email delivery.
              </p>
            </div>
            <button
              onClick={() => showUpgrade("Free monthly limit reached")}
              className="shrink-0 h-10 px-6 bg-primary text-primary-foreground hover:bg-primary/90 font-sans text-xs uppercase tracking-[0.2em] transition-colors"
            >
              Upgrade to Pro →
            </button>
          </div>
        </div>
      )}

      {!showLoading && <AppFooter />}
    </div>
  );
};

export default Results;
