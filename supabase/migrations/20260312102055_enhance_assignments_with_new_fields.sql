/*
  # Enhance assignments table with additional fields

  1. Modified Tables
    - `assignments`
      - `training_objectives` (text, default '') - Rich HTML field for training objectives
      - `remarks` (text, default '') - Rich HTML field for additional remarks / special requirements
      - `delivery_mode` (text, default '') - Assignment delivery mode: Onsite / Offsite / Hybrid / Virtual
      - `required_experience_years` (integer, default 0) - Minimum trainer experience in years
      - `estimated_training_hours` (integer, default 0) - Total estimated training hours
      - `audience_type` (text, default '') - Target audience type (e.g., Managers, Engineers)
      - `audience_level` (text, default '') - Audience level: Beginner / Intermediate / Advanced
      - `number_of_participants` (integer, default 0) - Total number of trainees

  2. Important Notes
    - All new columns have sensible defaults so existing assignments remain valid
    - No destructive operations; only additive changes
    - No RLS changes needed as existing policies cover all columns on the assignments table
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'assignments' AND column_name = 'training_objectives'
  ) THEN
    ALTER TABLE assignments ADD COLUMN training_objectives text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'assignments' AND column_name = 'remarks'
  ) THEN
    ALTER TABLE assignments ADD COLUMN remarks text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'assignments' AND column_name = 'delivery_mode'
  ) THEN
    ALTER TABLE assignments ADD COLUMN delivery_mode text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'assignments' AND column_name = 'required_experience_years'
  ) THEN
    ALTER TABLE assignments ADD COLUMN required_experience_years integer NOT NULL DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'assignments' AND column_name = 'estimated_training_hours'
  ) THEN
    ALTER TABLE assignments ADD COLUMN estimated_training_hours integer NOT NULL DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'assignments' AND column_name = 'audience_type'
  ) THEN
    ALTER TABLE assignments ADD COLUMN audience_type text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'assignments' AND column_name = 'audience_level'
  ) THEN
    ALTER TABLE assignments ADD COLUMN audience_level text NOT NULL DEFAULT '';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'assignments' AND column_name = 'number_of_participants'
  ) THEN
    ALTER TABLE assignments ADD COLUMN number_of_participants integer NOT NULL DEFAULT 0;
  END IF;
END $$;