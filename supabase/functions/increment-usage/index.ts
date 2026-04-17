// Server-side gate for free-tier monthly analysis count.
// Returns { allowed, count, limit, isPro }. If allowed, increments the counter
// for the current calendar month (UTC). Pro subscribers are always allowed and
// are not counted.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Content-Type": "application/json",
};

const FREE_MONTHLY_LIMIT = 3;

function currentMonth(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: corsHeaders,
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsErr } = await supabase.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: corsHeaders,
      });
    }
    const userId = claimsData.claims.sub as string;

    // Service-role client for safe writes (bypasses RLS for monthly_usage).
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Determine environment from query param (falls back to sandbox in preview)
    const url = new URL(req.url);
    const env = url.searchParams.get("env") === "live" ? "live" : "sandbox";

    // Check Pro status
    const { data: sub } = await admin
      .from("subscriptions")
      .select("status, current_period_end")
      .eq("user_id", userId)
      .eq("environment", env)
      .maybeSingle();

    const isPro =
      !!sub &&
      ["active", "trialing"].includes(sub.status) &&
      (!sub.current_period_end || new Date(sub.current_period_end) > new Date());

    const month = currentMonth();
    const { data: usage } = await admin
      .from("monthly_usage")
      .select("count")
      .eq("user_id", userId)
      .eq("month", month)
      .maybeSingle();

    const currentCount = usage?.count ?? 0;

    if (isPro) {
      // Don't count Pro usage; just report status.
      return new Response(
        JSON.stringify({
          allowed: true,
          count: currentCount,
          limit: null,
          isPro: true,
        }),
        { headers: corsHeaders }
      );
    }

    if (currentCount >= FREE_MONTHLY_LIMIT) {
      return new Response(
        JSON.stringify({
          allowed: false,
          count: currentCount,
          limit: FREE_MONTHLY_LIMIT,
          isPro: false,
          reason: "free_limit_reached",
        }),
        { status: 403, headers: corsHeaders }
      );
    }

    const nextCount = currentCount + 1;
    await admin
      .from("monthly_usage")
      .upsert(
        { user_id: userId, month, count: nextCount, updated_at: new Date().toISOString() },
        { onConflict: "user_id,month" }
      );

    return new Response(
      JSON.stringify({
        allowed: true,
        count: nextCount,
        limit: FREE_MONTHLY_LIMIT,
        isPro: false,
      }),
      { headers: corsHeaders }
    );
  } catch (e: any) {
    console.error("increment-usage error:", e);
    return new Response(JSON.stringify({ error: e?.message || "Internal error" }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
