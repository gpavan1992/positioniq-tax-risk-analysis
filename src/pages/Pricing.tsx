import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Check, X, Loader2, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { initializePaddle, getPaddlePriceId } from "@/lib/paddle";
import { useToast } from "@/hooks/use-toast";
import { useBillingPortal } from "@/hooks/useBillingPortal";
import { useSeo } from "@/hooks/useSeo";
import { AppHeader, AppFooter } from "@/components/AppShell";

const FREE_FEATURES = [
  { label: "3 analyses per month", on: true },
  { label: "Text input only", on: true },
  { label: "Last 3 analyses in history", on: true },
  { label: "Document upload (PDF / DOCX / TXT)", on: false },
  { label: "Brief export", on: false },
  { label: "Email brief delivery", on: false },
  { label: "Position Strengthening Mode", on: false },
];

const PRO_FEATURES = [
  { label: "Unlimited analyses", on: true },
  { label: "Document upload (PDF / DOCX / TXT)", on: true },
  { label: "Full unlimited history", on: true },
  { label: "Brief export (PDF / Print)", on: true },
  { label: "Email brief delivery", on: true },
  { label: "Position Strengthening Mode", on: true },
];

const FAQ = [
  {
    q: "How does billing work?",
    a: "$29/month or $249/year, billed via Paddle (our Merchant of Record). All applicable taxes are calculated and remitted automatically.",
  },
  {
    q: "Can I cancel anytime?",
    a: "Yes. Cancel from your Billing & Plan page in one click. You keep Pro access until the end of your current billing period.",
  },
  {
    q: "Do you offer refunds?",
    a: "Yes — full refund within 30 days of purchase, no questions asked. See our Refund Policy.",
  },
  {
    q: "Is my data confidential?",
    a: "Yes. Analyses are stored privately under your account and never used to train models. This tool is research aid only and does not constitute legal or tax advice.",
  },
];

type Cycle = "annual" | "monthly";

