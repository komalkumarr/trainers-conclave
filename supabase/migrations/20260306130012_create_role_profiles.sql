/*
  # Create role-specific profile tables

  1. New Tables
    - `trainer_profiles`
      - `user_id` (uuid, primary key, references profiles)
      - `headline` (text, default '')
      - `bio` (text, default '')
      - `expertise` (text array, default empty)
      - `years_experience` (integer, default 0)
      - `certifications` (text array, default empty)
      - `linkedin_url` (text, default '')
      - `hourly_rate` (numeric, nullable)
      - `location` (text, default '')
      - `is_verified` (boolean, default false)
      - `verification_status` (text, default 'unverified')
      - `profile_visibility` (text, default 'public')
      - `created_at` / `updated_at` timestamps

    - `corporate_profiles`
      - `user_id` (uuid, primary key, references profiles)
      - `company_name` (text, default '')
      - `industry` (text, default '')
      - `company_size` (text, default '')
      - `website` (text, default '')
      - `logo_url` (text, nullable)
      - `description` (text, default '')
      - `created_at` / `updated_at` timestamps

    - `vendor_profiles`
      - `user_id` (uuid, primary key, references profiles)
      - `company_name` (text, default '')
      - `services` (text array, default empty)
      - `website` (text, default '')
      - `logo_url` (text, nullable)
      - `description` (text, default '')
      - `created_at` / `updated_at` timestamps

  2. Security
    - RLS enabled on all tables
    - Users can read and update their own role-specific profiles
    - Users can insert their own role-specific profiles

  3. Notes
    - Role-specific profiles are auto-created by a trigger on the profiles table
    - Each user gets exactly one role-specific profile matching their chosen role
*/

-- Trainer profiles
CREATE TABLE IF NOT EXISTS trainer_profiles (
  user_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  headline text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  expertise text[] NOT NULL DEFAULT '{}',
  years_experience integer NOT NULL DEFAULT 0,
  certifications text[] NOT NULL DEFAULT '{}',
  linkedin_url text NOT NULL DEFAULT '',
  hourly_rate numeric,
  location text NOT NULL DEFAULT '',
  is_verified boolean NOT NULL DEFAULT false,
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')),
  profile_visibility text NOT NULL DEFAULT 'public' CHECK (profile_visibility IN ('public', 'private', 'connections_only')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE trainer_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Trainers can read own profile"
  ON trainer_profiles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Trainers can insert own profile"
  ON trainer_profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Trainers can update own profile"
  ON trainer_profiles FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER set_trainer_profiles_updated_at
  BEFORE UPDATE ON trainer_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Corporate profiles
CREATE TABLE IF NOT EXISTS corporate_profiles (
  user_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  company_name text NOT NULL DEFAULT '',
  industry text NOT NULL DEFAULT '',
  company_size text NOT NULL DEFAULT '',
  website text NOT NULL DEFAULT '',
  logo_url text,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE corporate_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Corporates can read own profile"
  ON corporate_profiles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Corporates can insert own profile"
  ON corporate_profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Corporates can update own profile"
  ON corporate_profiles FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER set_corporate_profiles_updated_at
  BEFORE UPDATE ON corporate_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Vendor profiles
CREATE TABLE IF NOT EXISTS vendor_profiles (
  user_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  company_name text NOT NULL DEFAULT '',
  services text[] NOT NULL DEFAULT '{}',
  website text NOT NULL DEFAULT '',
  logo_url text,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE vendor_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Vendors can read own profile"
  ON vendor_profiles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Vendors can insert own profile"
  ON vendor_profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Vendors can update own profile"
  ON vendor_profiles FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER set_vendor_profiles_updated_at
  BEFORE UPDATE ON vendor_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create role-specific profile when a profile is created
CREATE OR REPLACE FUNCTION public.handle_new_profile()
RETURNS trigger AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_created
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_profile();
