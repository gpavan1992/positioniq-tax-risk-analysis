-- Add opt-in flag to profiles (defaults to true)
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS contribute_metadata boolean NOT NULL DEFAULT true;

-- Update handle_new_user trigger to capture opt-in from signup metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, first_name, contribute_metadata)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE((NEW.raw_user_meta_data->>'contribute_metadata')::boolean, true)
  );
  RETURN NEW;
END;
$function$;

-- Comparable outcomes table: anonymized analysis metadata only
CREATE TABLE public.comparable_outcomes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  jurisdiction text NOT NULL,
  tax_type text NOT NULL,
  risk_level text NOT NULL,
  risk_score integer NOT NULL,
  client_type text,
  critical_weakness text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT risk_score_range CHECK (risk_score >= 0 AND risk_score <= 100),
  CONSTRAINT risk_level_valid CHECK (risk_level IN ('CRITICAL','HIGH','MEDIUM','LOW'))
);

-- Index for comparable lookups
CREATE INDEX idx_comparable_jurisdiction_taxtype
  ON public.comparable_outcomes (jurisdiction, tax_type);

-- Enable RLS
ALTER TABLE public.comparable_outcomes ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read (data is fully anonymized — no user_id stored)
CREATE POLICY "Authenticated users can read comparable outcomes"
ON public.comparable_outcomes
FOR SELECT
TO authenticated
USING (true);

-- Authenticated users can insert anonymous metadata (opt-in enforced client-side
-- and verified server-side via profile.contribute_metadata when called)
CREATE POLICY "Authenticated users can insert comparable outcomes"
ON public.comparable_outcomes
FOR INSERT
TO authenticated
WITH CHECK (true);

-- No one can update or delete (immutable historical record)
