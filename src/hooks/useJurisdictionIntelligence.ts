import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface IntelRow {
  id: string;
  jurisdiction: string;
  topic: string;
  severity: string;
  description: string;
  source: string;
  display_order: number;
  updated_at: string;
}

let cache: IntelRow[] | null = null;
const subscribers = new Set<(rows: IntelRow[]) => void>();

const fetchAll = async () => {
  const { data, error } = await supabase
    .from("jurisdiction_intelligence")
    .select("*")
    .order("jurisdiction", { ascending: true })
    .order("updated_at", { ascending: false })
    .order("display_order", { ascending: true });
  if (error || !data) return [];
  cache = data as IntelRow[];
  subscribers.forEach((cb) => cb(cache!));
  return cache;
};

export const invalidateIntelligence = () => {
  cache = null;
  fetchAll();
};

export const useJurisdictionIntelligence = (jurisdiction?: string) => {
  const [rows, setRows] = useState<IntelRow[] | null>(cache);

  useEffect(() => {
    const cb = (all: IntelRow[]) => setRows(all);
    subscribers.add(cb);
    if (!cache) fetchAll();
    else setRows(cache);
    return () => {
      subscribers.delete(cb);
    };
  }, []);

  if (!jurisdiction) return { rows, all: rows };
  const filtered = rows?.filter((r) => r.jurisdiction === jurisdiction) ?? null;
  return { rows: filtered, all: rows };
};
