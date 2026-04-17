CREATE TABLE public.analysis_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  analysis_id UUID,
  user_id UUID NOT NULL,
  section TEXT NOT NULL,
  feedback TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT analysis_feedback_section_check CHECK (
    section IN ('risk_assessment','arguments_for','arguments_against','analogous_cases','next_steps','other')
  )
);

ALTER TABLE public.analysis_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can submit feedback"
ON public.analysis_feedback
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view feedback"
ON public.analysis_feedback
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_analysis_feedback_analysis_id ON public.analysis_feedback(analysis_id);
CREATE INDEX idx_analysis_feedback_created_at ON public.analysis_feedback(created_at DESC);