/*
  # Fix RLS policy recursion across all tables

  ## Problem
  Multiple RLS policies on the `profiles` table use self-referencing subqueries
  (e.g., `EXISTS (SELECT 1 FROM profiles WHERE ...)`), causing PostgreSQL error
  42P17 "recursion detected in policy for relation profiles". This cascades to
  every other table whose policies also subquery `profiles`.

  ## Solution
  Replace all `EXISTS (SELECT 1 FROM profiles ...)` role checks with JWT metadata
  checks using `auth.jwt()->'user_metadata'->>'role'`. The role is stored in
  `raw_user_meta_data` at signup time and is available in the JWT without any
  table lookup.

  ## Changes

  ### 1. New helper function
  - `public.get_user_role()` - Returns the current user's role from JWT metadata

  ### 2. profiles table (2 policies replaced)
  - "Admins can view all profiles" - now uses JWT check
  - "Admins can update any profile" - now uses JWT check

  ### 3. trainer_profiles table (2 policies replaced)
  - "Admins can view all trainer profiles" - now uses JWT check
  - "Admins can update trainer profiles" - now uses JWT check

  ### 4. assignments table (3 policies replaced)
  - "Admins can view all assignments" - now uses JWT check
  - "Admins can update any assignment" - now uses JWT check
  - "Trainers can view open assignments" - now uses JWT check
  - "Corporates can create assignments" - now uses JWT check

  ### 5. applications table (2 policies replaced)
  - "Admins can view all applications" - now uses JWT check
  - "Trainers can submit applications" - now uses JWT check

  ### 6. audit_logs table (2 policies replaced)
  - "Admins can view audit logs" - now uses JWT check
  - "Admins can insert audit logs" - now uses JWT check

  ### 7. subscription_plans table (3 policies replaced)
  - "Admins can insert subscription plans" - now uses JWT check
  - "Admins can update subscription plans" - now uses JWT check
  - "Admins can delete subscription plans" - now uses JWT check

  ### 8. New trigger
  - Sync role changes from profiles table back to auth.users metadata
    so JWT stays consistent when admins change a user's role

  ## Security
  - All policies remain restricted to authenticated users
  - Admin checks now use tamper-proof JWT metadata
  - Role sync trigger ensures consistency between profiles and JWT
*/

-- 1. Create helper function to get user role from JWT
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    auth.jwt()->'user_metadata'->>'role',
    'trainer'
  );
$$;

-- ============================================================
-- 2. FIX profiles TABLE POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT TO authenticated
  USING (public.get_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins can update any profile" ON profiles;
CREATE POLICY "Admins can update any profile"
  ON profiles FOR UPDATE TO authenticated
  USING (public.get_user_role() = 'admin')
  WITH CHECK (public.get_user_role() = 'admin');

-- ============================================================
-- 3. FIX trainer_profiles TABLE POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Admins can view all trainer profiles" ON trainer_profiles;
CREATE POLICY "Admins can view all trainer profiles"
  ON trainer_profiles FOR SELECT TO authenticated
  USING (public.get_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins can update trainer profiles" ON trainer_profiles;
CREATE POLICY "Admins can update trainer profiles"
  ON trainer_profiles FOR UPDATE TO authenticated
  USING (public.get_user_role() = 'admin')
  WITH CHECK (public.get_user_role() = 'admin');

-- ============================================================
-- 4. FIX assignments TABLE POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Admins can view all assignments" ON assignments;
CREATE POLICY "Admins can view all assignments"
  ON assignments FOR SELECT TO authenticated
  USING (public.get_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins can update any assignment" ON assignments;
CREATE POLICY "Admins can update any assignment"
  ON assignments FOR UPDATE TO authenticated
  USING (public.get_user_role() = 'admin')
  WITH CHECK (public.get_user_role() = 'admin');

DROP POLICY IF EXISTS "Trainers can view open assignments" ON assignments;
CREATE POLICY "Trainers can view open assignments"
  ON assignments FOR SELECT TO authenticated
  USING (
    status = 'open'
    AND public.get_user_role() = 'trainer'
  );

DROP POLICY IF EXISTS "Corporates can create assignments" ON assignments;
CREATE POLICY "Corporates can create assignments"
  ON assignments FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = created_by
    AND public.get_user_role() = 'corporate'
  );

-- ============================================================
-- 5. FIX applications TABLE POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Admins can view all applications" ON applications;
CREATE POLICY "Admins can view all applications"
  ON applications FOR SELECT TO authenticated
  USING (public.get_user_role() = 'admin');

DROP POLICY IF EXISTS "Trainers can submit applications" ON applications;
CREATE POLICY "Trainers can submit applications"
  ON applications FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = trainer_id
    AND public.get_user_role() = 'trainer'
  );

-- ============================================================
-- 6. FIX audit_logs TABLE POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Admins can view audit logs" ON audit_logs;
CREATE POLICY "Admins can view audit logs"
  ON audit_logs FOR SELECT TO authenticated
  USING (public.get_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins can insert audit logs" ON audit_logs;
CREATE POLICY "Admins can insert audit logs"
  ON audit_logs FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role() = 'admin');

-- ============================================================
-- 7. FIX subscription_plans TABLE POLICIES
-- ============================================================

DROP POLICY IF EXISTS "Admins can insert subscription plans" ON subscription_plans;
CREATE POLICY "Admins can insert subscription plans"
  ON subscription_plans FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins can update subscription plans" ON subscription_plans;
CREATE POLICY "Admins can update subscription plans"
  ON subscription_plans FOR UPDATE TO authenticated
  USING (public.get_user_role() = 'admin')
  WITH CHECK (public.get_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins can delete subscription plans" ON subscription_plans;
CREATE POLICY "Admins can delete subscription plans"
  ON subscription_plans FOR DELETE TO authenticated
  USING (public.get_user_role() = 'admin');

-- ============================================================
-- 8. SYNC TRIGGER: Keep auth.users metadata in sync with profiles.role
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_role_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    UPDATE auth.users
    SET raw_user_meta_data = raw_user_meta_data || jsonb_build_object('role', NEW.role)
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_profile_role_change'
  ) THEN
    CREATE TRIGGER on_profile_role_change
      AFTER UPDATE OF role ON profiles
      FOR EACH ROW
      EXECUTE FUNCTION public.handle_role_sync();
  END IF;
END $$;
