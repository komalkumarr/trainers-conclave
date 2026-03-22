/*
  # Enhance Trainer Profiles with New Fields, Portfolio Tables, and Storage Buckets

  1. Modified Tables
    - `trainer_profiles` - Added new columns:
      - `training_philosophy` (text) - Rich text content for training philosophy
      - `experience_summary` (text) - Rich text content for experience summary
      - `resume_url` (text, nullable) - Path to uploaded resume in storage
      - `personal_website` (text) - Personal website URL
      - `twitter_url` (text) - Twitter/X profile URL
      - `youtube_url` (text) - YouTube channel URL
      - `instagram_url` (text) - Instagram profile URL
      - `residing_city` (text) - City of residence
      - `residing_state` (text) - State of residence
      - `residing_country` (text) - Country of residence
      - `delivery_preferences` (text[]) - Preferred delivery locations array

  2. New Tables
    - `trainer_clients` - Client portfolio entries
      - `id` (uuid, primary key)
      - `user_id` (uuid, FK to profiles)
      - `client_name` (text, not null)
      - `website` (text)
      - `engagement_type` (text)
      - `year` (text, nullable)
    - `trainer_work_experience` - Non-training professional experience
      - `id` (uuid, primary key)
      - `user_id` (uuid, FK to profiles)
      - `company_name` (text, not null)
      - `role` (text)
      - `duration` (text)
      - `description` (text) - Supports rich text HTML
    - `trainer_assignments_delivered` - Past training assignments
      - `id` (uuid, primary key)
      - `user_id` (uuid, FK to profiles)
      - `client_organization` (text, not null)
      - `program_title` (text)
      - `topic_domain` (text)
      - `duration` (text)
      - `year` (text, nullable)
      - `feedback_outcome` (text)

  3. Security
    - RLS enabled on all new tables
    - Trainers can CRUD their own rows in all new tables
    - Authenticated users can read trainer portfolio data for public profiles
    - Anonymous users can read trainer portfolio data for public profiles

  4. Storage
    - `avatars` bucket created (public) for profile pictures
    - `resumes` bucket created (private) for resume files
    - Appropriate storage policies for upload, read, and delete

  5. Important Notes
    - Existing trainer_profiles data is preserved; all new columns have safe defaults
    - Uses IF NOT EXISTS guards throughout for idempotency
    - Storage buckets use Supabase storage admin API via SQL
*/

-- Add new columns to trainer_profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainer_profiles' AND column_name = 'training_philosophy'
  ) THEN
    ALTER TABLE trainer_profiles ADD COLUMN training_philosophy text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainer_profiles' AND column_name = 'experience_summary'
  ) THEN
    ALTER TABLE trainer_profiles ADD COLUMN experience_summary text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainer_profiles' AND column_name = 'resume_url'
  ) THEN
    ALTER TABLE trainer_profiles ADD COLUMN resume_url text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainer_profiles' AND column_name = 'personal_website'
  ) THEN
    ALTER TABLE trainer_profiles ADD COLUMN personal_website text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainer_profiles' AND column_name = 'twitter_url'
  ) THEN
    ALTER TABLE trainer_profiles ADD COLUMN twitter_url text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainer_profiles' AND column_name = 'youtube_url'
  ) THEN
    ALTER TABLE trainer_profiles ADD COLUMN youtube_url text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainer_profiles' AND column_name = 'instagram_url'
  ) THEN
    ALTER TABLE trainer_profiles ADD COLUMN instagram_url text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainer_profiles' AND column_name = 'residing_city'
  ) THEN
    ALTER TABLE trainer_profiles ADD COLUMN residing_city text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainer_profiles' AND column_name = 'residing_state'
  ) THEN
    ALTER TABLE trainer_profiles ADD COLUMN residing_state text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainer_profiles' AND column_name = 'residing_country'
  ) THEN
    ALTER TABLE trainer_profiles ADD COLUMN residing_country text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trainer_profiles' AND column_name = 'delivery_preferences'
  ) THEN
    ALTER TABLE trainer_profiles ADD COLUMN delivery_preferences text[] NOT NULL DEFAULT '{}';
  END IF;
