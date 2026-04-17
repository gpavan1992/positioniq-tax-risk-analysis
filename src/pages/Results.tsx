import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useAnalysisGating } from "@/hooks/useAnalysisGating";
import type { TaxFormData } from "@/data/sampleScenarios";
import type { TaxAnalysis } from "@/types/analysis";
import CinematicLoading from "@/components/CinematicLoading";
import AnalysisReport from "@/components/AnalysisReport";
import SaveBanner from "@/components/SaveBanner";
import AuthGate from "@/components/AuthGate";
import { AppHeader, AppFooter } from "@/components/AppShell";

const Results = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { showGate, increment } = useAnalysisGating();
  const data = location.state as TaxFormData | null;
  const [analysis, setAnalysis] = useState<TaxAnalysis | null>(null);
  const [analysisReady, setAnalysisReady] = useState(false);
  const [autoSaved, setAutoSaved] = useState(false);
  const [showLoading, setShowLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    if (showGate) return; // gated
    runAnalysis();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const runAnalysis = async () => {
    setShowLoading(true);
    setAnalysisReady(false);
    setError(null);

    try {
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

      if (result?.error) {
        throw new Error(result.error);
      }

      setAnalysis(result as TaxAnalysis);
      setAnalysisReady(true);

      // Increment anonymous counter
      increment();

      // Auto-save if signed in
      if (user) {
        const label = `${data!.jurisdiction} ${data!.clientType} — ${data!.taxYear || "undated"}`;
        const { error: saveErr } = await supabase.from("saved_analyses").insert({
          label,
          jurisdiction: data!.jurisdiction,
          client_type: data!.clientType,
          tax_year: data!.taxYear,
          tax_position: data!.taxPosition,
          analysis_data: result as unknown as Json,
          user_id: user.id,
        });
        if (!saveErr) setAutoSaved(true);
      }
    } catch (e: any) {
      const msg = e?.message || "An unexpected error occurred. Please try again.";
      setError(msg);
      setShowLoading(false);
      toast({
        title: "Analysis Failed",
        description: msg,
        variant: "destructive",
      });
    }
  };

  const handleTransitionComplete = useCallback(() => {
    setShowLoading(false);
  }, []);

  // Show gate for anonymous users who've hit the limit
  if (showGate && !user) {
    return <AuthGate />;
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
          <>
            <AnalysisReport analysis={analysis} formData={data} onBack={() => navigate("/")} alreadySaved={autoSaved} />
            {!user && <div className="mt-6"><SaveBanner /></div>}
          </>
        )}
      </main>
      {!showLoading && <AppFooter />}
    </div>
  );
};

export default Results;
