import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useSeo } from "@/hooks/useSeo";
import { AppHeader, AppFooter } from "@/components/AppShell";
import AnalysisReport from "@/components/AnalysisReport";
import type { TaxAnalysis } from "@/types/analysis";
import type { TaxFormData } from "@/data/sampleScenarios";
import type { StrengtheningPlan } from "@/types/strengthening";

const HistoryDetail = () => {
  useSeo({
    title: "Saved Analysis — PositionIQ",
    description: "Review a saved tax position analysis with weaknesses, citations, and strengthening notes.",
    image: "/og-history.jpg",
  });
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const [analysis, setAnalysis] = useState<TaxAnalysis | null>(null);
  const [formData, setFormData] = useState<TaxFormData | null>(null);
  const [strengthening, setStrengthening] = useState<StrengtheningPlan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/auth", { replace: true });
      return;
    }
    if (!id) return;
    (async () => {
      const { data, error } = await supabase
        .from("saved_analyses")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !data) {
        toast({ title: "Analysis not found", variant: "destructive" });
        navigate("/history");
        return;
      }

      setAnalysis(data.analysis_data as unknown as TaxAnalysis);
      setStrengthening(
        (data.strengthening_data as unknown as StrengtheningPlan | null) ?? null
      );
      setFormData({
        jurisdiction: data.jurisdiction || "",
        clientType: data.client_type || "",
        taxYear: data.tax_year || "",
        taxPosition: data.tax_position || "",
        additionalContext: "",
      });
      setLoading(false);
    })();
  }, [id, user, authLoading]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-sm font-mono text-muted-foreground">Loading…</p>
        </main>
        <AppFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />
      <main className="max-w-6xl mx-auto w-full px-6 py-6 flex-1">
        <button
          onClick={() => navigate("/history")}
          className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-primary transition-colors mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Analyses
        </button>
        {analysis && formData && (
          <AnalysisReport
            analysis={analysis}
            formData={formData}
            onBack={() => navigate("/history")}
            alreadySaved
            analysisId={id ?? null}
            initialStrengthening={strengthening}
          />
        )}
      </main>
      <AppFooter />
    </div>
  );
};

export default HistoryDetail;
