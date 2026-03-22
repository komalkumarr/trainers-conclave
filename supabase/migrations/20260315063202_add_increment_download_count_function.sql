/*
  # Add increment_download_count RPC function

  ## Summary
  Creates a safe atomic increment function for marketplace product download counts.

  ## New Functions
  - `increment_download_count(product_id uuid)` — atomically increments the download_count
    column on marketplace_products for the given product. Uses UPDATE so it's safe for
    concurrent calls and does not require a separate read.

  ## Notes
  - SECURITY DEFINER with explicit search_path to prevent search-path injection
  - Any authenticated user can call this (triggers on a successful purchase)
*/

CREATE OR REPLACE FUNCTION increment_download_count(product_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE marketplace_products
  SET download_count = download_count + 1
  WHERE id = product_id;
$$;
