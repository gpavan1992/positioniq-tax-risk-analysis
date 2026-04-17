import { useState, useEffect, useRef, useCallback } from "react";

/* ── Data Cards ── */
const STATS = [
  { number: "£47,000", label: "AVERAGE COST OF A TAX DISPUTE FOR AN SME", source: "HM Treasury / HMRC CSST Data 2024" },
  { number: "73 days", label: "AVERAGE TIME TO PREPARE A RESPONSE TO AN HMRC ENQUIRY", source: "CIOT Member Survey, 2023" },
  { number: "6.3%", label: "ANNUAL GROWTH IN TAX AUTHORITY AUDIT ACTIVITY GLOBALLY", source: "Thomson Reuters State of the Tax Professional 2025" },
  { number: "£1 in £3", label: "OF DISPUTED TAX IS RESOLVED IN TAXPAYER'S FAVOUR WHEN PROFESSIONALLY REPRESENTED", source: "HMRC Annual Report 2023–24" },
  { number: "41%", label: "OF ACCOUNTING FIRMS NOW USING AI — UP FROM 9% IN 2024", source: "Wolters Kluwer Future Ready Accountant Report 2025" },
  { number: "2,800+", label: "ORGANISATIONS INCLUDING BIG FOUR NOW USE AI FOR TAX OUTCOME PREDICTION", source: "Blue J Legal, 2025" },
];

const STAGES = [
  "Reviewing applicable statutes",
  "Constructing taxpayer arguments",
  "Building authority counterarguments",
  "Identifying analogous cases",
  "Assessing critical weaknesses",
  "Formulating recommended actions",
  "Finalising risk assessment",
];

/* ── Scanning Wave component ── */
const WAVE_BARS = 10;
const ScanningWave = ({ stageIndex }: { stageIndex: number }) => {
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    setPulse(true);
    const t = setTimeout(() => setPulse(false), 300);
    return () => clearTimeout(t);
  }, [stageIndex]);

  return (
    <div className="flex items-center justify-center gap-[6px] h-[72px]">
      {Array.from({ length: WAVE_BARS }).map((_, i) => (
        <div
          key={i}
          className="w-[2px] rounded-full"
          style={{
            backgroundColor: "hsl(var(--primary))",
            opacity: 0.4 + 0.6 * Math.sin((i / (WAVE_BARS - 1)) * Math.PI),
            animation: `waveBar 1.5s ease-in-out ${i * 0.1}s infinite`,
            transform: pulse ? "scaleY(1.5)" : "scaleY(1)",
            transition: "transform 0.3s ease-out",
          }}
        />
      ))}
      <style>{`
        @keyframes waveBar {
          0%, 100% { height: 20px; }
          50% { height: 44px; }
        }
      `}</style>
    </div>
  );
};

/* ── Logo Icon SVG ── */
const LogoIcon = ({ size = 48, drawProgress }: { size?: number; drawProgress: number }) => {
  const dashLen = 300;
  const drawn = dashLen * (1 - drawProgress);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <polygon
        points="15,10 50,50 15,90"
        stroke="hsl(var(--foreground))"
        strokeWidth="2"
        fill={drawProgress >= 1 ? "hsl(var(--foreground))" : "none"}
        strokeDasharray={dashLen}
        strokeDashoffset={drawn}
        style={{ transition: "fill 0.3s ease" }}
      />
      <polygon
        points="85,10 50,50 85,90"
        stroke="hsl(var(--primary))"
        strokeWidth="2"
        fill={drawProgress >= 1 ? "hsl(var(--primary))" : "none"}
        strokeDasharray={dashLen}
        strokeDashoffset={drawn}
        style={{ transition: "fill 0.3s ease" }}
      />
    </svg>
  );
};

interface Props {
  analysisReady: boolean;
  onTransitionComplete: () => void;
}

