import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useSeo } from "@/hooks/useSeo";
import { AppHeader, AppFooter } from "@/components/AppShell";
import type { TaxAnalysis } from "@/types/analysis";

interface SavedRow {
  id: string;
  label: string;
  jurisdiction: string | null;
  client_type: string | null;
  tax_year: string | null;
  analysis_data: TaxAnalysis;
  created_at: string;
}

const strengthColor = (s: string) => {
  if (s === "Strong") return "text-sage";
  if (s === "Moderate") return "text-primary";
  return "text-crimson";
};

const riskBadge = (level: string) => {
  if (level === "CRITICAL") return "bg-crimson text-white";
  if (level === "HIGH") return "bg-crimson/70 text-white";
  if (level === "MEDIUM") return "bg-primary/80 text-primary-foreground";
  return "bg-sage text-white";
};

const riskBar = (level: string) => {
  if (level === "CRITICAL") return "bg-crimson";
  if (level === "HIGH") return "bg-crimson/70";
  if (level === "MEDIUM") return "bg-primary";
  return "bg-sage";
};

const Compare = () => {
  useSeo({
    title: "Compare Analyses — PositionIQ",
    description: "Side-by-side comparison of saved tax positions, weaknesses, and risk scores.",
    image: "/og-history.jpg",
  });
  const navigate = useNavigate();
  const { toast } = useToast();
  const [params] = useSearchParams();
  const idA = params.get("a");
  const idB = params.get("b");
  const [a, setA] = useState<SavedRow | null>(null);
  const [b, setB] = useState<SavedRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!idA || !idB) return;
    loadBoth();
  }, [idA, idB]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadBoth = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("saved_analyses")
      .select("*")
      .in("id", [idA!, idB!]);

    if (error || !data || data.length < 2) {
      toast({ title: "Could not load analyses", description: error?.message || "One or both analyses not found.", variant: "destructive" });
      setLoading(false);
      return;
    }
    setA(data.find((r) => r.id === idA) as unknown as SavedRow);
    setB(data.find((r) => r.id === idB) as unknown as SavedRow);
    setLoading(false);
  };

  if (!idA || !idB) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <AppHeader />
        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 text-center flex-1">
          <p className="text-muted-foreground mb-4 font-sans">Select two analyses from the saved list to compare.</p>
          <Button variant="outline" onClick={() => navigate("/history")}>Go to Saved Analyses</Button>
        </main>
        <AppFooter />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <AppHeader />
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 flex-1">
          <p className="text-sm text-muted-foreground font-mono">Loading analyses…</p>
        </main>
        <AppFooter />
      </div>
    );
  }

  if (!a || !b) return null;

  const aa = a.analysis_data;
  const bb = b.analysis_data;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader maxW="max-w-7xl" />
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 flex-1">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h2 className="text-2xl font-serif font-semibold text-foreground">Side-by-Side Comparison</h2>
          <Button variant="outline" size="sm" onClick={() => navigate("/history")} className="font-mono text-xs">
            ← Back to Saved
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ComparisonColumn row={a} analysis={aa} />
          <ComparisonColumn row={b} analysis={bb} />
        </div>

        <div className="mt-8 bg-card border border-border p-5">
          <h3 className="text-base font-serif font-semibold text-foreground mb-4 pb-2 border-b border-border">
            Outcome Comparison
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-4 text-muted-foreground font-medium font-mono text-xs">Metric</th>
                  <th className="text-center py-2 px-4 text-muted-foreground font-medium font-mono text-xs">{a.label}</th>
                  <th className="text-center py-2 pl-4 text-muted-foreground font-medium font-mono text-xs">{b.label}</th>
                </tr>
              </thead>
              <tbody>
                <CompareRow label="Risk Score" valA={`${aa.riskScore} / 100`} valB={`${bb.riskScore} / 100`} />
                <CompareRow label="Risk Level" valA={aa.riskLevel} valB={bb.riskLevel} />
                <CompareRow label="Favourable" valA={`${aa.outcomeProbabilities.favourable}%`} valB={`${bb.outcomeProbabilities.favourable}%`} />
                <CompareRow label="Unfavourable" valA={`${aa.outcomeProbabilities.unfavourable}%`} valB={`${bb.outcomeProbabilities.unfavourable}%`} />
                <CompareRow label="Settled" valA={`${aa.outcomeProbabilities.settled}%`} valB={`${bb.outcomeProbabilities.settled}%`} />
                <CompareRow label="Supporting Args" valA={`${aa.supportingArguments.length}`} valB={`${bb.supportingArguments.length}`} />
                <CompareRow label="Counter Args" valA={`${aa.counterArguments.length}`} valB={`${bb.counterArguments.length}`} />
                <CompareRow label="Weaknesses" valA={`${aa.criticalWeaknesses.length}`} valB={`${bb.criticalWeaknesses.length}`} />
              </tbody>
            </table>
          </div>
        </div>
      </main>
      <AppFooter />
    </div>
  );
};

