import { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";

type Tab = "signin" | "signup";

const STATS = [
  { number: "60 sec", label: "FROM POSITION DESCRIPTION TO FULL ADVERSARIAL BRIEF", source: "PositionIQ average analysis time" },
  { number: "Both sides", label: "ARGUMENTS FOR THE TAXPAYER AND ARGUMENTS THE AUTHORITY WILL RAISE — IN EVERY ANALYSIS", source: "Core PositionIQ capability" },
  { number: "12+", label: "JURISDICTIONS COVERED ACROSS US, UK, AND EU TAX REGIMES", source: "PositionIQ jurisdiction coverage" },
  { number: "0", label: "ENTERPRISE SALES CALLS NEEDED TO GET STARTED", source: "Self-serve, no contract required" },
];

const TESTIMONIALS = [
  {
    quote: "I uploaded the HMRC enquiry letter directly. By the time I had a coffee, I had the full breakdown — what they're likely to argue, what our strongest counters are, and exactly what documentation I need to gather. It changed how I prepared for that call.",
    attribution: "Tax Advisor · Early Access User",
  },
  {
    quote: "The outcome probability section is what I show clients. It turns a complex legal assessment into something they can actually understand and act on. Nothing else I've used does that in a single pass.",
    attribution: "In-house Tax Counsel · Early Access User",
  },
];

const Auth = () => {
  const { signIn, signUp, resetPassword, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>(searchParams.get("tab") === "signup" ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [firstName, setFirstName] = useState("");
  const [contribute, setContribute] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  if (user) {
    navigate("/", { replace: true });
    return null;
  }

  const handleSignIn = async () => {
    setBusy(true);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) {
      toast({ title: "Sign in failed", description: error, variant: "destructive" });
    } else {
      navigate("/");
    }
  };

  const handleSignUp = async () => {
    if (password !== confirm) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }
    if (password.length < 8) {
      toast({ title: "Password must be at least 8 characters", variant: "destructive" });
      return;
    }
    setBusy(true);
    const { error } = await signUp(email, password, firstName, contribute);
    setBusy(false);
    if (error) {
      toast({ title: "Sign up failed", description: error, variant: "destructive" });
    } else {
      toast({
        title: "Check your email",
        description: "We sent you a verification link. Please confirm your email to sign in.",
      });
      setTab("signin");
    }
  };

  const handleForgot = async () => {
    if (!email) {
      toast({ title: "Enter your email first", variant: "destructive" });
      return;
    }
    setBusy(true);
    const { error } = await resetPassword(email);
    setBusy(false);
    if (error) {
      toast({ title: "Reset failed", description: error, variant: "destructive" });
    } else {
      toast({ title: "Check your email", description: "We sent you a password reset link." });
      setShowForgot(false);
    }
  };

  const inputClass =
    "bg-background border-border text-foreground font-mono text-xs placeholder:text-muted-foreground focus-visible:ring-primary focus-visible:ring-1 focus-visible:ring-offset-0 h-10";

  const btnClass =
    "w-full font-mono text-xs uppercase tracking-[0.15em] border border-primary text-primary bg-transparent hover:bg-primary hover:text-primary-foreground transition-colors h-10 disabled:opacity-50 rounded-md";

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 flex flex-row">
      {/* LEFT COLUMN — Form */}
      <div className="w-full md:w-1/2 flex flex-col items-center justify-center px-6 py-12 bg-card">
        <div className="w-full max-w-sm space-y-6">
          {/* Logo — exact match to AppHeader */}
          <Link to="/" className="flex items-center gap-3 mb-8 hover:opacity-70 transition-opacity">
            <svg width="28" height="28" viewBox="0 0 100 100" fill="none" className="shrink-0">
              <polygon points="15,10 50,50 15,90" fill="currentColor" className="text-foreground" />
              <polygon points="85,10 50,50 85,90" fill="currentColor" className="text-primary" />
            </svg>
            <div className="flex flex-col items-start">
              <span className="text-lg font-serif font-semibold tracking-wide text-foreground leading-tight">
                Position<span className="text-primary">IQ</span>
              </span>
              <span className="text-[10px] tracking-[0.25em] uppercase text-muted-foreground font-mono font-light">
                Tax Risk Analysis
              </span>
            </div>
          </Link>

          {/* Tabs */}
          <div className="flex border-b border-border">
            {(["signin", "signup"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => { setTab(t); setShowForgot(false); }}
                className={`flex-1 py-3 text-xs font-mono uppercase tracking-[0.15em] transition-colors ${
                  tab === t
                    ? "text-primary border-b border-primary -mb-px"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t === "signin" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>

          {showForgot ? (
            <div className="space-y-4">
              <p className="text-xs font-mono text-muted-foreground">
                Enter your email and we'll send you a reset link.
              </p>
              <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
              <button onClick={handleForgot} disabled={busy} className={btnClass}>
                {busy ? "Sending…" : "Send Reset Link"}
              </button>
              <button onClick={() => setShowForgot(false)} className="text-xs font-mono text-muted-foreground hover:text-primary transition-colors">
                ← Back to sign in
              </button>
            </div>
          ) : tab === "signin" ? (
            <div className="space-y-4">
              <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
              <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} onKeyDown={(e) => e.key === "Enter" && handleSignIn()} />
              <button onClick={handleSignIn} disabled={busy} className={btnClass}>
                {busy ? "Signing in…" : "Sign In"}
              </button>
              <button onClick={() => setShowForgot(true)} className="text-xs font-mono text-muted-foreground hover:text-primary transition-colors">
                Forgot password?
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <Input type="text" placeholder="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} />
              <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
              <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
              <Input type="password" placeholder="Confirm password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} onKeyDown={(e) => e.key === "Enter" && handleSignUp()} />

              <label className="flex items-start gap-2.5 cursor-pointer group pt-1">
                <input
                  type="checkbox"
                  checked={contribute}
                  onChange={(e) => setContribute(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-primary cursor-pointer shrink-0"
                />
                <span className="text-[11px] font-mono leading-relaxed text-muted-foreground group-hover:text-foreground transition-colors">
                  Contribute anonymised metadata to PositionIQ's comparable outcomes dataset. No position content is stored — only jurisdiction, tax type, and risk score. Helps build benchmarks for all users.
                </span>
              </label>

              <button onClick={handleSignUp} disabled={busy} className={btnClass}>
                {busy ? "Creating…" : "Create Account"}
              </button>
              <p className="text-[11px] font-sans text-muted-foreground text-center leading-relaxed">
                Includes 7-day free trial of Pro. No credit card required.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN — Value Panel (same light surface, just bordered) */}
      <div className="hidden md:flex md:w-1/2 flex-col justify-between px-10 py-12 overflow-y-auto border-l border-border bg-background">
        {/* Headline */}
        <motion.div
          className="space-y-4"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <h2 className="font-serif text-[28px] leading-snug text-foreground">
            Know every argument before
            <br />
            the authority makes it.
          </h2>
          <p className="font-mono text-[11px] leading-relaxed text-primary/80">
            Upload a document or describe a position.
            <br />
            Get the full adversarial brief in 60 seconds.
          </p>
          <div className="w-full h-px bg-primary/40" />
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-6 my-8">
          {STATS.map((stat, i) => (
            <motion.div
              key={stat.number}
              className="space-y-2"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: "easeOut", delay: 0.3 + i * 0.08 }}
            >
              <span className="font-serif text-[32px] leading-none text-primary">{stat.number}</span>
              <p className="font-mono text-[9px] uppercase tracking-[0.08em] leading-snug text-muted-foreground">
                {stat.label}
              </p>
              <p className="font-mono text-[8px] text-muted-foreground/60">{stat.source}</p>
            </motion.div>
          ))}
        </div>

        {/* Testimonials */}
        <div className="space-y-4">
          <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-muted-foreground">
            Early Access Feedback
          </p>
          {TESTIMONIALS.map((t, i) => (
            <motion.div
              key={i}
              className="p-5 space-y-3 border border-border border-l-2 border-l-primary bg-card"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: "easeOut", delay: 0.6 + i * 0.08 }}
            >
              <p className="font-mono text-[11px] leading-relaxed italic text-foreground/80">
                "{t.quote}"
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                {t.attribution}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
      </div>
      <footer className="border-t border-border bg-card py-5 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-center gap-5 text-[10px] font-mono uppercase tracking-[0.15em] text-muted-foreground">
          <Link to="/pricing?from=auth" className="hover:text-primary transition-colors">Pricing</Link>
          <span className="text-border">·</span>
          <Link to="/terms" className="hover:text-primary transition-colors">Terms</Link>
          <span className="text-border">·</span>
          <Link to="/refund-policy" className="hover:text-primary transition-colors">Refund Policy</Link>
          <span className="text-border">·</span>
          <Link to="/privacy" className="hover:text-primary transition-colors">Privacy</Link>
        </div>
      </footer>
    </div>
  );
};

export default Auth;
