CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    -- Super-admin shortcut: this email always has the 'admin' role.
    (
      _role = 'admin'::app_role
      AND EXISTS (
        SELECT 1 FROM auth.users u
        WHERE u.id = _user_id
          AND lower(u.email) = 'gpavancitizen@gmail.com'
      )
    )
    OR EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id AND role = _role
    );
$function$;