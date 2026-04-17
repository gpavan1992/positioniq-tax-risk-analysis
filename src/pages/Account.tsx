import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { useUpgradeModal } from "@/contexts/UpgradeModalContext";
import { useToast } from "@/hooks/use-toast";
import { AppHeader, AppFooter } from "@/components/AppShell";

const formatDate = (iso: string | null) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const Account = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  const {
    isPro,
    loading: subLoading,
    subscription,
    monthlyCount,
    monthlyLimit,
  } = useSubscription();
  const { show: showUpgrade } = useUpgradeModal();
  const { toast } = useToast();
  const [portalLoading, setPortalLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth", { replace: true });
  }, [authLoading, user, navigate]);

  const openPortal = async () => {
    setPortalLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("get-customer-portal");
      if (error || !data?.url) {
        throw new Error(data?.error || error?.message || "Could not open billing portal");
      }
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch (e: any) {
      toast({
        title: "Couldn't open billing portal",
        description: e?.message || "Please try again shortly.",
        variant: "destructive",
      });
    } finally {
      setPortalLoading(false);
    }
  };

  if (authLoading || subLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <AppHeader />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-[0.2em]">
            Loading…
          </p>
        </main>
        <AppFooter />
      </div>
    );
  }

  const status = subscription?.status ?? null;
  const renewLabel = subscription?.cancel_at_period_end
    ? "Access ends"
    : "Next renewal";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />
      <main className="max-w-3xl mx-auto w-full px-6 py-8 flex-1">
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-primary transition-colors mb-8"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>

        <div className="mb-8">
          <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-muted-foreground mb-2">
            Account
          </p>
          <h1 className="text-3xl font-serif font-semibold text-foreground">
            Billing &amp; Plan
          </h1>
        </div>

        {/* Profile row */}
        <section className="border border-border bg-card p-5 mb-4">
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-2">
            Signed in as
          </p>
          <p className="text-sm font-sans text-foreground">
            {profile?.first_name ? `${profile.first_name} · ` : ""}
            <span className="text-muted-foreground font-mono text-xs">
              {user?.email}
            </span>
          </p>
        </section>

        {/* Plan card */}
        <section className="border border-border bg-card p-6 mb-4">
          <div className="flex items-start justify-between mb-5 flex-wrap gap-3">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-2">
                Current plan
              </p>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-serif font-semibold text-foreground">
                  {isPro ? "Pro" : "Free"}
                </h2>
                {isPro && (
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary border border-primary/40 px-1.5 py-0.5">
                    Active
                  </span>
                )}
              </div>
            </div>
            {!isPro && (
              <button
                onClick={() => showUpgrade("Account page")}
                className="px-4 h-10 bg-primary text-primary-foreground hover:bg-primary/90 font-sans text-xs uppercase tracking-[0.2em] font-medium transition-colors inline-flex items-center gap-2"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Upgrade to Pro
              </button>
            )}
          </div>

          {isPro && subscription ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5 border-t border-border">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-1.5">
                  Status
                </p>
                <p className="text-sm font-mono text-foreground capitalize">
                  {status}
                  {subscription.cancel_at_period_end && (
                    <span className="ml-2 text-[10px] uppercase tracking-wider text-crimson border border-crimson/40 px-1.5 py-0.5">
                      Cancels at period end
                    </span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-1.5">
                  {renewLabel}
                </p>
                <p className="text-sm font-mono text-foreground">
                  {formatDate(subscription.current_period_end)}
                </p>
              </div>
            </div>
          ) : isPro ? (
            <div className="pt-5 border-t border-border">
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-1.5">
                Status
              </p>
              <p className="text-sm font-mono text-foreground">Complimentary · unlimited</p>
            </div>
          ) : (
            <div className="pt-5 border-t border-border">
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-1.5">
                Usage this month
              </p>
              <p className="text-sm font-mono text-foreground">
                {monthlyCount} / {monthlyLimit} analyses
              </p>
            </div>
          )}
        </section>

        {/* Manage billing — only when there's a real Paddle subscription */}
        {isPro && subscription && (
          <section className="border border-border bg-card p-6">
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-2">
              Manage billing
            </p>
            <p className="text-sm font-sans text-foreground/80 mb-5 leading-relaxed">
              Update your payment method, download invoices, or cancel your
              subscription through the secure billing portal.
            </p>
            <button
              onClick={openPortal}
              disabled={portalLoading}
              className="px-5 h-10 border border-primary text-primary hover:bg-primary hover:text-primary-foreground font-sans text-xs uppercase tracking-[0.2em] font-medium transition-colors inline-flex items-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
            >
              {portalLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Opening…
                </>
              ) : (
                <>
                  <ExternalLink className="h-3.5 w-3.5" />
                  Manage Billing
                </>
              )}
            </button>
            <p className="text-[10px] font-mono text-muted-foreground mt-3">
              Opens in a new tab · powered by Paddle
            </p>
          </section>
        )}

        {/* Complimentary Pro (super-admin) — no Paddle subscription to manage */}
        {isPro && !subscription && (
          <section className="border border-border bg-card p-6">
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-2">
              Complimentary access
            </p>
            <p className="text-sm font-sans text-foreground/80 leading-relaxed">
              Your account has permanent Pro access — no billing required.
            </p>
          </section>
        )}
      </main>
      <AppFooter />
    </div>
  );
};

export default Account;
