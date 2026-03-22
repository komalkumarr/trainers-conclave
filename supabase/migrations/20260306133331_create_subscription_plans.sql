/*
  # Create subscription_plans table with seed data

  1. New Tables
    - `subscription_plans`
      - `id` (uuid, primary key)
      - `name` (text) - Display name of the plan
      - `role_type` (text) - Which role this plan applies to (trainer, corporate, vendor, or 'all' for the free plan)
      - `price` (numeric) - Monthly price in USD
      - `features` (jsonb) - JSON object of feature flags and descriptions
      - `messaging_allowed` (boolean) - Whether the plan allows direct messaging
      - `assignment_limit` (integer) - Max assignments a user can post (-1 for unlimited)
      - `marketplace_access` (boolean) - Whether the plan grants marketplace access
      - `event_hosting` (boolean) - Whether the plan allows hosting events
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Seed Data
    - Free plan (all roles, $0)
    - Premium Trainer plan ($29/mo)
    - Corporate Premium plan ($99/mo)
    - Vendor Premium plan ($49/mo)

  3. Security
    - Enable RLS on `subscription_plans` table
    - All authenticated users can read plans
    - Only admin users can insert, update, or delete plans
*/

CREATE TABLE IF NOT EXISTS subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role_type text NOT NULL CHECK (role_type IN ('all', 'trainer', 'corporate', 'vendor')),
  price numeric NOT NULL DEFAULT 0,
  features jsonb NOT NULL DEFAULT '{}'::jsonb,
  messaging_allowed boolean NOT NULL DEFAULT false,
  assignment_limit integer NOT NULL DEFAULT 2,
  marketplace_access boolean NOT NULL DEFAULT false,
  event_hosting boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_subscription_plans_updated_at
  BEFORE UPDATE ON subscription_plans
  FOR EACH ROW
  EXECUTE FUNCTION handle_updated_at();

ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view subscription plans"
  ON subscription_plans
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert subscription plans"
  ON subscription_plans
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can update subscription plans"
  ON subscription_plans
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can delete subscription plans"
  ON subscription_plans
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

INSERT INTO subscription_plans (name, role_type, price, features, messaging_allowed, assignment_limit, marketplace_access, event_hosting)
VALUES
  (
    'Free',
    'all',
    0,
    '{"profile_visibility": true, "basic_search": true, "apply_to_assignments": true, "limited_posting": true}'::jsonb,
    false,
    2,
    false,
    false
  ),
  (
    'Premium Trainer',
    'trainer',
    29,
    '{"profile_visibility": true, "basic_search": true, "apply_to_assignments": true, "priority_applications": true, "verified_badge": true, "advanced_analytics": true, "unlimited_messaging": true}'::jsonb,
    true,
    -1,
    true,
    false
  ),
  (
    'Corporate Premium',
    'corporate',
    99,
    '{"profile_visibility": true, "basic_search": true, "unlimited_posting": true, "advanced_search": true, "priority_support": true, "analytics_dashboard": true, "unlimited_messaging": true, "bulk_invitations": true}'::jsonb,
    true,
    -1,
    true,
    true
  ),
  (
    'Vendor Premium',
    'vendor',
    49,
    '{"profile_visibility": true, "basic_search": true, "marketplace_listings": true, "featured_placement": true, "analytics_dashboard": true, "unlimited_messaging": true, "event_sponsorship": true}'::jsonb,
    true,
    0,
    true,
    true
  );
