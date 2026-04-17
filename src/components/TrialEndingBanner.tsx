import { useSubscription } from "@/contexts/SubscriptionContext";
import { useUpgradeModal } from "@/contexts/UpgradeModalContext";

const TrialEndingBanner = () => {
  const { trialActive, trialDaysLeft, isPaidPro } = useSubscription();
  const { show } = useUpgradeModal();

  // Show only on the last 24h of the trial, never for paid users
  if (isPaidPro) return null;
  if (!trialActive) return null;
  if (trialDaysLeft > 1) return null;

  return (
    <div className="w-full bg-card border-b border-border no-print">
      <div className="max-w-6xl mx-auto px-6 py-2.5 flex items-center justify-center gap-3 flex-wrap text-center">
        <p className="text-xs font-sans text-foreground">
          Your Pro trial ends tomorrow. Upgrade to keep document upload, export,
          and full history.
        </p>
        <button
          onClick={() => show("Trial ending soon")}
          className="text-xs font-mono uppercase tracking-[0.15em] text-primary hover:text-primary/80 transition-colors"
        >
          Upgrade now →
        </button>
      </div>
    </div>
  );
};

export default TrialEndingBanner;
