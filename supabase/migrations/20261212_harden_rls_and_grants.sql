-- =============================================================================
-- TRAVELOPS V4 - SECURITY HARDENING: GRANTS, RLS, ADMIN CHECKS & EMAIL SECRETS
-- =============================================================================

-- 1. Server-only table for SMTP credentials (never exposed to browser anon/authenticated roles)
CREATE TABLE IF NOT EXISTS public.travelops_email_secrets (
  id TEXT PRIMARY KEY DEFAULT 'smtp',
  smtp_host TEXT NOT NULL DEFAULT 'smtp.gmail.com',
  smtp_port INTEGER NOT NULL DEFAULT 587,
  smtp_user TEXT NOT NULL DEFAULT '',
  smtp_pass TEXT NOT NULL DEFAULT '',
  smtp_sender_name TEXT NOT NULL DEFAULT 'TravelOps System',
  updated_by TEXT NOT NULL DEFAULT 'System',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.travelops_email_secrets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.travelops_email_secrets FROM anon, authenticated;
GRANT ALL ON TABLE public.travelops_email_secrets TO service_role;

-- Migrate any existing plaintext smtpPass stored in travelops_settings -> travelops_email_secrets,
-- then remove smtpPass from client-readable global_preferences JSONB.
DO $$
DECLARE
  pref_row RECORD;
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'travelops_settings'
  ) THEN
    SELECT setting_value INTO pref_row
    FROM public.travelops_settings
    WHERE setting_key = 'global_preferences'
    LIMIT 1;

    IF pref_row.setting_value IS NOT NULL AND (
      COALESCE(pref_row.setting_value->>'smtpPass', '') <> '' OR
      COALESCE(pref_row.setting_value->>'smtpUser', '') <> ''
    ) THEN
      INSERT INTO public.travelops_email_secrets (
        id, smtp_host, smtp_port, smtp_user, smtp_pass, smtp_sender_name, updated_by, updated_at
      )
      VALUES (
        'smtp',
        COALESCE(NULLIF(pref_row.setting_value->>'smtpHost', ''), 'smtp.gmail.com'),
        COALESCE(NULLIF(pref_row.setting_value->>'smtpPort', '')::INTEGER, 587),
        COALESCE(pref_row.setting_value->>'smtpUser', ''),
        COALESCE(pref_row.setting_value->>'smtpPass', ''),
        COALESCE(NULLIF(pref_row.setting_value->>'smtpSenderName', ''), 'TravelOps System'),
        'Migration',
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        smtp_host = COALESCE(NULLIF(EXCLUDED.smtp_host, ''), public.travelops_email_secrets.smtp_host),
        smtp_port = COALESCE(EXCLUDED.smtp_port, public.travelops_email_secrets.smtp_port),
        smtp_user = COALESCE(NULLIF(EXCLUDED.smtp_user, ''), public.travelops_email_secrets.smtp_user),
        smtp_pass = CASE
          WHEN COALESCE(EXCLUDED.smtp_pass, '') <> '' THEN EXCLUDED.smtp_pass
          ELSE public.travelops_email_secrets.smtp_pass
        END,
        smtp_sender_name = COALESCE(NULLIF(EXCLUDED.smtp_sender_name, ''), public.travelops_email_secrets.smtp_sender_name),
        updated_at = NOW();

      UPDATE public.travelops_settings
      SET setting_value = setting_value - 'smtpPass',
          updated_at = NOW()
      WHERE setting_key = 'global_preferences'
        AND setting_value ? 'smtpPass';
    END IF;
  END IF;
END $$;

-- 2. Admin role check helper (SECURITY DEFINER avoids infinite recursion on travelops_users RLS)
CREATE OR REPLACE FUNCTION public.is_travelops_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.travelops_users u
    WHERE (
      u.id::text = (SELECT auth.uid())::text
      OR LOWER(u.email) = LOWER(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
    )
      AND u.role = 'Admin'
      AND u.status = 'Active'
      AND COALESCE(u.is_locked, false) = false
  );
$$;

REVOKE ALL ON FUNCTION public.is_travelops_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_travelops_admin() TO authenticated, service_role;

-- 3. Prevent non-admin users from self-escalating role / status / is_locked on travelops_users
CREATE OR REPLACE FUNCTION public.prevent_non_admin_user_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NULL OR public.is_travelops_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
    OR NEW.status IS DISTINCT FROM OLD.status
    OR COALESCE(NEW.is_locked, false) IS DISTINCT FROM COALESCE(OLD.is_locked, false)
  THEN
    RAISE EXCEPTION 'Forbidden: Only administrators can modify role, status, or lock state.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_non_admin_user_escalation ON public.travelops_users;
CREATE TRIGGER trg_prevent_non_admin_user_escalation
  BEFORE UPDATE ON public.travelops_users
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_non_admin_user_escalation();

-- 4. Revoke overly permissive anon grants on all tables and default privileges
DO $$
DECLARE
  tbl RECORD;
BEGIN
  FOR tbl IN
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
  LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon;', tbl.table_name);
    IF tbl.table_name IN (
      'travelops_dest_countries',
      'travelops_dest_cities',
      'travelops_dest_objects',
      'travelops_tour_routes',
      'travelops_cruise_guides'
    ) THEN
      EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon;', tbl.table_name);
    END IF;
  END LOOP;
END $$;

ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;

-- 5. Tighten policies on sensitive tables
-- travelops_settings: authenticated read only (never anon, never smtp_secrets), Admin write (or sales_targets_last_update)
DROP POLICY IF EXISTS "Allow public read access to settings" ON public.travelops_settings;
DROP POLICY IF EXISTS "Allow authenticated full access to settings" ON public.travelops_settings;
DROP POLICY IF EXISTS "Allow authenticated read settings" ON public.travelops_settings;
DROP POLICY IF EXISTS "Allow admin write settings" ON public.travelops_settings;

CREATE POLICY "Allow authenticated read settings"
  ON public.travelops_settings
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) IS NOT NULL AND setting_key <> 'smtp_secrets');

