import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Check, X, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useUpgradeModal } from "@/contexts/UpgradeModalContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { initializePaddle, getPaddlePriceId } from "@/lib/paddle";
import { useToast } from "@/hooks/use-toast";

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
  { label: "Brief export", on: true },
  { label: "Email brief delivery", on: true },
  { label: "Position Strengthening Mode", on: true, comingSoon: true },
];

type Cycle = "annual" | "monthly";

export function UpgradeModal() {
  const { open, reason, hide } = useUpgradeModal();
  const { user } = useAuth();
  const { refresh } = useSubscription();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [cycle, setCycle] = useState<Cycle>("annual");

  const handleUpgrade = async (selected: Cycle = cycle) => {
    if (!user) {
      toast({ title: "Please sign in to upgrade", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const here = window.location.pathname + window.location.search;
      if (!here.startsWith("/checkout") && !here.startsWith("/auth")) {
        sessionStorage.setItem("piq_post_checkout_return", here);
      }

      await initializePaddle();
      const priceKey = selected === "annual" ? "pro_annual" : "pro_monthly";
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
      hide();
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
    <Dialog open={open} onOpenChange={(o) => !o && hide()}>
      <DialogContent className="max-w-3xl bg-background border-border p-0 gap-0 max-h-[90vh] overflow-y-auto">
        <div className="px-8 pt-10 pb-6 text-center border-b border-border">
          {reason && (
            <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-[0.2em] mb-4">
              {reason}
            </p>
          )}
          <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-foreground leading-tight mb-3">
            The average HMRC enquiry costs £47,000 to resolve.
          </h2>
          <p className="text-sm font-sans text-muted-foreground">
            PositionIQ Pro · choose monthly or annual billing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-6 sm:p-8">
          {/* Free */}
          <div className="border border-border bg-card p-6 flex flex-col">
            <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-muted-foreground mb-2">
              Current plan
            </p>
            <h3 className="text-2xl font-serif font-semibold text-foreground mb-1">Free</h3>
            <p className="text-3xl font-serif font-semibold text-foreground mb-1">$0</p>
            <p className="text-xs font-mono text-muted-foreground mb-6">forever</p>
            <ul className="space-y-2 flex-1">
              {FREE_FEATURES.map((f) => (
                <li key={f.label} className="flex items-start gap-2 text-sm font-sans">
                  {f.on ? (
                    <Check className="h-4 w-4 text-foreground/60 shrink-0 mt-0.5" />
                  ) : (
                    <X className="h-4 w-4 text-muted-foreground/40 shrink-0 mt-0.5" />
                  )}
                  <span className={f.on ? "text-foreground/80" : "text-muted-foreground/50 line-through"}>
                    {f.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Pro */}
          <div className="border-2 border-primary bg-card p-6 flex flex-col relative shadow-[0_0_0_1px_hsl(var(--primary)/0.1)]">
            <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-primary mb-2">
              Recommended
            </p>
            <h3 className="text-2xl font-serif font-semibold text-foreground mb-3">Pro</h3>

            {/* Billing cycle selector */}
            <div className="grid grid-cols-2 gap-2 mb-4">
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
                <p className="text-lg font-serif font-semibold text-foreground leading-none">
                  $249<span className="text-xs font-mono text-muted-foreground">/yr</span>
                </p>
                <p className="text-[10px] font-mono text-primary mt-1">Save 29%</p>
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
                <p className="text-lg font-serif font-semibold text-foreground leading-none">
                  $29<span className="text-xs font-mono text-muted-foreground">/mo</span>
                </p>
                <p className="text-[10px] font-mono text-muted-foreground mt-1">Cancel anytime</p>
              </button>
            </div>

            <ul className="space-y-2 flex-1 mb-6">
              {PRO_FEATURES.map((f) => (
                <li key={f.label} className="flex items-start gap-2 text-sm font-sans">
                  <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span className="text-foreground">
                    {f.label}
                    {f.comingSoon && (
                      <span className="ml-2 text-[10px] font-mono uppercase tracking-wider text-muted-foreground border border-border px-1.5 py-0.5 align-middle">
                        Soon
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => handleUpgrade()}
              disabled={loading}
              className="w-full h-12 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 font-sans text-xs uppercase tracking-[0.2em] font-medium transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>Upgrade to Pro {cycle === "annual" ? "Annual" : "Monthly"} →</>
              )}
            </button>
            <p className="mt-3 text-[10px] font-mono text-muted-foreground text-center">
              Secure checkout · Tax & invoicing handled
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
