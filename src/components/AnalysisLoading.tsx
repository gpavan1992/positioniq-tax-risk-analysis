import { useState, useEffect } from "react";

const LOADING_MESSAGES = [
  "Reviewing applicable authorities",
  "Analysing the factual matrix",
  "Building arguments for the position",
  "Constructing counterarguments",
  "Evaluating analogous case law",
  "Assessing disclosure obligations",
  "Identifying critical weaknesses",
  "Formulating recommended next steps",
  "Compiling documentation checklist",
  "Finalising risk assessment",
];

const AnalysisLoading = () => {
  const [messageIndex, setMessageIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const msgInterval = setInterval(() => {
      setMessageIndex((i) => (i + 1) % LOADING_MESSAGES.length);
    }, 3000);
    return () => clearInterval(msgInterval);
  }, []);

  useEffect(() => {
    const progressInterval = setInterval(() => {
      setProgress((p) => {
        if (p >= 85) return 85;
        const increment = Math.max(0.3, (85 - p) * 0.06);
        return Math.min(85, p + increment);
      });
    }, 200);
    return () => clearInterval(progressInterval);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center">
      {/* Wordmark */}
      <div className="flex flex-col items-center mb-16">
        <span className="text-3xl sm:text-4xl font-serif font-semibold tracking-wide text-foreground">
          Position<span className="text-primary">IQ</span>
        </span>
        <span className="text-xs tracking-[0.3em] uppercase text-muted-foreground font-mono font-light mt-1">
          Tax Risk Analysis
        </span>
      </div>

      {/* Status message */}
      <p className="text-sm font-mono text-muted-foreground tracking-wide mb-8 transition-opacity duration-500">
        {LOADING_MESSAGES[messageIndex]}
      </p>

      {/* Thin accent progress line — full width at bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-border">
        <div
          className="h-full bg-primary transition-all duration-300 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};

export default AnalysisLoading;
