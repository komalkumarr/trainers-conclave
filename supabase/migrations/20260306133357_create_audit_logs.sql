/*
  # Create audit_logs table for admin action tracking

  1. New Tables
    - `audit_logs`
      - `id` (uuid, primary key)
      - `admin_id` (uuid, FK to profiles) - The admin who performed the action
      - `action` (text) - Type of action performed (e.g., 'role_change', 'verification_approve', 'assignment_pause')
      - `target_type` (text) - Entity type affected (e.g., 'user', 'assignment', 'subscription', 'verification')
      - `target_id` (uuid) - ID of the affected entity
      - `details` (jsonb) - Additional context about the action
      - `created_at` (timestamptz) - When the action occurred

  2. Security
    - Enable RLS on `audit_logs` table
    - Only admin users can read audit logs
    - Only admin users can insert audit logs
    - No update or delete allowed (append-only log)

  3. Important Notes
    - This table is append-only for accountability
    - No update or delete policies are created intentionally
*/

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES profiles(id),
  action text NOT NULL,
  target_type text NOT NULL CHECK (target_type IN ('user', 'assignment', 'subscription', 'verification', 'plan')),
  target_id uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_admin_id ON audit_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view audit logs"
  ON audit_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can insert audit logs"
  ON audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
