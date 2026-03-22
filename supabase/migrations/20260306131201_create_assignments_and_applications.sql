/*
  # Create assignments and applications tables

  1. New Tables
    - `assignments`
      - `id` (uuid, primary key)
      - `created_by` (uuid, foreign key to profiles.id) - the corporate user who posted it
      - `title` (text) - assignment title
      - `description` (text) - detailed description
      - `location` (text) - city/region or "Remote"
      - `budget_min` (numeric) - minimum budget
      - `budget_max` (numeric) - maximum budget
      - `timeline_start` (date) - expected start date
      - `timeline_end` (date) - expected end date
      - `required_expertise` (text array) - skills/domains needed
      - `status` (text) - open, in_review, shortlisted, closed, paused
      - `auto_pause_at` (timestamptz) - optional auto-pause date
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `applications`
      - `id` (uuid, primary key)
      - `assignment_id` (uuid, foreign key to assignments.id)
      - `trainer_id` (uuid, foreign key to profiles.id) - applying trainer
      - `proposal_text` (text) - trainer's proposal
      - `status` (text) - pending, reviewed, shortlisted, accepted, rejected
      - `applied_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Indexes
    - assignments: created_by, status
    - applications: assignment_id, trainer_id, unique constraint on (assignment_id, trainer_id)

  3. Security
    - Enable RLS on both tables
    - Corporates can CRUD their own assignments
    - Authenticated users with trainer role can view open assignments
    - Trainers can insert applications and view their own
    - Corporates can view applications on their own assignments and update status
*/

-- Assignments table
CREATE TABLE IF NOT EXISTS assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  budget_min numeric NOT NULL DEFAULT 0,
  budget_max numeric NOT NULL DEFAULT 0,
  timeline_start date,
  timeline_end date,
  required_expertise text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'open',
  auto_pause_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_assignments_created_by ON assignments(created_by);
CREATE INDEX IF NOT EXISTS idx_assignments_status ON assignments(status);

ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;

-- Corporates can view their own assignments (any status)
CREATE POLICY "Corporates can view own assignments"
  ON assignments
  FOR SELECT
  TO authenticated
  USING (auth.uid() = created_by);

-- Trainers can view open assignments
CREATE POLICY "Trainers can view open assignments"
  ON assignments
  FOR SELECT
  TO authenticated
  USING (
    status = 'open'
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'trainer'
    )
  );

-- Corporates can insert assignments
CREATE POLICY "Corporates can create assignments"
  ON assignments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = created_by
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'corporate'
    )
  );

-- Corporates can update their own assignments
CREATE POLICY "Corporates can update own assignments"
  ON assignments
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

-- Corporates can delete their own assignments
CREATE POLICY "Corporates can delete own assignments"
  ON assignments
  FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION set_assignments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_assignments_updated_at
  BEFORE UPDATE ON assignments
  FOR EACH ROW
  EXECUTE FUNCTION set_assignments_updated_at();


-- Applications table
CREATE TABLE IF NOT EXISTS applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  trainer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  proposal_text text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  applied_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(assignment_id, trainer_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_assignment ON applications(assignment_id);
CREATE INDEX IF NOT EXISTS idx_applications_trainer ON applications(trainer_id);

ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

-- Trainers can view their own applications
CREATE POLICY "Trainers can view own applications"
  ON applications
  FOR SELECT
  TO authenticated
  USING (auth.uid() = trainer_id);

-- Corporates can view applications on their assignments
CREATE POLICY "Corporates can view applications on own assignments"
  ON applications
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM assignments
      WHERE assignments.id = applications.assignment_id
      AND assignments.created_by = auth.uid()
    )
  );

-- Trainers can submit applications
CREATE POLICY "Trainers can submit applications"
  ON applications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = trainer_id
    AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'trainer'
    )
  );

-- Corporates can update application status on their assignments
CREATE POLICY "Corporates can update applications on own assignments"
  ON applications
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM assignments
      WHERE assignments.id = applications.assignment_id
      AND assignments.created_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM assignments
      WHERE assignments.id = applications.assignment_id
      AND assignments.created_by = auth.uid()
    )
  );

-- Trainers can delete (withdraw) their own pending applications
CREATE POLICY "Trainers can withdraw own pending applications"
  ON applications
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() = trainer_id
    AND status = 'pending'
  );

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION set_applications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON applications
  FOR EACH ROW
  EXECUTE FUNCTION set_applications_updated_at();