const Pricing = () => {
  useSeo({
    title: "Pricing — PositionIQ",
    description: "Single plan, unlimited analyses, cancel anytime. Built for the stakes you defend.",
    image: "/og-pricing.jpg",
  });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fromAuth = searchParams.get("from") === "auth";
  const { user } = useAuth();
  const { isPro, refresh } = useSubscription();
  const { toast } = useToast();
  const { openPortal, loading: portalLoading } = useBillingPortal();
  const [loading, setLoading] = useState(false);
  const [cycle, setCycle] = useState<Cycle>("annual");

  const handleUpgrade = async () => {
    if (!user) {
      sessionStorage.setItem("piq_post_checkout_return", "/pricing");
      navigate("/auth?tab=signup");
      return;
    }
    setLoading(true);
    try {
      const here = window.location.pathname + window.location.search;
      sessionStorage.setItem("piq_post_checkout_return", here);

      await initializePaddle();
      const priceKey = cycle === "annual" ? "pro_annual" : "pro_monthly";
      const paddlePriceId = await getPaddlePriceId(priceKey);

      window.Paddle.Checkout.open({
        items: [{ priceId: paddlePriceId, quantity: 1 }],
        customer: user.email ? { email: user.email } : undefined,
        customData: { userId: user.id },
        settings: {
          displayMode: "overlay",
          successUrl: `${window.location.origin}/checkout/success`,
          allowLogout: false,
          variant: "one-page",
        },
        eventCallback: (ev: any) => {
          if (ev?.name === "checkout.completed") {
            setTimeout(() => refresh(), 1500);
          }
        },
      });
    } catch (e: any) {
      console.error(e);
      toast({
        title: "Couldn't open checkout",
        description: e?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-card">
          <div className="max-w-4xl mx-auto px-6 py-16 text-center">
            <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-primary mb-4">
              Pricing
            </p>
            <h1 className="text-4xl sm:text-5xl font-serif font-semibold text-foreground leading-tight mb-4">
              The average HMRC enquiry costs £47,000 to resolve.
            </h1>
            <p className="text-base font-sans text-muted-foreground max-w-xl mx-auto">
              PositionIQ Pro from{" "}
              <span className="text-foreground font-medium">$29/month</span>.
              Cancel anytime.
            </p>
          </div>
        </section>

        {/* Plans */}
        <section className="max-w-5xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Free */}
            <div className="border border-border bg-card p-7 flex flex-col">
              <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-muted-foreground mb-2">
                Starter
              </p>
              <h3 className="text-2xl font-serif font-semibold text-foreground mb-1">
                Free
              </h3>
              <p className="text-4xl font-serif font-semibold text-foreground mb-1">
                $0
              </p>
              <p className="text-xs font-mono text-muted-foreground mb-7">
                forever
              </p>
              <ul className="space-y-2.5 flex-1 mb-6">
                {FREE_FEATURES.map((f) => (
                  <li
                    key={f.label}
                    className="flex items-start gap-2 text-sm font-sans"
                  >
                    {f.on ? (
                      <Check className="h-4 w-4 text-foreground/60 shrink-0 mt-0.5" />
                    ) : (
                      <X className="h-4 w-4 text-muted-foreground/40 shrink-0 mt-0.5" />
                    )}
                    <span
                      className={
                        f.on
                          ? "text-foreground/80"
                          : "text-muted-foreground/50 line-through"
                      }
                    >
                      {f.label}
                    </span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate(user ? "/" : "/auth?tab=signup")}
                className="w-full h-11 border border-border text-foreground hover:bg-secondary/50 font-sans text-xs uppercase tracking-[0.2em] font-medium transition-colors"
              >
                {user
                  ? "Continue with Free"
                  : fromAuth
                  ? "Get PositionIQ for Free"
                  : "Get Started"}
              </button>
            </div>

            {/* Pro */}
            <div className="border-2 border-primary bg-card p-7 flex flex-col relative shadow-[0_0_0_1px_hsl(var(--primary)/0.1)]">
              <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-primary mb-2">
                Recommended
              </p>
              <h3 className="text-2xl font-serif font-semibold text-foreground mb-4">
                Pro
              </h3>

              {/* Billing cycle selector */}
              <div className="grid grid-cols-2 gap-2 mb-5">
                <button
                  type="button"
                  onClick={() => setCycle("annual")}
                  className={`relative text-left p-3 border transition-colors ${
                    cycle === "annual"
                      ? "border-primary bg-primary/5"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <span className="absolute -top-2 left-2 text-[9px] font-mono uppercase tracking-[0.15em] text-primary border border-primary/40 bg-card px-1.5 py-0.5">
                    Most popular
                  </span>
                  <p className="text-[10px] font-mono uppercase tracking-[0.15em] text-muted-foreground mb-1">
                    Annual
                  </p>
                  <p className="text-xl font-serif font-semibold text-foreground leading-none">
                    $249
                    <span className="text-xs font-mono text-muted-foreground">/yr</span>
                  </p>
                  <p className="text-[10px] font-mono text-primary mt-1">
                    Save 29%
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setCycle("monthly")}
                  className={`text-left p-3 border transition-colors ${
                    cycle === "monthly"
                      ? "border-primary bg-primary/5"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <p className="text-[10px] font-mono uppercase tracking-[0.15em] text-muted-foreground mb-1">
                    Monthly
                  </p>
                  <p className="text-xl font-serif font-semibold text-foreground leading-none">
                    $29
                    <span className="text-xs font-mono text-muted-foreground">/mo</span>
                  </p>
                  <p className="text-[10px] font-mono text-muted-foreground mt-1">
                    Cancel anytime
                  </p>
                </button>
              </div>

              <ul className="space-y-2.5 flex-1 mb-6">
                {PRO_FEATURES.map((f) => (
                  <li
                    key={f.label}
                    className="flex items-start gap-2 text-sm font-sans"
                  >
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <span className="text-foreground">{f.label}</span>
                  </li>
                ))}
              </ul>
              {isPro ? (
                <button
                  onClick={openPortal}
                  disabled={portalLoading}
                  className="w-full h-12 border border-primary text-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-60 disabled:pointer-events-none font-sans text-xs uppercase tracking-[0.2em] font-medium transition-colors flex items-center justify-center gap-2"
                >
                  {portalLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Opening…
                    </>
                  ) : (
                    "You're on Pro · Manage Billing"
                  )}
                </button>
              ) : (
                <button
                  onClick={handleUpgrade}
                  disabled={loading}
                  className="w-full h-12 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 font-sans text-xs uppercase tracking-[0.2em] font-medium transition-colors flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      {fromAuth && !user
                        ? "Get Started →"
                        : `Upgrade to Pro ${cycle === "annual" ? "Annual" : "Monthly"} →`}
                    </>
                  )}
                </button>
              )}
              <p className="mt-3 text-[10px] font-mono text-muted-foreground text-center">
                Secure checkout · Tax &amp; invoicing handled by Paddle
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="max-w-3xl mx-auto px-6 pb-20">
          <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-muted-foreground mb-3 text-center">
            Frequently asked
          </p>
          <h2 className="text-2xl font-serif font-semibold text-foreground text-center mb-8">
            Questions about billing
          </h2>
          <div className="space-y-3">
            {FAQ.map((item) => (
              <details
                key={item.q}
                className="group border border-border bg-card"
              >
                <summary className="cursor-pointer list-none px-5 py-4 flex items-center justify-between text-sm font-sans font-medium text-foreground hover:text-primary transition-colors">
                  {item.q}
                  <span className="text-primary text-lg leading-none transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="px-5 pb-4 text-sm font-sans text-muted-foreground leading-relaxed">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <AppFooter />
    </div>
  );
};

export default Pricing;
