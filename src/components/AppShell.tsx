import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { NavLink } from "@/components/NavLink";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { useUpgradeModal } from "@/contexts/UpgradeModalContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";

const DISCLAIMER =
  "This tool is an independent research and analysis aid. It does not constitute legal or tax advice. No attorney-client or advisor-client relationship is formed. Always consult qualified tax counsel.";

export const AppHeader = ({ maxW = "max-w-6xl" }: { maxW?: string }) => {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { isPro, isPaidPro, trialActive, trialDaysLeft, trialExpired } = useSubscription();
  const { show: showUpgrade } = useUpgradeModal();
  const { isAdmin } = useIsAdmin();
  const [count, setCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("saved_analyses")
      .select("id", { count: "exact", head: true })
      .then(({ count: c }) => {
        if (c != null) setCount(c);
      });
  }, [user]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const displayName = profile?.first_name || "Account";

  return (
    <header className="border-b border-border bg-card no-print">
      <div className={`${maxW} mx-auto px-6 py-4 flex items-center justify-between`}>
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-3 hover:opacity-70 transition-opacity"
        >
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
        </button>

        {user ? (
          <div className="flex items-center gap-4">
            {trialActive && !isPaidPro && (
              <button
                onClick={() => showUpgrade("Upgrade your trial")}
                className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground hover:text-primary transition-colors"
                title="Click to upgrade to Pro"
              >
                Pro Trial — {trialDaysLeft} {trialDaysLeft === 1 ? "Day" : "Days"} Left
              </button>
            )}
            {trialExpired && !isPaidPro && (
              <button
                onClick={() => showUpgrade("Your trial has ended")}
                className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground hover:text-primary transition-colors"
                title="Click to upgrade to Pro"
              >
                Trial Ended — Upgrade
              </button>
            )}
            {isPaidPro && (
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary border border-primary/40 px-1.5 py-0.5">
                Pro
              </span>
            )}
            <div className="relative" ref={dropRef}>
            <button
              onClick={() => setDropdownOpen((o) => !o)}
              className="font-mono text-[11px] uppercase tracking-[0.15em] text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5"
            >
              {displayName}
              <svg width="10" height="6" viewBox="0 0 10 6" fill="none" className={`transition-transform ${dropdownOpen ? "rotate-180" : ""}`}>
                <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-44 border border-border bg-card shadow-lg z-50">
                <button
                  onClick={() => { setDropdownOpen(false); navigate("/history"); }}
                  className="w-full text-left px-4 py-2.5 text-xs font-mono text-foreground hover:bg-secondary/50 transition-colors flex items-center justify-between"
                >
                  My Analyses
                  {count > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-mono font-semibold bg-primary text-primary-foreground rounded-full">
                      {count}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => { setDropdownOpen(false); navigate("/account"); }}
                  className="w-full text-left px-4 py-2.5 text-xs font-mono text-foreground hover:bg-secondary/50 transition-colors"
                >
                  Billing &amp; Plan
                </button>
                {isAdmin && (
                  <>
                    <button
                      onClick={() => { setDropdownOpen(false); navigate("/admin/intelligence"); }}
                      className="w-full text-left px-4 py-2.5 text-xs font-mono text-foreground hover:bg-secondary/50 transition-colors"
                    >
                      Admin · Intelligence
                    </button>
                    <button
                      onClick={() => { setDropdownOpen(false); navigate("/admin/users"); }}
                      className="w-full text-left px-4 py-2.5 text-xs font-mono text-foreground hover:bg-secondary/50 transition-colors"
                    >
                      Admin · Users
                    </button>
                  </>
                )}
                <div className="border-t border-border" />
                <button
                  onClick={async () => { setDropdownOpen(false); await signOut(); navigate("/"); }}
                  className="w-full text-left px-4 py-2.5 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
                >
                  Sign Out
                </button>
              </div>
            )}
            </div>
          </div>
        ) : (
          <button
            onClick={() => navigate("/auth")}
            className="font-mono text-[11px] uppercase tracking-[0.15em] text-muted-foreground hover:text-primary transition-colors"
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
};

export const AppFooter = () => (
  <footer className="border-t border-border bg-card py-5 px-6 no-print">
    <div className="max-w-6xl mx-auto space-y-3">
      <p className="text-[11px] text-muted-foreground leading-relaxed text-center font-mono">
        {DISCLAIMER}
      </p>
      <div className="flex items-center justify-center gap-5 text-[10px] font-mono uppercase tracking-[0.15em] text-muted-foreground">
        <a href="/pricing" className="hover:text-primary transition-colors">Pricing</a>
        <span className="text-border">·</span>
        <a href="/terms" className="hover:text-primary transition-colors">Terms</a>
        <span className="text-border">·</span>
        <a href="/refund-policy" className="hover:text-primary transition-colors">Refund Policy</a>
        <span className="text-border">·</span>
        <a href="/privacy" className="hover:text-primary transition-colors">Privacy</a>
      </div>
    </div>
  </footer>
);
