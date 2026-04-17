-- 1. Roles enum + table
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 2. SECURITY DEFINER role check (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;

-- user_roles policies
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert roles"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update roles"
ON public.user_roles
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete roles"
ON public.user_roles
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- 3. Jurisdiction intelligence table
CREATE TABLE public.jurisdiction_intelligence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  jurisdiction text NOT NULL,
  topic text NOT NULL,
  severity text NOT NULL,
  description text NOT NULL,
  source text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_intel_jurisdiction_order
  ON public.jurisdiction_intelligence (jurisdiction, display_order);

ALTER TABLE public.jurisdiction_intelligence ENABLE ROW LEVEL SECURITY;

-- Read: any signed-in user
CREATE POLICY "Authenticated users can read intelligence"
ON public.jurisdiction_intelligence
FOR SELECT
TO authenticated
USING (true);

-- Write: admins only
CREATE POLICY "Admins can insert intelligence"
ON public.jurisdiction_intelligence
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update intelligence"
ON public.jurisdiction_intelligence
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete intelligence"
ON public.jurisdiction_intelligence
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_intel_updated_at
BEFORE UPDATE ON public.jurisdiction_intelligence
FOR EACH ROW
EXECUTE FUNCTION public.touch_updated_at();

-- 4. Seed existing 12 rows
INSERT INTO public.jurisdiction_intelligence (jurisdiction, topic, severity, description, source, display_order) VALUES
('UK', 'R&D Relief', 'HIGH SCRUTINY', 'HMRC opened 22% more R&D enquiries in 2024/25. Contractor costs and qualifying activity are the primary challenge areas.', 'HMRC Annual Report 2023–24', 0),
('UK', 'Transfer Pricing', 'ELEVATED', 'HMRC''s Large Business directorate increased transfer pricing referrals by 18% in 2024. IP licensing structures under close review.', 'HMRC TAAR Statistics 2024', 1),
('UK', 'Hybrid Mismatches', 'ACTIVE', 'HMRC pursuing novel GAAR arguments alongside Part 6A challenges. First-tier Tribunal cases pending on structured arrangement definition.', 'CIOT Technical Newsletter, Q1 2026', 2),
('US', 'Transfer Pricing', 'HIGH', 'IRS LB&I campaign active on intra-group IP licensing. Profit split method being pushed over CUT method in technology sector.', 'IRS LB&I Campaign Update 2025', 0),
('US', 'Subpart F / GILTI', 'ELEVATED', 'Increased CFC examinations following TCJA implementation. GILTI high-tax exclusion elections under scrutiny.', 'IRS Data Book 2024', 1),
('US', 'R&D Tax Credits', 'ACTIVE', 'IRS increased documentation requirements for §41 credits. Employee vs contractor qualification is a frequent challenge point.', 'IRS Notice 2023-63', 2),
('EU', 'Pillar Two / QDMTT', 'NEW ENFORCEMENT', 'First year of live GloBE enforcement globally. Novel disputes on SBIE eligibility and deferred tax asset treatment. No binding precedents yet.', 'OECD Inclusive Framework Guidance, 2024', 0),
('EU', 'PE / Commissionnaire', 'HIGH', 'Post-MLI enforcement accelerating across member states. Dutch and German authorities most active on dependent agent PE cases.', 'EU Joint Transfer Pricing Forum 2025', 1),
('EU', 'DAC6 Cross-Border', 'ACTIVE', 'Member states cross-referencing DAC6 disclosures. Hallmark D1 arrangements under heightened review.', 'European Commission Tax Report 2025', 2),
('Multi-jurisdiction', 'MAP Filings', 'ELEVATED GLOBALLY', 'MAP filings increased 23% in 2024. Double taxation risk highest in US-EU and UK-EU combinations.', 'OECD MAP Statistics 2024', 0),
('Multi-jurisdiction', 'Pillar Two Interaction', 'ACTIVE', 'Multi-jurisdiction groups facing compounding adjustments as IIR, UTPR and QDMTT interact across different filing deadlines.', 'OECD Administrative Guidance, 2024', 1),
('Multi-jurisdiction', 'Transfer Pricing Globally', 'HIGH', 'Cross-border related party transactions face increased scrutiny in all major jurisdictions simultaneously following BEPS implementation.', 'OECD Transfer Pricing Guidelines 2022', 2);
