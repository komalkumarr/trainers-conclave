/*
  # Add trainer browsing policies

  1. Security Changes
    - Add SELECT policy on `profiles` for authenticated users to view trainer profiles
    - Add SELECT policy on `trainer_profiles` for authenticated users to view public trainer profiles

  2. Notes
    - Corporates and vendors can browse trainer listings
    - Only trainers with profile_visibility = 'public' are visible to other users
    - Users can always see their own profiles (existing policies)
*/

CREATE POLICY "Authenticated users can view trainer profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    role = 'trainer' AND is_active = true
  );

CREATE POLICY "Authenticated users can browse public trainer details"
  ON trainer_profiles
  FOR SELECT
  TO authenticated
  USING (
    profile_visibility = 'public'
    OR auth.uid() = user_id
  );
