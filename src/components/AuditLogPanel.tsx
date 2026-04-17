import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface AuditLogEntry {
  id: string;
  intelligence_id: string | null;
  action: "INSERT" | "UPDATE" | "DELETE";
  actor_id: string | null;
  jurisdiction: string | null;
  topic: string | null;
  changes: Record<string, unknown> | null;
  created_at: string;
}

interface AuditLogPanelProps {
  /** Bumped to trigger a refetch (e.g. after a save). */
  refreshKey?: number;
}

const formatDateTime = (iso: string) => {
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
};

const actionLabel: Record<AuditLogEntry["action"], string> = {
  INSERT: "Added",
  UPDATE: "Edited",
  DELETE: "Removed",
};

const actionColor: Record<AuditLogEntry["action"], string> = {
  INSERT: "text-primary border-primary/40",
  UPDATE: "text-foreground border-border",
  DELETE: "text-destructive border-destructive/40",
};

const fieldLabel = (key: string) =>
  key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const renderChanges = (entry: AuditLogEntry) => {
  if (entry.action !== "UPDATE" || !entry.changes) return null;
  const fields = Object.keys(entry.changes).filter((k) => k !== "id");
  if (fields.length === 0) return null;
  return (
    <ul className="mt-2 space-y-1.5 text-[11px] font-mono">
      {fields.map((k) => {
        const diff = (entry.changes as Record<string, { old: unknown; new: unknown }>)[k];
        const oldVal = diff?.old == null ? "—" : String(diff.old);
        const newVal = diff?.new == null ? "—" : String(diff.new);
        return (
          <li key={k} className="text-muted-foreground">
            <span className="uppercase tracking-wider text-[9px] text-muted-foreground/80">
              {fieldLabel(k)}:
            </span>{" "}
            <span className="line-through opacity-60">{oldVal}</span>{" "}
            <span className="text-foreground">→ {newVal}</span>
          </li>
        );
      })}
    </ul>
  );
};

export const AuditLogPanel = ({ refreshKey = 0 }: AuditLogPanelProps) => {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [actorEmails, setActorEmails] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("intelligence_audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (cancelled) return;
      if (error) {
        setEntries([]);
        setLoading(false);
        return;
      }
      const rows = (data ?? []) as AuditLogEntry[];
      setEntries(rows);
      setLoading(false);

      // Resolve actor emails via the admin-users edge function (admin-only).
      const actorIds = Array.from(
        new Set(rows.map((r) => r.actor_id).filter((x): x is string => !!x)),
      );
      if (actorIds.length === 0) return;
      try {
        const { data: usersData } = await supabase.functions.invoke("admin-users", {
          body: { action: "list" },
        });
        if (cancelled) return;
        const map: Record<string, string> = {};
        ((usersData?.users ?? []) as Array<{ id: string; email: string | null }>).forEach((u) => {
          if (u.email) map[u.id] = u.email;
        });
        setActorEmails(map);
      } catch {
        /* ignore — fall back to showing user IDs */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const visible = useMemo(
    () => (showAll ? entries : entries.slice(0, 10)),
    [entries, showAll],
  );

  return (
    <section className="mt-16 border-t border-border pt-10">
      <div className="flex items-end justify-between mb-6 flex-wrap gap-2">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-muted-foreground mb-2">
            Audit
          </p>
          <h2 className="text-2xl font-serif font-semibold text-foreground">Edit history</h2>
          <p className="text-sm font-sans text-muted-foreground mt-1">
            Every add, edit, and removal of an intelligence row, newest first.
          </p>
        </div>
        {entries.length > 10 && (
          <button
            onClick={() => setShowAll((s) => !s)}
            className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:text-primary transition-colors"
          >
            {showAll ? "Show less" : `Show all ${entries.length}`}
          </button>
        )}
      </div>

      {loading && (
        <p className="text-sm font-mono text-muted-foreground">Loading…</p>
      )}

      {!loading && entries.length === 0 && (
        <p className="text-sm font-mono text-muted-foreground py-8 text-center border border-dashed border-border">
          No edits recorded yet.
        </p>
      )}

      <ol className="space-y-3">
        {visible.map((entry) => {
          const actor = entry.actor_id
            ? actorEmails[entry.actor_id] ?? `${entry.actor_id.slice(0, 8)}…`
            : "system";
          return (
            <li key={entry.id} className="bg-card border border-border p-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`font-mono text-[9px] uppercase tracking-[0.2em] border px-1.5 py-0.5 ${actionColor[entry.action]}`}
                >
                  {actionLabel[entry.action]}
                </span>
                {entry.jurisdiction && (
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {entry.jurisdiction}
                  </span>
                )}
                <span className="font-mono text-sm text-foreground">
                  {entry.topic ?? "(untitled)"}
                </span>
                <span className="ml-auto font-mono text-[11px] text-muted-foreground">
                  {formatDateTime(entry.created_at)}
                </span>
              </div>
              <p className="mt-1 text-[11px] font-mono text-muted-foreground">
                by <span className="text-foreground">{actor}</span>
              </p>
              {renderChanges(entry)}
            </li>
          );
        })}
      </ol>
    </section>
  );
};
