import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { TaxType } from "@/lib/inferTaxType";

interface Props {
  jurisdiction: string;
  taxType: TaxType;
}

interface Stats {
  total: number;
  lowerRiskPct: number;
  topWeakness: string;
}

const MIN_SAMPLES = 50;

const useCountUp = (target: number, durationMs = 900) => {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!target) {
      setValue(0);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return value;
};

const condense = (s: string, maxWords = 5) => {
  const words = s.replace(/[.,;:].*$/, "").trim().split(/\s+/);
  return words.slice(0, maxWords).join(" ");
};

const ComparablePositions = ({ jurisdiction, taxType }: Props) => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("comparable_outcomes")
        .select("risk_level, critical_weakness")
        .eq("jurisdiction", jurisdiction)
        .eq("tax_type", taxType)
        .limit(5000);

      if (cancelled) return;

      if (error || !data || data.length < MIN_SAMPLES) {
        setHidden(true);
        return;
      }

      const total = data.length;
      const lower = data.filter(
        (r) => r.risk_level === "LOW" || r.risk_level === "MEDIUM",
      ).length;
      const lowerRiskPct = Math.round((lower / total) * 100);

      // Most cited critical weakness (condensed to 3–5 words)
      const counts = new Map<string, number>();
      for (const row of data) {
        if (!row.critical_weakness) continue;
        const key = condense(row.critical_weakness).toLowerCase();
        if (!key) continue;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      let topWeakness = "Documentation gaps";
      let max = 0;
      for (const [k, v] of counts.entries()) {
        if (v > max) {
          max = v;
          topWeakness = k.replace(/\b\w/g, (c) => c.toUpperCase());
        }
      }

      setStats({ total, lowerRiskPct, topWeakness });
    })();
    return () => {
      cancelled = true;
    };
  }, [jurisdiction, taxType]);

  const totalCount = useCountUp(stats?.total ?? 0);
  const pctCount = useCountUp(stats?.lowerRiskPct ?? 0);

  if (hidden || !stats) return null;

  return (
    <div className="bg-card border border-border p-6">
      <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-5">
        Comparable Positions
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <div className="text-3xl sm:text-4xl font-serif font-bold text-foreground tabular-nums">
            {totalCount.toLocaleString()}
          </div>
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mt-2 leading-snug">
            {jurisdiction} {taxType} positions analysed
          </p>
        </div>

        <div>
          <div className="text-3xl sm:text-4xl font-serif font-bold text-sage tabular-nums">
            {pctCount}
            <span className="text-sm font-mono text-muted-foreground ml-0.5">%</span>
          </div>
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mt-2 leading-snug">
            Assessed as lower risk
          </p>
        </div>

        <div>
          <div className="text-lg sm:text-xl font-serif font-semibold text-foreground leading-tight">
            {stats.topWeakness}
          </div>
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mt-2 leading-snug">
            Most cited weakness
          </p>
        </div>
      </div>

      <p className="text-[10px] font-mono text-muted-foreground/60 mt-5 pt-4 border-t border-border">
        Based on anonymised PositionIQ analyses. Opted-in users only. Not legal advice.
      </p>
    </div>
  );
};

export default ComparablePositions;
