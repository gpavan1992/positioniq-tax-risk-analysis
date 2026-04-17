import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface ConfidenceLegendProps {
  /** Optional extra classes for the trigger button */
  className?: string;
  /** Popover alignment relative to the trigger */
  align?: "start" | "center" | "end";
  /** Popover side */
  side?: "top" | "right" | "bottom" | "left";
}

/**
 * Small info icon that opens a popover explaining HIGH / MEDIUM / LOW
 * confidence badges used throughout the analysis report.
 */
export const ConfidenceLegend = ({
  className,
  align = "end",
  side = "bottom",
}: ConfidenceLegendProps) => (
  <Popover>
    <PopoverTrigger asChild>
      <button
        type="button"
        aria-label="What do confidence levels mean?"
        className={cn(
          "p-1 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors no-print",
          className,
        )}
      >
        <Info className="h-3.5 w-3.5" />
      </button>
    </PopoverTrigger>
    <PopoverContent align={align} side={side} className="w-72 p-4 text-xs font-sans">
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
);

export default ConfidenceLegend;

interface PrintConfidenceLegendProps {
  className?: string;
}

/**
 * Static, always-visible version of the confidence legend for printed/PDF
 * output. Uses the `print-only` utility so it does not appear on screen
 * (the interactive `<ConfidenceLegend />` popover is used there instead).
 */
export const PrintConfidenceLegend = ({ className }: PrintConfidenceLegendProps) => (
  <div
    className={cn(
      "hidden print:block border border-border bg-muted/20 p-3 mb-4",
      className,
    )}
  >
    <p className="text-[9px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-2">
      Confidence Levels
    </p>
    <ul className="space-y-1.5 text-[11px] font-sans">
      <li className="flex gap-2">
        <span className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 border text-sage border-sage/30 h-fit shrink-0">
          HIGH
        </span>
        <span className="text-foreground/80 leading-snug">
          Settled law or clear statutory authority directly on point.
        </span>
      </li>
      <li className="flex gap-2">
        <span className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 border text-amber-600 border-amber-500/40 h-fit shrink-0">
          MEDIUM
        </span>
        <span className="text-foreground/80 leading-snug">
          Reasoned position supported by analogous authority — open to challenge.
        </span>
      </li>
      <li className="flex gap-2">
        <span className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 border text-destructive border-destructive/30 h-fit shrink-0">
          LOW
        </span>
        <span className="text-foreground/80 leading-snug">
          Novel, unsettled, or relies on facts that may not survive scrutiny.
        </span>
      </li>
    </ul>
  </div>
);
