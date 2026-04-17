// Server-side gate for analysis runs.
// Logic:
//   - Paid Pro subscribers → unlimited (not counted).
//   - Users in active 7-day trial → unlimited (not counted).
//   - Users with expired trial and no paid Pro → blocked (hard gate).
// Returns { allowed, count, limit, isPro, trialActive, trialDaysLeft }.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Content-Type": "application/json",
};

const TRIAL_DAYS = 7;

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

    // Service-role client for safe writes / cross-table reads
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const url = new URL(req.url);
    const env = url.searchParams.get("env") === "live" ? "live" : "sandbox";

    // Fetch subscription + profile in parallel
    const [{ data: sub }, { data: profile }] = await Promise.all([
      admin
        .from("subscriptions")
        .select("status, current_period_end")
        .eq("user_id", userId)
        .eq("environment", env)
        .maybeSingle(),
      admin
        .from("profiles")
        .select("trial_started_at")
        .eq("id", userId)
        .maybeSingle(),
    ]);

    const isPaidPro =
      !!sub &&
      ["active", "trialing"].includes(sub.status) &&
      (!sub.current_period_end || new Date(sub.current_period_end) > new Date());

    // Compute trial status
    let trialActive = false;
    let trialDaysLeft = 0;
    if (profile?.trial_started_at) {
      const start = new Date(profile.trial_started_at).getTime();
      const end = start + TRIAL_DAYS * 24 * 60 * 60 * 1000;
      const msLeft = end - Date.now();
      if (msLeft > 0) {
        trialActive = true;
        trialDaysLeft = Math.max(1, Math.ceil(msLeft / (24 * 60 * 60 * 1000)));
      }
    }

    // Paid Pro or active trial → allowed and not counted
    if (isPaidPro || trialActive) {
      return new Response(
        JSON.stringify({
          allowed: true,
          count: 0,
          limit: null,
          isPro: true,
          trialActive,
          trialDaysLeft,
        }),
        { headers: corsHeaders }
      );
    }

    // Trial expired (or never existed) and no paid sub → hard gate.
    return new Response(
      JSON.stringify({
        allowed: false,
        count: 0,
        limit: 0,
        isPro: false,
        trialActive: false,
        trialDaysLeft: 0,
        reason: "trial_expired",
      }),
      { status: 403, headers: corsHeaders }
    );
  } catch (e: any) {
    console.error("increment-usage error:", e);
    return new Response(JSON.stringify({ error: e?.message || "Internal error" }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