const ComparisonColumn = ({ row, analysis }: { row: SavedRow; analysis: TaxAnalysis }) => (
  <div className="bg-card border border-border overflow-hidden">
    <div className="p-4 border-b border-border">
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-medium text-foreground">{row.label}</p>
        <span className={`text-xs font-mono font-bold px-2 py-0.5 shrink-0 ${riskBadge(analysis.riskLevel)}`}>
          {analysis.riskLevel}
        </span>
      </div>
      <div className="text-xs text-muted-foreground font-mono flex gap-2 flex-wrap">
        <span>{row.jurisdiction}</span>·<span>{row.client_type}</span>·<span>{row.tax_year || "—"}</span>
      </div>
    </div>

    <div className="p-4 space-y-4">
      <div>
        <div className="flex items-baseline gap-1 mb-1">
          <span className="text-2xl font-serif font-bold text-foreground">{analysis.riskScore}</span>
          <span className="text-sm text-muted-foreground font-mono">/ 100</span>
        </div>
        <div className="w-full h-2 bg-muted overflow-hidden">
          <div className={`h-full ${riskBar(analysis.riskLevel)}`} style={{ width: `${analysis.riskScore}%` }} />
        </div>
      </div>

      <p className="text-xs text-foreground/80 font-sans italic border-l-2 border-primary pl-3 leading-relaxed">
        {analysis.restatement}
      </p>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div>
          <p className="text-lg font-serif font-bold text-sage">{analysis.outcomeProbabilities.favourable}%</p>
          <p className="text-xs text-muted-foreground font-mono">Favourable</p>
        </div>
        <div>
          <p className="text-lg font-serif font-bold text-crimson">{analysis.outcomeProbabilities.unfavourable}%</p>
          <p className="text-xs text-muted-foreground font-mono">Unfavourable</p>
        </div>
        <div>
          <p className="text-lg font-serif font-bold text-primary">{analysis.outcomeProbabilities.settled}%</p>
          <p className="text-xs text-muted-foreground font-mono">Settled</p>
        </div>
      </div>

      <div>
        <p className="text-xs font-mono font-medium text-foreground mb-2">Key Supporting Arguments</p>
        <div className="space-y-1.5">
          {analysis.supportingArguments.slice(0, 3).map((a, i) => (
            <div key={i} className="text-xs text-muted-foreground font-sans flex gap-1.5">
              <span className={`font-medium font-mono shrink-0 ${strengthColor(a.strength)}`}>[{a.strength}]</span>
              <span className="line-clamp-2">{a.argument}</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-mono font-medium text-foreground mb-2">Critical Weaknesses</p>
        <ul className="space-y-1">
          {analysis.criticalWeaknesses.slice(0, 3).map((w, i) => (
            <li key={i} className="text-xs text-crimson font-sans flex gap-1.5">
              <span className="text-crimson shrink-0">•</span>
              <span className="line-clamp-2">{w}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </div>
);

const CompareRow = ({ label, valA, valB }: { label: string; valA: string; valB: string }) => (
  <tr className="border-b border-border last:border-0">
    <td className="py-2 pr-4 text-foreground font-medium font-mono text-xs">{label}</td>
    <td className="py-2 px-4 text-center text-foreground font-mono">{valA}</td>
    <td className="py-2 pl-4 text-center text-foreground font-mono">{valB}</td>
  </tr>
);

export default Compare;
