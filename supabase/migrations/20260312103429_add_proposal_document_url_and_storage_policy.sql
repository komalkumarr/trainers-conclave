/*
  # Add proposal document support to applications

  1. Modified Tables
    - `applications`
      - Added `proposal_document_url` (text, default '') to store the file path
        of an optional proposal document uploaded by trainers

  2. Security Changes
    - Added a storage SELECT policy on the `resumes` bucket so corporate users
      who own an assignment can download proposal documents uploaded by trainers
      who applied to that assignment

  3. Notes
    - Proposal documents are stored in the existing `resumes` private bucket
    - File path convention: `{trainer_id}/proposal_{assignment_id}.{ext}`
    - Trainers can already upload/manage files in their own folder via existing policies
    - This migration only adds the cross-user read access for corporate reviewers
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'applications' AND column_name = 'proposal_document_url'
  ) THEN
    ALTER TABLE applications ADD COLUMN proposal_document_url text NOT NULL DEFAULT '';
  END IF;
END $$;

CREATE POLICY "Corporate owners can view proposal documents"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND EXISTS (
      SELECT 1
      FROM applications a
      JOIN assignments asgn ON asgn.id = a.assignment_id
      WHERE a.proposal_document_url = name
        AND asgn.created_by = auth.uid()
    )
  );
