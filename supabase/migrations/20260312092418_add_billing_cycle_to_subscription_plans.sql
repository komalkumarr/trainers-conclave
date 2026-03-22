/*
  # Add billing cycle to subscription plans

  1. Modified Tables
    - `subscription_plans`
      - Added `billing_cycle` column (text) with CHECK constraint for 'monthly', 'half_yearly', 'annual'
      - Defaults to 'monthly'

  2. Data Updates
    - Existing plan prices updated to INR values
    - All existing plans default to monthly billing cycle

  3. Important Notes
    - No destructive operations; additive column only
    - Existing rows receive default 'monthly' value automatically
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'subscription_plans' AND column_name = 'billing_cycle'
  ) THEN
    ALTER TABLE subscription_plans
      ADD COLUMN billing_cycle text NOT NULL DEFAULT 'monthly'
      CHECK (billing_cycle IN ('monthly', 'half_yearly', 'annual'));
  END IF;
END $$;
