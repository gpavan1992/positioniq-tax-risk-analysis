import { ChevronDown } from "lucide-react";
import { useJurisdictionIntelligence } from "@/hooks/useJurisdictionIntelligence";
import { topicMatchesTaxType, type TaxType } from "@/lib/inferTaxType";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const InfoTooltip = ({
  label,
  full,
  className,
}: {
  label: string;
  full?: string;
  className?: string;
}) => {
  if (!full) {
    return <span className={className}>{label}</span>;
  }
  return (
    <Tooltip delayDuration={150}>
      <TooltipTrigger asChild>
        <span className={`${className ?? ""} cursor-help`}>{label}</span>
      </TooltipTrigger>
      <TooltipContent side="top" className="font-mono text-[11px]">
        {full}
      </TooltipContent>
    </Tooltip>
  );
};

const severityClass = (severity: string) => {
  if (severity.includes("HIGH") || severity.includes("NEW")) return "text-destructive";
  if (severity.includes("ELEVATED")) return "text-primary";
  return "text-muted-foreground";
};

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const isRecentlyUpdated = (iso: string) => {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  return Date.now() - t <= SEVEN_DAYS_MS;
};

const latestUpdated = (rows: { updated_at: string }[]): Date | null => {
  const times = rows
    .map((r) => new Date(r.updated_at).getTime())
    .filter((t) => !Number.isNaN(t));
  if (times.length === 0) return null;
  return new Date(Math.max(...times));
};

const formatUpdatedShort = (rows: { updated_at: string }[]) => {
  const d = latestUpdated(rows);
  return d ? d.toLocaleDateString(undefined, { month: "long", year: "numeric" }) : null;
};

const formatUpdatedFull = (rows: { updated_at: string }[]) => {
  const d = latestUpdated(rows);
  return d
    ? d.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : undefined;
};

const formatRowUpdatedShort = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

const formatRowUpdatedFull = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

interface Props {
  jurisdiction: string;
  open: boolean;
}

const JurisdictionIntelligence = ({ jurisdiction, open }: Props) => {
  const { rows } = useJurisdictionIntelligence(jurisdiction);
  const hasRows = !!rows && rows.length > 0;

  return (
    <div
      className={`grid transition-all duration-300 ease-out ${
        open && hasRows ? "grid-rows-[1fr] opacity-100 mt-3" : "grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="overflow-hidden">
        {hasRows && (
          <div className="border border-border bg-card rounded-md p-4">
            <div className="divide-y divide-border">
              {rows!.map((row) => (
                <div key={row.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-baseline gap-2 mb-1.5 flex-wrap">
                    <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-foreground">
                      {row.topic}
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground">—</span>
                    <span className={`text-[10px] font-mono uppercase tracking-[0.15em] ${severityClass(row.severity)}`}>
                      {row.severity}
                    </span>
                    {isRecentlyUpdated(row.updated_at) && (
                      <span className="text-[9px] font-mono uppercase tracking-[0.18em] text-primary border border-primary/40 px-1.5 py-0.5 ml-1">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-sans text-foreground/80 leading-relaxed">
                    {row.description}
                  </p>
                  <div className="flex items-center justify-between gap-2 mt-1.5 flex-wrap">
                    <InfoTooltip
                      label={`Updated ${formatRowUpdatedShort(row.updated_at) ?? "—"}`}
                      full={formatRowUpdatedFull(row.updated_at)}
                      className="text-[9px] font-mono uppercase tracking-[0.15em] text-muted-foreground/60"
                    />
                    <span className="text-[10px] font-mono text-muted-foreground/70">
                      {row.source}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-border">
              <InfoTooltip
                label={`Intelligence updated ${formatUpdatedShort(rows!) ?? "recently"}`}
                full={formatUpdatedFull(rows!)}
                className="text-[10px] font-mono text-muted-foreground/60"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Always-visible variant for the Results page.
 * If `highlightTaxType` is provided, rows whose topic matches that tax type
 * pulse to draw the reader's eye.
 */
export const JurisdictionIntelligencePanel = ({
  jurisdiction,
  highlightTaxType,
}: {
  jurisdiction: string;
  highlightTaxType?: TaxType;
}) => {
  const { rows } = useJurisdictionIntelligence(jurisdiction);
  if (!rows || rows.length === 0) return null;

  return (
    <div className="bg-card border border-border p-6">
      <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-4">
        {jurisdiction} Authority Intelligence
      </p>
      <div className="divide-y divide-border">
        {rows.map((row) => {
          const isMatch =
            !!highlightTaxType && topicMatchesTaxType(row.topic, highlightTaxType);
          return (
            <div
              key={row.id}
              className={`py-3 first:pt-0 last:pb-0 ${isMatch ? "intel-row-match" : ""}`}
            >
              <div className="flex items-baseline gap-2 mb-1.5 flex-wrap">
                <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-foreground">
                  {row.topic}
                </span>
                <span className="text-[10px] font-mono text-muted-foreground">—</span>
                <span className={`text-[10px] font-mono uppercase tracking-[0.15em] ${severityClass(row.severity)}`}>
                  {row.severity}
                </span>
                {isRecentlyUpdated(row.updated_at) && (
                  <span className="text-[9px] font-mono uppercase tracking-[0.18em] text-primary border border-primary/40 px-1.5 py-0.5 ml-1">
                    New
                  </span>
                )}
                {isMatch && (
                  <span className="text-[9px] font-mono uppercase tracking-[0.18em] text-primary border border-primary/40 px-1.5 py-0.5 ml-1">
                    Matches this analysis
                  </span>
                )}
              </div>
              <p className="text-xs font-sans text-foreground/80 leading-relaxed">
                {row.description}
              </p>
              <div className="flex items-center justify-between gap-2 mt-1.5 flex-wrap">
                <InfoTooltip
                  label={`Updated ${formatRowUpdatedShort(row.updated_at) ?? "—"}`}
                  full={formatRowUpdatedFull(row.updated_at)}
                  className="text-[9px] font-mono uppercase tracking-[0.15em] text-muted-foreground/60"
                />
                <span className="text-[10px] font-mono text-muted-foreground/70">
                  {row.source}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 pt-3 border-t border-border">
        <InfoTooltip
          label={`Intelligence updated ${formatUpdatedShort(rows) ?? "recently"}`}
          full={formatUpdatedFull(rows)}
          className="text-[10px] font-mono text-muted-foreground/60"
        />
      </div>
    </div>
  );
};

export const IntelligenceToggle = ({
  open,
  onClick,
  disabled,
}: {
  open: boolean;
  onClick: () => void;
  disabled?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="text-[10px] font-mono uppercase tracking-[0.15em] text-muted-foreground hover:text-primary transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
  >
    View Intelligence
    <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
  </button>
);

export default JurisdictionIntelligence;
