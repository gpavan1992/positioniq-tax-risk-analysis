import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, Save, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { invalidateIntelligence, type IntelRow } from "@/hooks/useJurisdictionIntelligence";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AppHeader, AppFooter } from "@/components/AppShell";
import { AuditLogPanel } from "@/components/AuditLogPanel";

const JURISDICTIONS = ["UK", "US", "EU", "Multi-jurisdiction"];
const SEVERITIES = [
  "HIGH",
  "HIGH SCRUTINY",
  "ELEVATED",
  "ELEVATED GLOBALLY",
  "ACTIVE",
  "NEW ENFORCEMENT",
];

type Draft = Partial<IntelRow> & { id?: string; isNew?: boolean; dirty?: boolean };

const AdminIntelligence = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: roleLoading } = useIsAdmin();
  const [rows, setRows] = useState<IntelRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [auditKey, setAuditKey] = useState(0);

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

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("jurisdiction_intelligence")
      .select("*")
      .order("jurisdiction")
      .order("display_order");
    setLoading(false);
    if (error) {
      toast({ title: "Failed to load", description: error.message, variant: "destructive" });
      return;
    }
    setRows((data ?? []) as IntelRow[]);
    setDrafts({});
  };

  const visible = useMemo(() => {
    return filter === "all" ? rows : rows.filter((r) => r.jurisdiction === filter);
  }, [rows, filter]);

  const updateDraft = (id: string, patch: Partial<Draft>) => {
    setDrafts((d) => ({ ...d, [id]: { ...(d[id] ?? {}), ...patch, dirty: true } }));
  };

  const valueOf = (row: IntelRow, key: keyof IntelRow) =>
    (drafts[row.id]?.[key] as any) ?? row[key];

  const handleSave = async (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setSavingId(id);
    if (draft.isNew) {
      const payload = {
        jurisdiction: draft.jurisdiction!,
        topic: draft.topic!,
        severity: draft.severity!,
        description: draft.description!,
        source: draft.source!,
        display_order: draft.display_order ?? 0,
      };
      const missing = Object.entries(payload).find(([k, v]) => k !== "display_order" && !v);
      if (missing) {
        setSavingId(null);
        toast({ title: `Missing ${missing[0]}`, variant: "destructive" });
        return;
      }
      const { error } = await supabase.from("jurisdiction_intelligence").insert(payload);
      if (error) {
        setSavingId(null);
        toast({ title: "Insert failed", description: error.message, variant: "destructive" });
        return;
      }
    } else {
      const patch: Partial<IntelRow> = {};
      if (draft.jurisdiction !== undefined) patch.jurisdiction = draft.jurisdiction;
      if (draft.topic !== undefined) patch.topic = draft.topic;
      if (draft.severity !== undefined) patch.severity = draft.severity;
      if (draft.description !== undefined) patch.description = draft.description;
      if (draft.source !== undefined) patch.source = draft.source;
      if (draft.display_order !== undefined) patch.display_order = draft.display_order;
      const { error } = await supabase
        .from("jurisdiction_intelligence")
        .update(patch)
        .eq("id", id);
      if (error) {
        setSavingId(null);
        toast({ title: "Update failed", description: error.message, variant: "destructive" });
        return;
      }
    }
    setSavingId(null);
    toast({ title: "Saved" });
    invalidateIntelligence();
    setAuditKey((k) => k + 1);
    void load();
  };

  const handleCancel = (id: string) => {
    setDrafts((d) => {
      const next = { ...d };
      delete next[id];
      return next;
    });
    if (drafts[id]?.isNew) {
      setRows((rs) => rs.filter((r) => r.id !== id));
    }
  };

  const handleDelete = async (id: string) => {
    const draft = drafts[id];
    if (draft?.isNew) {
      handleCancel(id);
      return;
    }
    if (!confirm("Delete this intelligence row? This cannot be undone.")) return;
    const { error } = await supabase.from("jurisdiction_intelligence").delete().eq("id", id);
    if (error) {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Deleted" });
    invalidateIntelligence();
    setAuditKey((k) => k + 1);
    void load();
  };

  const handleAdd = () => {
    const tempId = `new-${Date.now()}`;
    const jurisdiction = filter === "all" ? "UK" : filter;
    const maxOrder = Math.max(
      0,
      ...rows.filter((r) => r.jurisdiction === jurisdiction).map((r) => r.display_order),
    );
    const stub: IntelRow = {
      id: tempId,
      jurisdiction,
      topic: "",
      severity: "ACTIVE",
      description: "",
      source: "",
      display_order: maxOrder + 1,
      updated_at: new Date().toISOString(),
    };
    setRows((r) => [...r, stub]);
    setDrafts((d) => ({ ...d, [tempId]: { ...stub, isNew: true, dirty: true } }));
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
          <Button
            variant="outline"
            onClick={() => navigate("/")}
            className="font-mono text-xs"
          >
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
              Jurisdiction Intelligence
            </h1>
            <p className="text-sm font-sans text-muted-foreground mt-2 max-w-xl">
              Edit the intelligence rows shown across the form and result screens. Changes go live immediately.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-44 h-9 bg-background border-border font-mono text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All jurisdictions</SelectItem>
                {JURISDICTIONS.map((j) => (
                  <SelectItem key={j} value={j} className="font-mono text-xs">{j}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              onClick={handleAdd}
              className="gap-1.5 font-mono text-xs uppercase tracking-wider bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Row
            </Button>
          </div>
        </div>

        {loading && (
          <p className="text-sm font-mono text-muted-foreground">Loading…</p>
        )}

        {!loading && visible.length === 0 && (
          <p className="text-sm font-mono text-muted-foreground py-12 text-center">
            No rows. Click "Add Row" to create one.
          </p>
        )}

        <div className="space-y-4">
          {visible.map((row) => {
            const isDirty = !!drafts[row.id]?.dirty;
            const isNew = !!drafts[row.id]?.isNew;
            return (
              <div
                key={row.id}
                className={`bg-card border p-5 space-y-4 ${
                  isDirty ? "border-primary/50" : "border-border"
                }`}
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-3 space-y-1.5">
                    <Label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      Jurisdiction
                    </Label>
                    <Select
                      value={valueOf(row, "jurisdiction")}
                      onValueChange={(v) => updateDraft(row.id, { jurisdiction: v })}
                    >
                      <SelectTrigger className="h-9 bg-background border-border font-mono text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {JURISDICTIONS.map((j) => (
                          <SelectItem key={j} value={j} className="font-mono text-xs">{j}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="sm:col-span-5 space-y-1.5">
                    <Label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      Topic
                    </Label>
                    <Input
                      value={valueOf(row, "topic")}
                      onChange={(e) => updateDraft(row.id, { topic: e.target.value })}
                      className="h-9 bg-background border-border font-mono text-xs"
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1.5">
                    <Label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      Severity
                    </Label>
                    <Select
                      value={valueOf(row, "severity")}
                      onValueChange={(v) => updateDraft(row.id, { severity: v })}
                    >
                      <SelectTrigger className="h-9 bg-background border-border font-mono text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SEVERITIES.map((s) => (
                          <SelectItem key={s} value={s} className="font-mono text-xs">{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="sm:col-span-1 space-y-1.5">
                    <Label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      Order
                    </Label>
                    <Input
                      type="number"
                      value={valueOf(row, "display_order")}
                      onChange={(e) =>
                        updateDraft(row.id, { display_order: parseInt(e.target.value, 10) || 0 })
                      }
                      className="h-9 bg-background border-border font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    Description
                  </Label>
                  <Textarea
                    rows={3}
                    value={valueOf(row, "description")}
                    onChange={(e) => updateDraft(row.id, { description: e.target.value })}
                    className="bg-background border-border font-sans text-sm leading-relaxed"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    Source
                  </Label>
                  <Input
                    value={valueOf(row, "source")}
                    onChange={(e) => updateDraft(row.id, { source: e.target.value })}
                    className="h-9 bg-background border-border font-mono text-xs"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <p className="text-[10px] font-mono text-muted-foreground">
                    {isNew ? "Unsaved new row" : `Updated ${new Date(row.updated_at).toLocaleString()}`}
                  </p>
                  <div className="flex items-center gap-2">
                    {isDirty && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCancel(row.id)}
                        className="gap-1.5 font-mono text-xs h-8"
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(row.id)}
                      className="gap-1.5 font-mono text-xs h-8 text-destructive hover:text-destructive border-destructive/30 hover:border-destructive/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                    <Button
                      size="sm"
                      disabled={!isDirty || savingId === row.id}
                      onClick={() => handleSave(row.id)}
                      className="gap-1.5 font-mono text-xs h-8 bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingId === row.id ? "Saving…" : "Save"}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <AuditLogPanel refreshKey={auditKey} />
      </main>
      <AppFooter />
    </div>
  );
};

export default AdminIntelligence;