const CinematicLoading = ({ analysisReady, onTransitionComplete }: Props) => {
  const [phase, setPhase] = useState<"logo-draw" | "logo-settle" | "running" | "exit">("logo-draw");
  const [logoDrawProgress, setLogoDrawProgress] = useState(0);
  const [logoTextPhase, setLogoTextPhase] = useState(0);
  const [logoSettled, setLogoSettled] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [cardOpacity, setCardOpacity] = useState(0);
  const [cursorVisible, setCursorVisible] = useState(true);
  const [exitSweep, setExitSweep] = useState(0);
  const [exitFade, setExitFade] = useState(false);
  const cardTimerRef = useRef<number>(0);
  const cardShownAtRef = useRef<number>(Date.now());

  // ── Phase 1: Logo draw animation (0–1.2s) ──
  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      const elapsed = (now - start) / 900;
      setLogoDrawProgress(Math.min(1, elapsed));
      if (elapsed < 1) {
        frame = requestAnimationFrame(animate);
      } else {
        setTimeout(() => setLogoTextPhase(1), 50);
        setTimeout(() => setLogoTextPhase(2), 350);
        setTimeout(() => {
          setPhase("logo-settle");
          setTimeout(() => {
            setLogoSettled(true);
            setPhase("running");
          }, 500);
        }, 600);
      }
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  // ── Cursor blink ──
  useEffect(() => {
    const interval = setInterval(() => setCursorVisible(v => !v), 530);
    return () => clearInterval(interval);
  }, []);

  // ── Stage cycling (every 5.5s) ──
  useEffect(() => {
    if (phase !== "running") return;
    const interval = setInterval(() => {
      setStageIndex(i => (i + 1) % STAGES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [phase]);

  // ── Card cycling (every 6s with crossfade) ──
  useEffect(() => {
    if (phase !== "running") return;
    setCardOpacity(1);
    cardShownAtRef.current = Date.now();

    const interval = setInterval(() => {
      setCardOpacity(0);
      setTimeout(() => {
        setCardIndex(i => (i + 1) % STATS.length);
        setCardOpacity(1);
        cardShownAtRef.current = Date.now();
      }, 400);
    }, 5000);
    cardTimerRef.current = interval as unknown as number;
    return () => clearInterval(interval);
  }, [phase]);

  // ── Exit when analysis ready ──
  const triggerExit = useCallback(() => {
    setPhase("exit");
    let start: number;
    const sweepDuration = 500;
    const animateSweep = (now: number) => {
      if (!start) start = now;
      const progress = Math.min(1, (now - start) / sweepDuration);
      setExitSweep(progress);
      if (progress < 1) {
        requestAnimationFrame(animateSweep);
      } else {
        setExitFade(true);
        setTimeout(onTransitionComplete, 300);
      }
    };
    requestAnimationFrame(animateSweep);
  }, [onTransitionComplete]);

  useEffect(() => {
    if (!analysisReady || phase === "exit") return;
    const elapsed = Date.now() - cardShownAtRef.current;
    const wait = Math.max(0, 2500 - elapsed);
    const timeout = setTimeout(triggerExit, wait);
    return () => clearTimeout(timeout);
  }, [analysisReady, phase, triggerExit]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-start overflow-hidden bg-background"
      style={{
        opacity: exitFade ? 0 : 1,
        transition: "opacity 400ms ease",
      }}
    >
      {/* ── LAYER 1: Logo ── */}
      <div
        className="flex flex-col items-center transition-all duration-700 ease-out"
        style={{
          marginTop: logoSettled ? "48px" : "28vh",
          transform: logoSettled ? "scale(0.6)" : "scale(1)",
        }}
      >
        <LogoIcon size={logoSettled ? 40 : 56} drawProgress={logoDrawProgress} />

        {/* Wordmark */}
        <div className="mt-3 flex items-baseline">
          <span
            className="text-3xl sm:text-4xl font-serif font-semibold tracking-wide transition-all duration-500 text-foreground"
            style={{
              opacity: logoTextPhase >= 1 ? 1 : 0,
              transform: logoTextPhase >= 1 ? "translateX(0)" : "translateX(-12px)",
            }}
          >
            Position
          </span>
          <span
            className="text-3xl sm:text-4xl font-mono font-bold tracking-wide transition-all duration-200"
            style={{
              color: "hsl(var(--primary))",
              opacity: logoTextPhase >= 2 ? 1 : 0,
              transform: logoTextPhase >= 2 ? "scale(1)" : "scale(1.3)",
            }}
          >
            IQ
          </span>
        </div>

        {/* Status line with cursor */}
        {logoSettled && (
          <p
            className="mt-4 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.25em] animate-fade-in text-muted-foreground"
          >
            ADVERSARIAL ANALYSIS IN PROGRESS
            <span
              className="inline-block w-[1px] h-[11px] ml-1 align-middle"
              style={{
                backgroundColor: "hsl(var(--primary))",
                opacity: cursorVisible ? 1 : 0,
              }}
            />
          </p>
        )}
      </div>

      {/* ── LAYER 2: Analysis Pulse ── */}
      {phase === "running" && (
        <div className="flex flex-col items-center mt-8 sm:mt-10 animate-fade-in">
          <div className="h-px w-16 mx-auto mb-4 bg-border/30" />
          <ScanningWave stageIndex={stageIndex} />
          <div className="h-px w-16 mx-auto mt-4 bg-border/30" />
          <p
            className="mt-4 text-[10px] font-mono tracking-wider transition-opacity duration-500 text-muted-foreground"
          >
            {STAGES[stageIndex]}
          </p>
        </div>
      )}

      {/* ── LAYER 3: Data Cards ── */}
      {phase === "running" && (
        <div className="absolute bottom-0 left-0 right-0 flex items-end justify-center px-6 pb-16 sm:pb-20">
          <div
            className="max-w-lg w-full text-center transition-opacity duration-500 ease-in-out"
            style={{ opacity: cardOpacity }}
          >
            <div className="h-px w-24 mx-auto mb-6 bg-primary" />
            <p
              className="text-5xl sm:text-6xl md:text-7xl font-serif font-semibold leading-none mb-3 text-primary"
            >
              {STATS[cardIndex].number}
            </p>
            <p
              className="text-[11px] sm:text-xs font-mono uppercase tracking-wider leading-relaxed mb-3 text-muted-foreground"
            >
              {STATS[cardIndex].label}
            </p>
            <p
              className="text-[9px] font-mono tracking-wider text-muted-foreground/50"
            >
              {STATS[cardIndex].source}
            </p>
          </div>
        </div>
      )}

      {/* ── EXIT: Primary Sweep ── */}
      {phase === "exit" && (
        <div
          className="absolute inset-0 pointer-events-none bg-primary"
          style={{
            transform: `scaleX(${exitSweep})`,
            transformOrigin: "left",
          }}
        />
      )}
    </div>
  );
};

export default CinematicLoading;
