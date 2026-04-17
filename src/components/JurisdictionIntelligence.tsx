import { ChevronDown } from "lucide-react";

type Severity = "HIGH SCRUTINY" | "ELEVATED" | "ACTIVE" | "HIGH" | "NEW ENFORCEMENT" | "ELEVATED GLOBALLY";

interface IntelRow {
  topic: string;
  severity: string;
  description: string;
  source: string;
}

const intelligence: Record<string, IntelRow[]> = {
  UK: [
    {
      topic: "R&D Relief",
      severity: "HIGH SCRUTINY",
      description:
        "HMRC opened 22% more R&D enquiries in 2024/25. Contractor costs and qualifying activity are the primary challenge areas.",
      source: "HMRC Annual Report 2023–24",
    },
    {
      topic: "Transfer Pricing",
      severity: "ELEVATED",
      description:
        "HMRC's Large Business directorate increased transfer pricing referrals by 18% in 2024. IP licensing structures under close review.",
      source: "HMRC TAAR Statistics 2024",
    },
    {
      topic: "Hybrid Mismatches",
      severity: "ACTIVE",
      description:
        "HMRC pursuing novel GAAR arguments alongside Part 6A challenges. First-tier Tribunal cases pending on structured arrangement definition.",
      source: "CIOT Technical Newsletter, Q1 2026",
    },
  ],
  US: [
    {
      topic: "Transfer Pricing",
      severity: "HIGH",
      description:
        "IRS LB&I campaign active on intra-group IP licensing. Profit split method being pushed over CUT method in technology sector.",
      source: "IRS LB&I Campaign Update 2025",
    },
    {
      topic: "Subpart F / GILTI",
      severity: "ELEVATED",
      description:
        "Increased CFC examinations following TCJA implementation. GILTI high-tax exclusion elections under scrutiny.",
      source: "IRS Data Book 2024",
    },
    {
      topic: "R&D Tax Credits",
      severity: "ACTIVE",
      description:
        "IRS increased documentation requirements for §41 credits. Employee vs contractor qualification is a frequent challenge point.",
      source: "IRS Notice 2023-63",
    },
  ],
  EU: [
    {
      topic: "Pillar Two / QDMTT",
      severity: "NEW ENFORCEMENT",
      description:
        "First year of live GloBE enforcement globally. Novel disputes on SBIE eligibility and deferred tax asset treatment. No binding precedents yet.",
      source: "OECD Inclusive Framework Guidance, 2024",
    },
    {
      topic: "PE / Commissionnaire",
      severity: "HIGH",
      description:
        "Post-MLI enforcement accelerating across member states. Dutch and German authorities most active on dependent agent PE cases.",
      source: "EU Joint Transfer Pricing Forum 2025",
    },
    {
      topic: "DAC6 Cross-Border",
      severity: "ACTIVE",
      description:
        "Member states cross-referencing DAC6 disclosures. Hallmark D1 arrangements under heightened review.",
      source: "European Commission Tax Report 2025",
    },
  ],
  "Multi-jurisdiction": [
    {
      topic: "MAP Filings",
      severity: "ELEVATED GLOBALLY",
      description:
        "MAP filings increased 23% in 2024. Double taxation risk highest in US-EU and UK-EU combinations.",
      source: "OECD MAP Statistics 2024",
    },
    {
      topic: "Pillar Two Interaction",
      severity: "ACTIVE",
      description:
        "Multi-jurisdiction groups facing compounding adjustments as IIR, UTPR and QDMTT interact across different filing deadlines.",
      source: "OECD Administrative Guidance, 2024",
    },
    {
      topic: "Transfer Pricing Globally",
      severity: "HIGH",
      description:
        "Cross-border related party transactions face increased scrutiny in all major jurisdictions simultaneously following BEPS implementation.",
      source: "OECD Transfer Pricing Guidelines 2022",
    },
  ],
};

const severityClass = (severity: string) => {
  if (severity.includes("HIGH") || severity.includes("NEW")) return "text-destructive";
  if (severity.includes("ELEVATED")) return "text-primary";
  return "text-muted-foreground";
};

interface Props {
  jurisdiction: string;
  open: boolean;
}

const JurisdictionIntelligence = ({ jurisdiction, open }: Props) => {
  const rows = intelligence[jurisdiction];

  return (
    <div
      className={`grid transition-all duration-300 ease-out ${
        open && rows ? "grid-rows-[1fr] opacity-100 mt-3" : "grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="overflow-hidden">
        {rows && (
          <div className="border border-border bg-card rounded-md p-4">
            <div className="divide-y divide-border">
              {rows.map((row) => (
                <div key={row.topic} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-baseline gap-2 mb-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-foreground">
                      {row.topic}
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground">—</span>
                    <span className={`text-[10px] font-mono uppercase tracking-[0.15em] ${severityClass(row.severity)}`}>
                      {row.severity}
                    </span>
                  </div>
                  <p className="text-xs font-sans text-foreground/80 leading-relaxed">
                    {row.description}
                  </p>
                  <p className="text-[10px] font-mono text-muted-foreground/70 text-right mt-1.5">
                    {row.source}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-[10px] font-mono text-muted-foreground/60 mt-3 pt-3 border-t border-border">
              Intelligence updated April 2026
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Always-visible variant for the Results page. Renders the same intelligence
 * rows without the collapse animation, with a section label.
 */
export const JurisdictionIntelligencePanel = ({ jurisdiction }: { jurisdiction: string }) => {
  const rows = intelligence[jurisdiction];
  if (!rows) return null;

  return (
    <div className="bg-card border border-border p-6">
      <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-4">
        {jurisdiction} Authority Intelligence
      </p>
      <div className="divide-y divide-border">
        {rows.map((row) => (
          <div key={row.topic} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-baseline gap-2 mb-1.5">
              <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-foreground">
                {row.topic}
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">—</span>
              <span className={`text-[10px] font-mono uppercase tracking-[0.15em] ${severityClass(row.severity)}`}>
                {row.severity}
              </span>
            </div>
            <p className="text-xs font-sans text-foreground/80 leading-relaxed">
              {row.description}
            </p>
            <p className="text-[10px] font-mono text-muted-foreground/70 text-right mt-1.5">
              {row.source}
            </p>
          </div>
        ))}
      </div>
      <p className="text-[10px] font-mono text-muted-foreground/60 mt-4 pt-3 border-t border-border">
        Intelligence updated April 2026
      </p>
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
