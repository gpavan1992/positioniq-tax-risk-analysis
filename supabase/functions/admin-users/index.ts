// Admin-only edge function for listing users and managing roles.
// Requires the caller to have the 'admin' role in user_roles.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace("Bearer ", "");
    if (!token) return json({ error: "Missing auth" }, 401);

    // Verify caller identity using anon client + the user's JWT.
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return json({ error: "Invalid token" }, 401);
    const callerId = userData.user.id;

    // Service-role client for privileged operations.
    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    // Confirm caller is admin via has_role().
    const { data: isAdminData, error: roleErr } = await admin.rpc("has_role", {
      _user_id: callerId,
      _role: "admin",
    });
    if (roleErr) return json({ error: roleErr.message }, 500);
    if (!isAdminData) return json({ error: "Forbidden" }, 403);

    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const action = body.action ?? "list";

    if (action === "list") {
      const { data: list, error: listErr } = await admin.auth.admin.listUsers({
        page: 1,
        perPage: 200,
      });
      if (listErr) return json({ error: listErr.message }, 500);

      const ids = list.users.map((u) => u.id);
      const { data: roles, error: rolesErr } = await admin
        .from("user_roles")
        .select("user_id, role")
        .in("user_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
      if (rolesErr) return json({ error: rolesErr.message }, 500);

      const safeIds = ids.length ? ids : ["00000000-0000-0000-0000-000000000000"];

      const { data: profiles } = await admin
        .from("profiles")
        .select("id, first_name")
        .in("id", safeIds);

      const { data: analyses } = await admin
        .from("saved_analyses")
        .select("user_id")
        .in("user_id", safeIds);

      const { data: subs } = await admin
        .from("subscriptions")
        .select("user_id, status, environment, current_period_end, cancel_at_period_end")
        .in("user_id", safeIds);

      const roleMap = new Map<string, string[]>();
      (roles ?? []).forEach((r) => {
        const arr = roleMap.get(r.user_id) ?? [];
        arr.push(r.role);
        roleMap.set(r.user_id, arr);
      });
      const profileMap = new Map<string, string | null>();
      (profiles ?? []).forEach((p) => profileMap.set(p.id, p.first_name));

      const analysisMap = new Map<string, number>();
      (analyses ?? []).forEach((a) => {
        if (!a.user_id) return;
        analysisMap.set(a.user_id, (analysisMap.get(a.user_id) ?? 0) + 1);
      });

      const now = Date.now();
      const subMap = new Map<
        string,
        { status: string; environment: string; cancel_at_period_end: boolean | null; current_period_end: string | null; active: boolean }
      >();
      (subs ?? []).forEach((s) => {
        const isActive =
          (s.status === "active" || s.status === "trialing") &&
          (!s.current_period_end || new Date(s.current_period_end).getTime() > now);
        const existing = subMap.get(s.user_id);
        // Prefer an active live sub; otherwise keep the most "useful" row.
        const candidate = {
          status: s.status,
          environment: s.environment,
          cancel_at_period_end: s.cancel_at_period_end,
          current_period_end: s.current_period_end,
          active: isActive,
        };
        if (
          !existing ||
          (candidate.active && !existing.active) ||
          (candidate.active && existing.active && candidate.environment === "live")
        ) {
          subMap.set(s.user_id, candidate);
        }
      });

      const users = list.users.map((u) => ({
        id: u.id,
        email: u.email,
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at,
        first_name: profileMap.get(u.id) ?? null,
        roles: roleMap.get(u.id) ?? [],
        analysis_count: analysisMap.get(u.id) ?? 0,
        subscription: subMap.get(u.id) ?? null,
      }));

      return json({ users });
    }

    if (action === "promote" || action === "demote") {
      const targetId = body.user_id as string | undefined;
      if (!targetId) return json({ error: "user_id required" }, 400);

      if (action === "promote") {
        const { error } = await admin
          .from("user_roles")
          .insert({ user_id: targetId, role: "admin" });
        // Ignore duplicate (already admin) errors gracefully.
        if (error && !`${error.message}`.toLowerCase().includes("duplicate")) {
          return json({ error: error.message }, 500);
        }
        return json({ ok: true });
      }

      // demote
      if (targetId === callerId) {
        return json({ error: "You cannot demote yourself" }, 400);
      }
      // Block demoting the hardcoded super-admin account.
      const { data: targetUser } = await admin.auth.admin.getUserById(targetId);
      if ((targetUser?.user?.email ?? "").toLowerCase() === "gpavancitizen@gmail.com") {
        return json({ error: "Cannot demote the super-admin account" }, 400);
      }
      const { error } = await admin
        .from("user_roles")
        .delete()
        .eq("user_id", targetId)
        .eq("role", "admin");
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
