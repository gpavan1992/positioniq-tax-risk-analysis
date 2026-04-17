-- Audit log for jurisdiction_intelligence edits
CREATE TABLE public.intelligence_audit_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  intelligence_id UUID,
  action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  actor_id UUID,
  jurisdiction TEXT,
  topic TEXT,
  changes JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_intel_audit_created_at ON public.intelligence_audit_log (created_at DESC);

ALTER TABLE public.intelligence_audit_log ENABLE ROW LEVEL SECURITY;

-- Only admins can read audit log
CREATE POLICY "Admins can view audit log"
ON public.intelligence_audit_log
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- No client INSERT/UPDATE/DELETE policies — only the trigger (SECURITY DEFINER) writes here.

-- Trigger function: record every change to jurisdiction_intelligence
CREATE OR REPLACE FUNCTION public.log_intelligence_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_action TEXT;
  v_intel_id UUID;
  v_jurisdiction TEXT;
  v_topic TEXT;
  v_changes JSONB;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := 'INSERT';
    v_intel_id := NEW.id;
    v_jurisdiction := NEW.jurisdiction;
    v_topic := NEW.topic;
    v_changes := to_jsonb(NEW);
  ELSIF TG_OP = 'UPDATE' THEN
    v_action := 'UPDATE';
    v_intel_id := NEW.id;
    v_jurisdiction := NEW.jurisdiction;
    v_topic := NEW.topic;
    -- Only fields that actually changed
    SELECT jsonb_object_agg(key, jsonb_build_object('old', old_val, 'new', new_val))
    INTO v_changes
    FROM (
      SELECT key, o.value AS old_val, n.value AS new_val
      FROM jsonb_each(to_jsonb(OLD)) o
      FULL OUTER JOIN jsonb_each(to_jsonb(NEW)) n USING (key)
      WHERE o.value IS DISTINCT FROM n.value
        AND key NOT IN ('updated_at', 'created_at')
    ) diff;
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'DELETE';
    v_intel_id := OLD.id;
    v_jurisdiction := OLD.jurisdiction;
    v_topic := OLD.topic;
    v_changes := to_jsonb(OLD);
  END IF;

  INSERT INTO public.intelligence_audit_log
    (intelligence_id, action, actor_id, jurisdiction, topic, changes)
  VALUES
    (v_intel_id, v_action, auth.uid(), v_jurisdiction, v_topic, v_changes);

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_log_intelligence_insert
AFTER INSERT ON public.jurisdiction_intelligence
FOR EACH ROW EXECUTE FUNCTION public.log_intelligence_change();

CREATE TRIGGER trg_log_intelligence_update
AFTER UPDATE ON public.jurisdiction_intelligence
FOR EACH ROW EXECUTE FUNCTION public.log_intelligence_change();

CREATE TRIGGER trg_log_intelligence_delete
AFTER DELETE ON public.jurisdiction_intelligence
FOR EACH ROW EXECUTE FUNCTION public.log_intelligence_change();