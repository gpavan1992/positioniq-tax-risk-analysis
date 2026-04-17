import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useSubscription } from "@/contexts/SubscriptionContext";

const CheckoutSuccess = () => {
  const navigate = useNavigate();
  const { refresh, isPro } = useSubscription();
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      await refresh();
      if (cancelled) return;
      setAttempts((a) => a + 1);
    };

    poll();
    const interval = setInterval(() => {
      if (!cancelled) poll();
    }, 1500);

    return () => {
      cancelled = true;
      clearInterval(interval);
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isPro) {
      const returnTo = sessionStorage.getItem("piq_post_checkout_return") || "/";
      sessionStorage.removeItem("piq_post_checkout_return");
      navigate(returnTo, { replace: true });
    } else if (attempts >= 12) {
      // ~18s — give up polling and send them home; webhook may still arrive.
      navigate("/", { replace: true });
    }
  }, [isPro, attempts, navigate]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <Loader2 className="h-8 w-8 text-primary animate-spin mx-auto mb-6" />
        <h1 className="text-3xl font-serif font-semibold text-foreground mb-2">
          Activating your subscription
        </h1>
        <p className="text-sm font-sans text-muted-foreground">
          One moment while we confirm your payment and unlock Pro features.
        </p>
      </div>
    </div>
  );
};

export default CheckoutSuccess;
