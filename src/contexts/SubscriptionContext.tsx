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
  isPro: boolean;
  loading: boolean;
  subscription: SubscriptionRow | null;
  monthlyCount: number;
  monthlyLimit: number;
  refresh: () => Promise<void>;
  setMonthlyCount: (n: number) => void;
}

const Ctx = createContext<SubscriptionCtx | undefined>(undefined);

const FREE_LIMIT = 3;
const SUPER_USER_EMAIL = "gpavancitizen@gmail.com";

function currentMonth(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export const SubscriptionProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<SubscriptionRow | null>(null);
  const [monthlyCount, setMonthlyCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const env = getPaddleEnv();

  const refresh = useCallback(async () => {
    if (!user) {
      setSubscription(null);
      setMonthlyCount(0);
      setLoading(false);
      return;
    }
    setLoading(true);

    const { data: sub } = await supabase
      .from("subscriptions")
      .select("status, current_period_end, cancel_at_period_end, paddle_subscription_id")
      .eq("user_id", user.id)
      .eq("environment", env)
      .maybeSingle();

    setSubscription(sub ?? null);

    const { data: usage } = await supabase
      .from("monthly_usage")
      .select("count")
      .eq("user_id", user.id)
      .eq("month", currentMonth())
      .maybeSingle();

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

  const isSuperUser = (user?.email ?? "").toLowerCase() === SUPER_USER_EMAIL;

  const isPro =
    isSuperUser ||
    (!!subscription &&
      ["active", "trialing"].includes(subscription.status) &&
      (!subscription.current_period_end ||
        new Date(subscription.current_period_end) > new Date()));

  return (
    <Ctx.Provider
      value={{
        isPro,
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
