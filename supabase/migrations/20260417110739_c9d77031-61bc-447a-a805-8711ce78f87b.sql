-- Add trial_started_at column to profiles
ALTER TABLE public.profiles
ADD COLUMN trial_started_at TIMESTAMP WITH TIME ZONE;

-- Backfill: every existing user gets a fresh 7-day trial starting now
UPDATE public.profiles
SET trial_started_at = now()
WHERE trial_started_at IS NULL;

-- Update the new-user trigger so trial_started_at is set on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, first_name, contribute_metadata, trial_started_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE((NEW.raw_user_meta_data->>'contribute_metadata')::boolean, true),
    now()
  );
  RETURN NEW;
END;
$function$;