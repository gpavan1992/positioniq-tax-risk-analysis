
-- Create saved_analyses table
CREATE TABLE public.saved_analyses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  label TEXT NOT NULL,
  jurisdiction TEXT,
  client_type TEXT,
  tax_year TEXT,
  tax_position TEXT,
  analysis_data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.saved_analyses ENABLE ROW LEVEL SECURITY;

-- Public access policies (no auth required for this tool)
CREATE POLICY "Anyone can view saved analyses"
  ON public.saved_analyses FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert saved analyses"
  ON public.saved_analyses FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can delete saved analyses"
  ON public.saved_analyses FOR DELETE
  USING (true);

-- Index for sorting by date
CREATE INDEX idx_saved_analyses_created_at ON public.saved_analyses (created_at DESC);
