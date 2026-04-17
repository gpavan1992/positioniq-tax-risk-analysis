import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, ShieldOff, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppHeader, AppFooter } from "@/components/AppShell";

interface SubscriptionInfo {
  status: string;
  environment: string;
  cancel_at_period_end: boolean | null;
  current_period_end: string | null;
  active: boolean;
}

interface AdminUserRow {
  id: string;
  email: string | null;
  created_at: string | null;
  last_sign_in_at: string | null;
  first_name: string | null;
  roles: string[];
  analysis_count: number;
  subscription: SubscriptionInfo | null;
}

const subscriptionBadge = (sub: SubscriptionInfo | null, isSuperAdmin = false) => {
  if (isSuperAdmin) {
    return {
      label: "Pro · Super",
      className: "text-primary border-primary/40",
    };
  }
  if (!sub) {
    return {
      label: "Free",
      className: "text-muted-foreground border-border",
    };
  }
  if (sub.active) {
    const isLive = sub.environment === "live";
    return {
      label: sub.cancel_at_period_end
        ? `Pro · Canceling${isLive ? "" : " (test)"}`
        : `Pro${isLive ? "" : " (test)"}`,
      className: "text-primary border-primary/40",
    };
  }
  return {
    label: `${sub.status}${sub.environment === "live" ? "" : " (test)"}`,
    className: "text-muted-foreground border-border",
  };
};

const callAdmin = async (body: Record<string, unknown>) => {
  const { data, error } = await supabase.functions.invoke("admin-users", { body });
  if (error) throw new Error(error.message);
  if (data?.error) throw new Error(data.error);
  return data;
};

const formatDate = (iso: string | null) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
};

const AdminUsers = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: roleLoading } = useIsAdmin();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const data = await callAdmin({ action: "list" });
      setUsers((data?.users ?? []) as AdminUserRow[]);
    } catch (e) {
      toast({
        title: "Failed to load users",
        description: e instanceof Error ? e.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading || roleLoading) return;
    if (!user) {
      navigate("/auth", { replace: true });
      return;
    }
    if (!isAdmin) return;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, roleLoading, user, isAdmin]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.email ?? "").toLowerCase().includes(q) ||
        (u.first_name ?? "").toLowerCase().includes(q),
    );
  }, [users, query]);

  const promote = async (u: AdminUserRow) => {
    setBusyId(u.id);
    try {
      await callAdmin({ action: "promote", user_id: u.id });
      toast({ title: "Promoted to admin", description: u.email ?? u.id });
      await load();
    } catch (e) {
      toast({
        title: "Promote failed",
        description: e instanceof Error ? e.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  };

  const demote = async (u: AdminUserRow) => {
    if (!confirm(`Remove admin role from ${u.email ?? u.id}?`)) return;
    setBusyId(u.id);
    try {
      await callAdmin({ action: "demote", user_id: u.id });
      toast({ title: "Admin role removed", description: u.email ?? u.id });
      await load();
    } catch (e) {
      toast({
        title: "Demote failed",
        description: e instanceof Error ? e.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || roleLoading) {
    return <div className="min-h-screen bg-background" />;
  }

  if (!user) return null;

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <AppHeader />
        <main className="max-w-4xl mx-auto px-6 py-16 text-center flex-1">
          <h1 className="text-2xl font-serif font-semibold text-foreground mb-2">
            Admin access required
          </h1>
          <p className="text-sm font-sans text-muted-foreground mb-6">
            You do not have permission to view this page.
          </p>
          <Button variant="outline" onClick={() => navigate("/")} className="font-mono text-xs">
            ← Back home
          </Button>
        </main>
        <AppFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader />
      <main className="max-w-5xl mx-auto w-full px-6 py-10 flex-1">
        <div className="flex items-end justify-between mb-8 flex-wrap gap-4">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-muted-foreground mb-2">
              Admin
            </p>
            <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-foreground">
              Users &amp; Roles
            </h1>
            <p className="text-sm font-sans text-muted-foreground mt-2 max-w-xl">
              Promote users to admin or revoke admin access. You can&apos;t remove your own admin role.
            </p>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-none">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search email or name"
                className="h-9 pl-8 sm:w-72 bg-background border-border font-mono text-xs"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void load()}
              className="font-mono text-xs uppercase tracking-wider"
            >
              Refresh
            </Button>
          </div>
        </div>

        {loading && <p className="text-sm font-mono text-muted-foreground">Loading…</p>}

        {!loading && filtered.length === 0 && (
          <p className="text-sm font-mono text-muted-foreground py-12 text-center">
            No users found.
          </p>
        )}

        <div className="space-y-2">
          {filtered.map((u) => {
            const isCurrentUser = u.id === user.id;
            const isSuperAdmin = (u.email ?? "").toLowerCase() === "gpavancitizen@gmail.com";
            const isUserAdmin = u.roles.includes("admin") || isSuperAdmin;
            const isBusy = busyId === u.id;
            const planBadge = subscriptionBadge(u.subscription, isSuperAdmin);
            return (
              <div
                key={u.id}
                className="bg-card border border-border p-4 flex items-center gap-4 flex-wrap"
              >
                <div className="flex-1 min-w-[220px]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm text-foreground break-all">
                      {u.email ?? "(no email)"}
                    </span>
                    {isCurrentUser && (
                      <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground border border-border px-1.5 py-0.5">
                        You
                      </span>
                    )}
                    {isUserAdmin && (
                      <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-primary border border-primary/40 px-1.5 py-0.5">
                        {isSuperAdmin ? "Super-admin" : "Admin"}
                      </span>
                    )}
                    <span
                      className={`font-mono text-[9px] uppercase tracking-[0.2em] border px-1.5 py-0.5 ${planBadge.className}`}
                      title={
                        u.subscription?.current_period_end
                          ? `Renews/expires ${formatDate(u.subscription.current_period_end)}`
                          : undefined
                      }
                    >
                      {planBadge.label}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground border border-border px-1.5 py-0.5">
                      {u.analysis_count} {u.analysis_count === 1 ? "analysis" : "analyses"}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-muted-foreground mt-1">
                    {u.first_name ? `${u.first_name} · ` : ""}
                    Joined {formatDate(u.created_at)} · Last sign-in {formatDate(u.last_sign_in_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {isUserAdmin ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isBusy || isCurrentUser || isSuperAdmin}
                      onClick={() => void demote(u)}
                      className="gap-1.5 font-mono text-xs uppercase tracking-wider"
                      title={
                        isSuperAdmin
                          ? "Super-admin account — cannot be demoted"
                          : isCurrentUser
                            ? "You cannot demote yourself"
                            : "Remove admin role"
                      }
                    >
                      <ShieldOff className="h-3.5 w-3.5" />
                      Demote
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void promote(u)}
                      className="gap-1.5 font-mono text-xs uppercase tracking-wider bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                      <Shield className="h-3.5 w-3.5" />
                      Promote
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
      <AppFooter />
    </div>
  );
};

export default AdminUsers;
