export interface TaxAnalysis {
  restatement: string;
  riskLevel: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  riskScore: number;
  riskExplanation: string;
  outcomeProbabilities: {
    favourable: number;
    unfavourable: number;
    settled: number;
  };
  supportingArguments: {
    argument: string;
    legalAuthority: string;
    strength: "Strong" | "Moderate" | "Weak";
    confidence?: "HIGH" | "MEDIUM" | "LOW";
    caveat: string;
  }[];
  counterArguments: {
    argument: string;
    legalAuthority: string;
    strength: "Strong" | "Moderate" | "Weak";
    confidence?: "HIGH" | "MEDIUM" | "LOW";
    caveat: string;
  }[];
  analogousCases: {
    caseName: string;
    outcome: string;
    relevance: string;
    applicability: string;
  }[];
  criticalWeaknesses: string[];
  recommendedNextSteps: {
    step: string;
    priority: "Immediate" | "Short-term" | "Long-term";
    owner: string;
    rationale: string;
  }[];
  documentationChecklist: string[];
  disclosureObligations: string;
  proceduralNotes: string;
}