import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { getPaddleEnv } from "@/lib/paddle";

interface SubscriptionRow {
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  paddle_subscription_id: string;
}

interface SubscriptionCtx {
  isPro: boolean;             // true if paid Pro OR active trial
  isPaidPro: boolean;         // true only if real paid subscription
  trialActive: boolean;       // true if within 7-day trial
  trialDaysLeft: number;      // 0 if no trial / expired; otherwise 1-7
  trialExpired: boolean;      // true if trial ended and not paid
  loading: boolean;
  subscription: SubscriptionRow | null;
  monthlyCount: number;
  monthlyLimit: number;
  refresh: () => Promise<void>;
  setMonthlyCount: (n: number) => void;
}

const Ctx = createContext<SubscriptionCtx | undefined>(undefined);

const FREE_LIMIT = 3;
const TRIAL_DAYS = 7;

function currentMonth(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

function computeTrial(trialStartedAt: string | null) {
  if (!trialStartedAt) return { trialActive: false, trialDaysLeft: 0, trialExpired: false };
  const start = new Date(trialStartedAt).getTime();
  const end = start + TRIAL_DAYS * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const msLeft = end - now;
  if (msLeft <= 0) return { trialActive: false, trialDaysLeft: 0, trialExpired: true };
  // Round up so day-1 of last 24h still reads "1 day left"
  const trialDaysLeft = Math.max(1, Math.ceil(msLeft / (24 * 60 * 60 * 1000)));
  return { trialActive: true, trialDaysLeft, trialExpired: false };
}

export const SubscriptionProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<SubscriptionRow | null>(null);
  const [trialStartedAt, setTrialStartedAt] = useState<string | null>(null);
  const [monthlyCount, setMonthlyCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const env = getPaddleEnv();

  const refresh = useCallback(async () => {
    if (!user) {
      setSubscription(null);
      setTrialStartedAt(null);
      setMonthlyCount(0);
      setLoading(false);
      return;
    }
    setLoading(true);

    const [{ data: sub }, { data: profile }, { data: usage }] = await Promise.all([
      supabase
        .from("subscriptions")
        .select("status, current_period_end, cancel_at_period_end, paddle_subscription_id")
        .eq("user_id", user.id)
        .eq("environment", env)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("trial_started_at")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("monthly_usage")
        .select("count")
        .eq("user_id", user.id)
        .eq("month", currentMonth())
        .maybeSingle(),
    ]);

    setSubscription(sub ?? null);
    setTrialStartedAt(profile?.trial_started_at ?? null);
    setMonthlyCount(usage?.count ?? 0);
    setLoading(false);
  }, [user, env]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Realtime updates on the user's subscription row
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("subscription-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "subscriptions",
          filter: `user_id=eq.${user.id}`,
        },
        () => refresh()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, refresh]);

  const isPaidPro =
    !!subscription &&
    ["active", "trialing"].includes(subscription.status) &&
    (!subscription.current_period_end ||
      new Date(subscription.current_period_end) > new Date());

  const { trialActive, trialDaysLeft, trialExpired } = computeTrial(trialStartedAt);

  const isPro = isPaidPro || trialActive;

  return (
    <Ctx.Provider
      value={{
        isPro,
        isPaidPro,
        trialActive,
        trialDaysLeft,
        trialExpired: trialExpired && !isPaidPro,
        loading,
        subscription,
        monthlyCount,
        monthlyLimit: FREE_LIMIT,
        refresh,
        setMonthlyCount,
      }}
    >
      {children}
    </Ctx.Provider>
  );
};

export const useSubscription = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSubscription must be inside SubscriptionProvider");
  return ctx;
};
