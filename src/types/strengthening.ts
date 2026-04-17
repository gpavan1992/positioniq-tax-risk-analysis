export type Strength = "WEAK" | "MODERATE" | "STRONG";

export interface StrengtheningImprovement {
  weakness: string;
  recommendedFix: string;
  currentStrength: Strength;
  improvedStrength: Strength;
  scoreReductionMin: number;
  scoreReductionMax: number;
}

export interface StrengtheningPlan {
  improvements: StrengtheningImprovement[];
  revisedRiskScore: number;
  summary: string;
}
