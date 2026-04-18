import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2, ChevronRight, Search, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { useUpgradeModal } from "@/contexts/UpgradeModalContext";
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

const RISK_FILTERS = ["All", "CRITICAL", "HIGH", "MEDIUM", "LOW"] as const;
type RiskFilter = (typeof RISK_FILTERS)[number];

const riskColor = (level: string) => {
  if (level === "CRITICAL") return "bg-crimson text-white";
  if (level === "HIGH") return "bg-crimson/70 text-white";
  if (level === "MEDIUM") return "bg-primary/80 text-primary-foreground";
  return "bg-sage text-white";
};

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

const History = () => {
  useSeo({
    title: "History — PositionIQ",
    description: "Saved analyses, audit trail, and a searchable archive of every position.",
    image: "/og-history.jpg",
  });
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const { isPro } = useSubscription();
  const { show: showUpgrade } = useUpgradeModal();
  const [rows, setRows] = useState<SavedRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("All");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/auth", { replace: true });
      return;
    }
    fetchSaved();
  }, [user, authLoading]);

  const fetchSaved = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("saved_analyses")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast({ title: "Error loading saved analyses", description: error.message, variant: "destructive" });
    } else {
      setRows((data as unknown as SavedRow[]) || []);
    }
    setLoading(false);
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else if (next.size < 2) {
        next.add(id);
      } else {
        const arr = Array.from(next);
        next.delete(arr[0]);
        next.add(id);
      }
      return next;
    });
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("saved_analyses").delete().eq("id", id);
    if (error) {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
    } else {
      setRows((r) => r.filter((row) => row.id !== id));
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleCompare = () => {
    const ids = Array.from(selected);
    if (ids.length !== 2) return;
    navigate(`/compare?a=${ids[0]}&b=${ids[1]}`);
  };

  // Filter rows
  const filtered = rows.filter((row) => {
    const a = row.analysis_data;
    if (riskFilter !== "All" && a.riskLevel !== riskFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      const matches =
        row.label.toLowerCase().includes(q) ||
        (row.jurisdiction || "").toLowerCase().includes(q) ||
        (a.restatement || "").toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });

  // Free tier: only the 3 most recent are accessible
  const FREE_HISTORY_LIMIT = 3;
  const visible = isPro ? filtered : filtered.slice(0, FREE_HISTORY_LIMIT);
  const lockedCount = isPro ? 0 : Math.max(0, rows.length - FREE_HISTORY_LIMIT);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />
      <main className="max-w-5xl mx-auto w-full px-6 py-10 flex-1">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h2 className="text-3xl font-serif font-semibold text-foreground">My Analyses</h2>
            <p className="text-xs font-mono text-muted-foreground mt-1">
              Select two analyses to compare side by side.
            </p>
          </div>
          {selected.size === 2 && (
            <Button
              onClick={handleCompare}
              size="sm"
              className="font-mono text-xs uppercase tracking-[0.15em] bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Compare Selected
            </Button>
          )}
        </div>

        {/* Search + filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search analyses…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-background border-border text-foreground font-mono text-xs placeholder:text-muted-foreground focus-visible:ring-primary rounded-none h-9"
            />
          </div>
          <div className="flex gap-1">
            {RISK_FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setRiskFilter(f)}
                className={`px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.1em] transition-colors border ${
                  riskFilter === f
                    ? "border-primary text-primary bg-primary/5"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {f === "All" ? "All" : f}
              </button>
            ))}
          </div>
        </div>

        {loading && <p className="text-sm font-mono text-muted-foreground">Loading…</p>}

        {!loading && rows.length === 0 && (
          <div className="text-center py-20">
            <p className="text-muted-foreground font-sans text-sm mb-1">No analyses saved yet.</p>
            <p className="text-muted-foreground font-sans text-xs mb-6">
              Run your first stress test to get started.
            </p>
            <Button
              variant="outline"
              onClick={() => navigate("/")}
              className="font-mono text-xs border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
            >
              ← Run an Analysis
            </Button>
          </div>
        )}

        {!loading && rows.length > 0 && filtered.length === 0 && (
          <p className="text-sm font-mono text-muted-foreground text-center py-12">No matching analyses.</p>
        )}

        {!loading && visible.length > 0 && (
          <div className="space-y-1">
            {visible.map((row) => {
              const a = row.analysis_data;
              const isSelected = selected.has(row.id);
              const summary = a.restatement
                ? a.restatement.length > 120
                  ? a.restatement.slice(0, 120) + "…"
                  : a.restatement
                : row.label;

              return (
                <div
                  key={row.id}
                  onClick={() => navigate(`/history/${row.id}`)}
                  className={`border p-4 cursor-pointer transition-colors ${
                    isSelected
                      ? "border-primary/40 bg-primary/5"
                      : "border-border bg-card hover:border-border hover:bg-secondary/50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 shrink-0 ${riskColor(a.riskLevel)}`}>
                          {a.riskLevel} · {a.riskScore}
                        </span>
                        <p className="text-sm font-sans text-foreground truncate">{summary}</p>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground flex-wrap">
                        <span className="border border-border px-1.5 py-0.5">{row.jurisdiction}</span>
                        <span className="text-border">·</span>
                        <span>{formatDate(row.created_at)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelect(row.id);
                        }}
                        className={`p-1.5 text-[10px] font-mono uppercase tracking-wider transition-colors ${
                          isSelected ? "text-primary" : "text-muted-foreground hover:text-foreground"
                        }`}
                        title="Select for comparison"
                      >
                        {isSelected ? "✓ Compare" : "Compare"}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(row.id);
                        }}
                        className="p-1.5 text-muted-foreground hover:text-crimson transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                </div>
              );
            })}

            {lockedCount > 0 && (
              <button
                type="button"
                onClick={() => showUpgrade("Upgrade to view your full history")}
                className="w-full mt-3 border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 transition-colors p-5 flex items-center gap-3 text-left"
              >
                <Lock className="h-4 w-4 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-sans text-foreground">
                    <span className="font-medium">{lockedCount} more {lockedCount === 1 ? "analysis is" : "analyses are"} locked</span>
                  </p>
                  <p className="text-xs font-mono text-muted-foreground mt-0.5">
                    Free plan keeps the 3 most recent · upgrade to Pro for unlimited history
                  </p>
                </div>
                <span className="text-xs font-mono uppercase tracking-[0.15em] text-primary shrink-0">
                  Upgrade →
                </span>
              </button>
            )}
          </div>
        )}
      </main>
      <AppFooter />
    </div>
  );
};

export default History;
