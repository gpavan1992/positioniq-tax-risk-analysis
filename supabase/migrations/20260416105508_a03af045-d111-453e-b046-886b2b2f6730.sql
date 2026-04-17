
-- 1. Add user_id to saved_analyses
ALTER TABLE public.saved_analyses
  ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- 2. Drop old open policies
DROP POLICY IF EXISTS "Anyone can delete saved analyses" ON public.saved_analyses;
DROP POLICY IF EXISTS "Anyone can insert saved analyses" ON public.saved_analyses;
DROP POLICY IF EXISTS "Anyone can view saved analyses" ON public.saved_analyses;

-- 3. New RLS policies scoped to authenticated user
CREATE POLICY "Users can view own analyses"
  ON public.saved_analyses FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own analyses"
  ON public.saved_analyses FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own analyses"
  ON public.saved_analyses FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete own analyses"
  ON public.saved_analyses FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- 4. Profiles table
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- 5. Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'first_name', ''));
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 6. Anonymous usage tracking
CREATE TABLE public.anonymous_usage (
  fingerprint text PRIMARY KEY,
  count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.anonymous_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read anonymous_usage"
  ON public.anonymous_usage FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert anonymous_usage"
  ON public.anonymous_usage FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update anonymous_usage"
  ON public.anonymous_usage FOR UPDATE
  TO anon, authenticated
  USING (true);