CREATE POLICY "Allow admin write settings"
  ON public.travelops_settings
  FOR ALL
  TO authenticated
  USING (public.is_travelops_admin() OR setting_key = 'sales_targets_last_update')
  WITH CHECK (public.is_travelops_admin() OR setting_key = 'sales_targets_last_update');

-- travelops_users: authenticated can read directory; Admin creates/deletes/updates any, user can update own non-privileged fields
DROP POLICY IF EXISTS "Allow authenticated full access to users" ON public.travelops_users;
DROP POLICY IF EXISTS "Allow authenticated read users" ON public.travelops_users;
DROP POLICY IF EXISTS "Allow admin insert users" ON public.travelops_users;
DROP POLICY IF EXISTS "Allow admin or self update users" ON public.travelops_users;
DROP POLICY IF EXISTS "Allow admin delete users" ON public.travelops_users;

CREATE POLICY "Allow authenticated read users"
  ON public.travelops_users
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "Allow admin insert users"
  ON public.travelops_users
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_travelops_admin());

CREATE POLICY "Allow admin or self update users"
  ON public.travelops_users
  FOR UPDATE
  TO authenticated
  USING (
    public.is_travelops_admin()
    OR id::text = (SELECT auth.uid())::text
    OR LOWER(email) = LOWER(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  )
  WITH CHECK (
    public.is_travelops_admin()
    OR id::text = (SELECT auth.uid())::text
    OR LOWER(email) = LOWER(COALESCE((SELECT auth.jwt() ->> 'email'), ''))
  );

CREATE POLICY "Allow admin delete users"
  ON public.travelops_users
  FOR DELETE
  TO authenticated
  USING (public.is_travelops_admin());

-- user_sessions: strictly scoped to session owner or Admin + scrub raw JWT tokens already persisted
UPDATE public.user_sessions
SET session_token = 'redacted'
WHERE session_token IS NOT NULL
  AND session_token <> ''
  AND session_token NOT LIKE 'sha256:%';

DROP POLICY IF EXISTS "Allow authenticated full access to user_sessions" ON public.user_sessions;
DROP POLICY IF EXISTS "Allow owner or admin access to user_sessions" ON public.user_sessions;

CREATE POLICY "Allow owner or admin access to user_sessions"
  ON public.user_sessions
  FOR ALL
  TO authenticated
  USING (user_id::text = (SELECT auth.uid())::text OR public.is_travelops_admin())
  WITH CHECK (user_id::text = (SELECT auth.uid())::text OR public.is_travelops_admin());

-- travelops_logs: authenticated read/append, Admin delete (purge) only
DROP POLICY IF EXISTS "Allow authenticated full access to logs" ON public.travelops_logs;
DROP POLICY IF EXISTS "Allow authenticated read logs" ON public.travelops_logs;
DROP POLICY IF EXISTS "Allow authenticated insert logs" ON public.travelops_logs;
DROP POLICY IF EXISTS "Allow admin delete logs" ON public.travelops_logs;

CREATE POLICY "Allow authenticated read logs"
  ON public.travelops_logs
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "Allow authenticated insert logs"
  ON public.travelops_logs
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "Allow admin delete logs"
  ON public.travelops_logs
  FOR DELETE
  TO authenticated
  USING (public.is_travelops_admin());

-- travelops_reservation_audits: replace broad true check with auth.uid() guard
DROP POLICY IF EXISTS "Allow authenticated full access to travelops_reservation_audits" ON public.travelops_reservation_audits;
CREATE POLICY "Allow authenticated full access to travelops_reservation_audits"
  ON public.travelops_reservation_audits
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) IS NOT NULL)
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);
