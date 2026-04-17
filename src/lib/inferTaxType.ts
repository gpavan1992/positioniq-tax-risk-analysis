import type { TaxAnalysis } from "@/types/analysis";
import type { TaxFormData } from "@/data/sampleScenarios";

export type TaxType =
  | "R&D"
  | "Transfer Pricing"
  | "PE"
  | "Hybrid Mismatch"
  | "Capital Gains"
  | "VAT"
  | "Pillar Two"
  | "Other";

const PATTERNS: Array<{ type: TaxType; re: RegExp }> = [
  { type: "R&D", re: /\b(r&d|research and development|§?\s*41\b|rdec|sme r&d)\b/i },
  { type: "Transfer Pricing", re: /\b(transfer pricing|arm[' ]?s length|cup method|profit split|tnmm|comparable uncontrolled)\b/i },
  { type: "PE", re: /\b(permanent establishment|\bpe\b|commissionnaire|dependent agent|fixed place of business)\b/i },
  { type: "Hybrid Mismatch", re: /\b(hybrid mismatch|part 6a|anti-hybrid|atad ii|deduction[/ ]non-inclusion)\b/i },
  { type: "Capital Gains", re: /\b(capital gains?|cgt|cgs|chargeable gain|disposal proceeds)\b/i },
  { type: "VAT", re: /\b(vat|value added tax|input tax|output tax|reverse charge)\b/i },
  { type: "Pillar Two", re: /\b(pillar two|pillar 2|globe|qdmtt|iir|utpr|gilti|sbie)\b/i },
];

export function inferTaxType(analysis: TaxAnalysis, form: TaxFormData): TaxType {
  const haystack = [
    analysis.restatement,
    analysis.riskExplanation,
    form.taxPosition,
    ...(analysis.criticalWeaknesses || []),
  ]
    .filter(Boolean)
    .join(" \n ");

  for (const { type, re } of PATTERNS) {
    if (re.test(haystack)) return type;
  }
  return "Other";
}

/**
 * Returns true when an intelligence row's topic is about the same subject
 * as the inferred tax type for the current analysis. Used to highlight
 * the matching row in the jurisdiction intelligence panel.
 */
export function topicMatchesTaxType(topic: string, taxType: TaxType): boolean {
  if (taxType === "Other") return false;
  const t = topic.toLowerCase();
  switch (taxType) {
    case "R&D":
      return /\br&d\b|research|tax credit/.test(t);
    case "Transfer Pricing":
      return /transfer pricing/.test(t);
    case "PE":
      return /\bpe\b|permanent establishment|commissionnaire/.test(t);
    case "Hybrid Mismatch":
      return /hybrid|mismatch/.test(t);
    case "Capital Gains":
      return /capital gain/.test(t);
    case "VAT":
      return /\bvat\b/.test(t);
    case "Pillar Two":
      return /pillar two|pillar 2|qdmtt|globe|gilti|subpart/.test(t);
    default:
      return false;
  }
}
