/*
  # Phase 3: Marketplace, Awards, Platform Settings & Paid Events

  1. New Tables
    - `platform_settings` - Admin-configurable key/value settings (commission rate, etc.)
    - `marketplace_categories` - Product categories for the marketplace
    - `marketplace_products` - Products listed by trainers/vendors/admin
    - `marketplace_orders` - Purchase records with commission calculation
    - `awards` - Platform awards assigned by admin to users

  2. Modified Tables
    - `events` - Add `is_paid` boolean and `ticket_price` numeric columns
    - `event_registrations` - Add `payment_reference` column for future gateway

  3. Security
    - RLS enabled on all new tables
    - Sellers can manage their own products
    - Buyers can see active products and their own orders
    - Awards are visible publicly when marked public
    - Admins have full access via JWT role check
*/

-- ─────────────────────────────────────────────
-- PLATFORM SETTINGS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS platform_settings (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read platform settings"
  ON platform_settings FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admins can insert platform settings"
  ON platform_settings FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admins can update platform settings"
  ON platform_settings FOR UPDATE
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Seed default settings
INSERT INTO platform_settings (key, value) VALUES
  ('marketplace_commission_rate', '10'),
  ('platform_name', 'Trainers Conclave'),
  ('contact_email', 'admin@trainersconclave.com'),
  ('maintenance_mode', 'false')
ON CONFLICT (key) DO NOTHING;

-- ─────────────────────────────────────────────
-- MARKETPLACE CATEGORIES
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS marketplace_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  description text DEFAULT '',
  icon text DEFAULT 'BookOpen',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE marketplace_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view marketplace categories"
  ON marketplace_categories FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can insert marketplace categories"
  ON marketplace_categories FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admins can update marketplace categories"
  ON marketplace_categories FOR UPDATE
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Seed default categories
INSERT INTO marketplace_categories (name, slug, description, icon) VALUES
  ('Courses', 'courses', 'Online and offline training courses', 'BookOpen'),
  ('Workshops', 'workshops', 'Interactive workshop sessions', 'Users'),
  ('Digital Products', 'digital-products', 'E-books, templates, and downloadable resources', 'Download'),
  ('Training Materials', 'training-materials', 'Slide decks, workbooks, and facilitator guides', 'FileText'),
  ('Coaching Programs', 'coaching-programs', 'One-on-one and group coaching packages', 'Award')
ON CONFLICT (slug) DO NOTHING;

-- ─────────────────────────────────────────────
-- MARKETPLACE PRODUCTS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS marketplace_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  category_id uuid REFERENCES marketplace_categories(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  product_type text NOT NULL CHECK (product_type IN ('course', 'workshop', 'digital', 'material', 'coaching')),
  price numeric NOT NULL DEFAULT 0 CHECK (price >= 0),
  thumbnail_url text,
  file_url text,
  tags text[] DEFAULT '{}',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'archived')),
  download_count integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE marketplace_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active marketplace products"
  ON marketplace_products FOR SELECT
  TO anon, authenticated
  USING (status = 'active');

CREATE POLICY "Sellers can view own products"
  ON marketplace_products FOR SELECT
  TO authenticated
  USING (seller_id = auth.uid());

CREATE POLICY "Sellers can insert products"
  ON marketplace_products FOR INSERT
  TO authenticated
  WITH CHECK (seller_id = auth.uid());

CREATE POLICY "Sellers can update own products"
  ON marketplace_products FOR UPDATE
  TO authenticated
  USING (seller_id = auth.uid())
  WITH CHECK (seller_id = auth.uid());

CREATE POLICY "Sellers can delete own products"
  ON marketplace_products FOR DELETE
  TO authenticated
  USING (seller_id = auth.uid());

-- ─────────────────────────────────────────────
-- MARKETPLACE ORDERS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS marketplace_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES marketplace_products(id) ON DELETE CASCADE,
  amount numeric NOT NULL DEFAULT 0,
  commission_rate numeric NOT NULL DEFAULT 10,
  commission_amount numeric NOT NULL DEFAULT 0,
  seller_payout numeric GENERATED ALWAYS AS (amount - commission_amount) STORED,
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'refunded')),
  payment_reference text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE marketplace_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Buyers can view own orders"
  ON marketplace_orders FOR SELECT
  TO authenticated
  USING (buyer_id = auth.uid());

CREATE POLICY "Sellers can view orders for their products"
  ON marketplace_orders FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM marketplace_products
      WHERE marketplace_products.id = marketplace_orders.product_id
      AND marketplace_products.seller_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated users can insert orders"
  ON marketplace_orders FOR INSERT
  TO authenticated
  WITH CHECK (buyer_id = auth.uid());

-- Function to auto-calculate commission on order insert
CREATE OR REPLACE FUNCTION calculate_order_commission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  commission_pct numeric;
BEGIN
  SELECT COALESCE(value::numeric, 10) INTO commission_pct
  FROM platform_settings
  WHERE key = 'marketplace_commission_rate';
  
  NEW.commission_rate := commission_pct;
  NEW.commission_amount := ROUND((NEW.amount * commission_pct / 100), 2);
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_order_commission
  BEFORE INSERT ON marketplace_orders
  FOR EACH ROW EXECUTE FUNCTION calculate_order_commission();

-- ─────────────────────────────────────────────
-- AWARDS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS awards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  icon text DEFAULT 'Award',
  awarded_to uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  awarded_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  is_public boolean NOT NULL DEFAULT true,
  awarded_at timestamptz DEFAULT now()
);

ALTER TABLE awards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view public awards"
  ON awards FOR SELECT
  TO anon, authenticated
  USING (is_public = true);

CREATE POLICY "Award recipients can view own private awards"
  ON awards FOR SELECT
  TO authenticated
  USING (awarded_to = auth.uid());

CREATE POLICY "Admins can insert awards"
  ON awards FOR INSERT
  TO authenticated
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admins can update awards"
  ON awards FOR UPDATE
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admins can delete awards"
  ON awards FOR DELETE
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ─────────────────────────────────────────────
-- PAID EVENTS - extend existing events table
-- ─────────────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'events' AND column_name = 'is_paid'
  ) THEN
    ALTER TABLE events ADD COLUMN is_paid boolean NOT NULL DEFAULT false;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'events' AND column_name = 'ticket_price'
  ) THEN
    ALTER TABLE events ADD COLUMN ticket_price numeric DEFAULT 0;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'event_registrations' AND column_name = 'payment_reference'
  ) THEN
    ALTER TABLE event_registrations ADD COLUMN payment_reference text;
  END IF;
END $$;

-- ─────────────────────────────────────────────
-- USER PREFERENCES (for account settings)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_preferences (
  user_id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  email_notifications boolean NOT NULL DEFAULT true,
  connection_notifications boolean NOT NULL DEFAULT true,
  message_notifications boolean NOT NULL DEFAULT true,
  assignment_notifications boolean NOT NULL DEFAULT true,
  event_notifications boolean NOT NULL DEFAULT true,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own preferences"
  ON user_preferences FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own preferences"
  ON user_preferences FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own preferences"
  ON user_preferences FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ─────────────────────────────────────────────
-- INDEXES for performance
-- ─────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_marketplace_products_seller ON marketplace_products(seller_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_products_category ON marketplace_products(category_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_products_status ON marketplace_products(status);
CREATE INDEX IF NOT EXISTS idx_marketplace_orders_buyer ON marketplace_orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_orders_product ON marketplace_orders(product_id);
CREATE INDEX IF NOT EXISTS idx_awards_awarded_to ON awards(awarded_to);
