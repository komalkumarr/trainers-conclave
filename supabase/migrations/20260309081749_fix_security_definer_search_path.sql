/*
  # Fix SECURITY DEFINER Functions and Recreate Super Admin

  ## Summary
  This migration fixes two critical issues:

  1. SECURITY DEFINER Functions Missing search_path
     - `handle_new_user` and `handle_new_profile` are SECURITY DEFINER functions
       that run in a restricted context when called by GoTrue (Supabase Auth).
     - Without `SET search_path = public`, GoTrue cannot resolve the `public` schema
       tables, causing the "Database error querying schema" HTTP 500 error on login.
     - Fix: Recreate both functions with `SET search_path = public`.

  2. Super Admin User Recreation
     - The existing admin user is deleted (cascades to profiles via FK).
     - A new admin user is inserted with proper GoTrue-compatible fields.
     - Credentials: superadmin@trainersconclave.com / priority1@#
*/

-- 1. Fix handle_new_user - add SET search_path
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'trainer')
  );
  RETURN NEW;
END;
$$;

-- 2. Fix handle_new_profile - add SET search_path
CREATE OR REPLACE FUNCTION public.handle_new_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role = 'trainer' THEN
    INSERT INTO public.trainer_profiles (user_id) VALUES (NEW.id);
  ELSIF NEW.role = 'corporate' THEN
    INSERT INTO public.corporate_profiles (user_id) VALUES (NEW.id);
  ELSIF NEW.role = 'vendor' THEN
    INSERT INTO public.vendor_profiles (user_id) VALUES (NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

-- 3. Delete existing broken admin user (cascades to public.profiles via FK)
DELETE FROM auth.identities
WHERE user_id IN (
  SELECT id FROM auth.users WHERE email = 'superadmin@trainersconclave.com'
);

DELETE FROM auth.users WHERE email = 'superadmin@trainersconclave.com';

-- 4. Recreate admin user with proper GoTrue-compatible structure
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  created_at,
  updated_at,
  phone,
  phone_change,
  phone_change_token,
  email_change_token_current,
  email_change_confirm_status,
  is_sso_user,
  is_anonymous
)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'superadmin@trainersconclave.com',
  extensions.crypt('priority1@#', extensions.gen_salt('bf')),
  now(),
  '',
  '',
  NULL,
  '',
  '{"provider": "email", "providers": ["email"]}',
  '{"role": "admin", "full_name": "Super Admin"}',
  false,
  now(),
  now(),
  NULL,
  '',
  '',
  '',
  0,
  false,
  false
);

-- 5. Create the identity record for the new user
INSERT INTO auth.identities (
  id,
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
)
SELECT
  gen_random_uuid(),
  u.id::text,
  u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email),
  'email',
  now(),
  now(),
  now()
FROM auth.users u
WHERE u.email = 'superadmin@trainersconclave.com';

-- 6. Update the profile role to admin (trigger inserts with default 'trainer' check, 
--    but raw_user_meta_data has role=admin so handle_new_user sets it correctly)
--    Verify and correct just in case:
UPDATE public.profiles
SET role = 'admin'
WHERE id = (SELECT id FROM auth.users WHERE email = 'superadmin@trainersconclave.com');
