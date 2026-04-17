import { useAuth } from "@/contexts/AuthContext";

const STORAGE_KEY = "piq_analysis_count";
const MAX_FREE = 3;

export const useAnalysisGating = () => {
  const { user } = useAuth();

  const getCount = (): number => {
    try {
      return parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
    } catch {
      return 0;
    }
  };

  const increment = () => {
    if (user) return; // signed-in users don't count
    const next = getCount() + 1;
    localStorage.setItem(STORAGE_KEY, String(next));
  };

  const count = getCount();
  const showGate = !user && count >= MAX_FREE;

  return { canAnalyse: !showGate, analysisCount: count, showGate, increment };
};
