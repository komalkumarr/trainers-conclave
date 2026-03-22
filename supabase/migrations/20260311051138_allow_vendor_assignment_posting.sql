/*
  # Allow vendors to post assignments

  1. Changes
    - Update RLS insert policy on `assignments` table to allow both corporate AND vendor roles to create assignments
    - Update RLS update policy on `assignments` table to allow both corporate AND vendor roles to update their own assignments
    - Update RLS delete policy on `assignments` table to allow both corporate AND vendor roles to delete their own assignments

  2. Security
    - Only authenticated users with corporate or vendor roles can create assignments
    - Users can only update/delete their own assignments
*/

DO $$
BEGIN
  DROP POLICY IF EXISTS "Corporates can insert assignments" ON public.assignments;
  DROP POLICY IF EXISTS "Corporates can update own assignments" ON public.assignments;
  DROP POLICY IF EXISTS "Corporates can delete own assignments" ON public.assignments;
END $$;

CREATE POLICY "Corporates and vendors can insert assignments"
  ON public.assignments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = created_by
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('corporate', 'vendor')
    )
  );

CREATE POLICY "Corporates and vendors can update own assignments"
  ON public.assignments
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = created_by
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('corporate', 'vendor')
    )
  )
  WITH CHECK (
    auth.uid() = created_by
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('corporate', 'vendor')
    )
  );

CREATE POLICY "Corporates and vendors can delete own assignments"
  ON public.assignments
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() = created_by
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('corporate', 'vendor')
    )
  );
