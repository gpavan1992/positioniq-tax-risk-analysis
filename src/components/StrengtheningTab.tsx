import { Lock, TrendingDown, ArrowRight, Sparkles } from "lucide-react";
import type { StrengtheningPlan, Strength } from "@/types/strengthening";

const strengthBadge = (s: Strength) => {
  if (s === "STRONG") return "text-sage border-sage/40 bg-sage/5";
  if (s === "MODERATE") return "text-primary border-primary/40 bg-primary/5";
  return "text-crimson border-crimson/40 bg-crimson/5";
};

interface Props {
  isPro: boolean;
  loading: boolean;
  error: string | null;
  plan: StrengtheningPlan | null;
  originalScore: number;
  onUpgrade: () => void;
}

export const StrengtheningTab = ({
  isPro,
  loading,
  error,
  plan,
  originalScore,
  onUpgrade,
}: Props) => {
  /* ── Pro gate ── */
  if (!isPro) {
    return (
      <div className="relative">
        {/* Blurred placeholder content */}
        <div className="space-y-3 blur-[6px] select-none pointer-events-none p-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="border border-border bg-card p-5 space-y-3">
              <div className="h-3 bg-muted w-2/3" />
              <div className="h-2 bg-muted/60 w-full" />
              <div className="h-2 bg-muted/60 w-5/6" />
              <div className="flex items-center gap-3 pt-2">
                <div className="h-6 w-20 bg-muted" />
                <div className="h-6 w-6 bg-muted" />
                <div className="h-6 w-24 bg-muted" />
              </div>
            </div>
          ))}
        </div>

        {/* Overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-background/40 backdrop-blur-sm">
          <div className="text-center max-w-sm px-6 py-10 border border-primary/30 bg-card shadow-lg">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4">
              <Lock className="h-5 w-5 text-primary" />
            </div>
            <h3 className="text-xl font-serif font-semibold text-foreground mb-2">
              Position Strengthening is a Pro feature
            </h3>
            <p className="text-xs font-mono text-muted-foreground mb-5 leading-relaxed">
              See exactly what to fix, how it improves each argument, and how
              much it lowers your risk score.
            </p>
            <button
              onClick={onUpgrade}
              className="px-5 h-10 bg-primary text-primary-foreground hover:bg-primary/90 font-sans text-xs uppercase tracking-[0.2em] font-medium transition-colors"
            >
              Upgrade to Pro →
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ── Loading state ── */
  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center text-center">
        <div className="relative mb-5">
          <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping" />
          <div className="relative w-3 h-3 rounded-full bg-primary" />
        </div>
        <p className="text-xs font-mono text-muted-foreground uppercase tracking-[0.25em]">
          Identifying improvements…
        </p>
        <p className="text-[10px] font-mono text-muted-foreground/60 mt-2">
          Senior counsel review · ~15s
        </p>
      </div>
    );
  }

  /* ── Error state ── */
  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm font-sans text-crimson mb-1">
          Couldn't generate strengthening plan
        </p>
        <p className="text-xs font-mono text-muted-foreground">{error}</p>
      </div>
    );
  }

  if (!plan || plan.improvements.length === 0) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm font-sans text-muted-foreground">
          No strengthening recommendations available for this analysis.
        </p>
      </div>
    );
  }

  /* ── Loaded ── */
  const reduction = originalScore - plan.revisedRiskScore;

  return (
    <div className="p-5 space-y-4">
      {plan.summary && (
        <p className="text-sm font-sans text-foreground/80 italic border-l-2 border-primary pl-4 leading-relaxed">
          {plan.summary}
        </p>
      )}

      <div className="space-y-3">
        {plan.improvements.map((imp, i) => (
          <div
            key={i}
            className="border border-border bg-card overflow-hidden page-break-inside-avoid"
          >
            <div className="flex">
              <div className="w-1 shrink-0 bg-primary" />
              <div className="flex-1 p-5 space-y-4">
                {/* Weakness */}
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-1.5">
                    Weakness
                  </p>
                  <p className="text-sm font-sans text-foreground/80 leading-relaxed">
                    {imp.weakness}
                  </p>
                </div>

                {/* Recommended Fix */}
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary mb-1.5">
                    Recommended Fix
                  </p>
                  <p className="text-sm font-sans text-foreground leading-relaxed">
                    {imp.recommendedFix}
                  </p>
                </div>

                {/* Bottom row: argument impact + score impact */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border">
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-2">
                      Argument Impact
                    </p>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-mono uppercase tracking-wider px-2 py-1 border ${strengthBadge(
                          imp.currentStrength,
                        )}`}
                      >
                        {imp.currentStrength}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                      <span
                        className={`text-[10px] font-mono uppercase tracking-wider px-2 py-1 border ${strengthBadge(
                          imp.improvedStrength,
                        )}`}
                      >
                        {imp.improvedStrength}
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-2">
                      Score Impact
                    </p>
                    <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                      <TrendingDown className="h-3.5 w-3.5" />
                      <span className="text-sm font-mono font-semibold">
                        −{imp.scoreReductionMin} to −{imp.scoreReductionMax} pts
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary panel */}
      <div className="border border-primary/30 bg-primary/5 p-6 mt-6 page-break-inside-avoid">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary">
            Estimated Revised Risk Score if all fixes implemented
          </p>
        </div>
        <div className="flex items-center justify-center gap-6 sm:gap-10 mb-5 flex-wrap">
          <div className="text-center">
            <div className="text-5xl sm:text-6xl font-serif font-bold text-foreground/60">
              {originalScore}
            </div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mt-1">
              Current
            </p>
          </div>
          <ArrowRight className="h-6 w-6 text-primary shrink-0" />
          <div className="text-center">
            <div className="text-5xl sm:text-6xl font-serif font-bold text-sage">
              {plan.revisedRiskScore}
            </div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-sage mt-1">
              Revised
            </p>
          </div>
        </div>
        {reduction > 0 && (
          <p className="text-center text-xs font-mono text-muted-foreground">
            Total reduction:{" "}
            <span className="text-sage font-semibold">−{reduction} points</span>
          </p>
        )}

        {/* Animated bars */}
        <div className="mt-6 space-y-3">
          <div>
            <div className="flex justify-between text-[10px] font-mono text-muted-foreground mb-1">
              <span>Current</span>
              <span>{originalScore} / 100</span>
            </div>
            <div className="w-full h-1.5 bg-border overflow-hidden">
              <div
                className="h-full bg-foreground/50 animate-bar-fill"
                style={{
                  // @ts-expect-error css var
                  "--bar-width": `${originalScore}%`,
                  animationDelay: "100ms",
                  animationFillMode: "forwards",
                  width: "0%",
                }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[10px] font-mono text-muted-foreground mb-1">
              <span>Revised</span>
              <span className="text-sage">{plan.revisedRiskScore} / 100</span>
            </div>
            <div className="w-full h-1.5 bg-border overflow-hidden">
              <div
                className="h-full bg-sage animate-bar-fill"
                style={{
                  // @ts-expect-error css var
                  "--bar-width": `${plan.revisedRiskScore}%`,
                  animationDelay: "400ms",
                  animationFillMode: "forwards",
                  width: "0%",
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
