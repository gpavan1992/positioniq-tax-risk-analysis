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