END $$;

-- Create trainer_clients table
CREATE TABLE IF NOT EXISTS trainer_clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  client_name text NOT NULL,
  website text NOT NULL DEFAULT '',
  engagement_type text NOT NULL DEFAULT '',
  year text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE trainer_clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Trainers can read own clients"
  ON trainer_clients FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Trainers can insert own clients"
  ON trainer_clients FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Trainers can update own clients"
  ON trainer_clients FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Trainers can delete own clients"
  ON trainer_clients FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Create trainer_work_experience table
CREATE TABLE IF NOT EXISTS trainer_work_experience (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  role text NOT NULL DEFAULT '',
  duration text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE trainer_work_experience ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Trainers can read own work experience"
  ON trainer_work_experience FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Trainers can insert own work experience"
  ON trainer_work_experience FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Trainers can update own work experience"
  ON trainer_work_experience FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Trainers can delete own work experience"
  ON trainer_work_experience FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Create trainer_assignments_delivered table
CREATE TABLE IF NOT EXISTS trainer_assignments_delivered (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  client_organization text NOT NULL,
  program_title text NOT NULL DEFAULT '',
  topic_domain text NOT NULL DEFAULT '',
  duration text NOT NULL DEFAULT '',
  year text,
  feedback_outcome text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE trainer_assignments_delivered ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Trainers can read own delivered assignments"
  ON trainer_assignments_delivered FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Trainers can insert own delivered assignments"
  ON trainer_assignments_delivered FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Trainers can update own delivered assignments"
  ON trainer_assignments_delivered FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Trainers can delete own delivered assignments"
  ON trainer_assignments_delivered FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Authenticated users can view trainer portfolio data for public trainer profiles
CREATE POLICY "Authenticated can view trainer clients for public profiles"
  ON trainer_clients FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM trainer_profiles tp
      WHERE tp.user_id = trainer_clients.user_id
      AND (tp.profile_visibility = 'public' OR tp.user_id = auth.uid())
    )
  );

CREATE POLICY "Authenticated can view trainer work experience for public profiles"
  ON trainer_work_experience FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM trainer_profiles tp
      WHERE tp.user_id = trainer_work_experience.user_id
      AND (tp.profile_visibility = 'public' OR tp.user_id = auth.uid())
    )
  );

CREATE POLICY "Authenticated can view trainer delivered assignments for public profiles"
  ON trainer_assignments_delivered FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM trainer_profiles tp
      WHERE tp.user_id = trainer_assignments_delivered.user_id
      AND (tp.profile_visibility = 'public' OR tp.user_id = auth.uid())
    )
  );

-- Anonymous read policies for public-facing trainer portfolio data
CREATE POLICY "Anon can view trainer clients for public profiles"
  ON trainer_clients FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM trainer_profiles tp
      WHERE tp.user_id = trainer_clients.user_id
      AND tp.profile_visibility = 'public'
    )
  );

CREATE POLICY "Anon can view trainer work experience for public profiles"
  ON trainer_work_experience FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM trainer_profiles tp
      WHERE tp.user_id = trainer_work_experience.user_id
      AND tp.profile_visibility = 'public'
    )
  );

CREATE POLICY "Anon can view trainer delivered assignments for public profiles"
  ON trainer_assignments_delivered FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM trainer_profiles tp
      WHERE tp.user_id = trainer_assignments_delivered.user_id
      AND tp.profile_visibility = 'public'
    )
  );

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  2097152,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'resumes',
  'resumes',
  false,
  5242880,
  ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for avatars bucket
CREATE POLICY "Anyone can view avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Authenticated users can upload own avatar"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can update own avatar"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete own avatar"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Storage policies for resumes bucket
CREATE POLICY "Users can view own resume"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can upload own resume"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can update own resume"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete own resume"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
