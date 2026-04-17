ALTER TABLE public.saved_analyses
ADD COLUMN IF NOT EXISTS strengthening_data jsonb;