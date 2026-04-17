DROP POLICY IF EXISTS "Authenticated users can insert comparable outcomes" ON public.comparable_outcomes;

CREATE POLICY "Opted-in users can insert comparable outcomes"
ON public.comparable_outcomes
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.id = auth.uid()
      AND profiles.contribute_metadata = true
  )
);
