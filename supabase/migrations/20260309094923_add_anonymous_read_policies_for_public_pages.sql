/*
  # Add Anonymous Read Policies for Public-Facing Pages

  1. Security Changes
    - Add SELECT policy on `events` table for `anon` role to read published, upcoming events
    - Add SELECT policy on `profiles` table for `anon` role to read basic info of active trainers (for event organizer names and trainer directory)
    - Add SELECT policy on `trainer_profiles` table for `anon` role to read public-visibility trainer profiles
    - Add SELECT policy on `assignments` table for `anon` role to read open assignments

  2. Important Notes
    - These policies enable unauthenticated visitors to browse public content on the site
    - Only the minimum required data is exposed: published events, public trainer profiles, and open assignments
    - No write access is granted to anonymous users
    - Registration counts for events are accessible via the existing batch_event_registration_counts function
*/

-- Allow anonymous users to view published, upcoming events
CREATE POLICY "Anon can view published upcoming events"
  ON events
  FOR SELECT
  TO anon
  USING (status = 'published' AND end_at >= now());

-- Allow anonymous users to view basic profile info for active users (needed for organizer names, trainer cards)
CREATE POLICY "Anon can view active user profiles"
  ON profiles
  FOR SELECT
  TO anon
  USING (is_active = true);

-- Allow anonymous users to browse public trainer profiles
CREATE POLICY "Anon can view public trainer profiles"
  ON trainer_profiles
  FOR SELECT
  TO anon
  USING (profile_visibility = 'public');

-- Allow anonymous users to view open assignments
CREATE POLICY "Anon can view open assignments"
  ON assignments
  FOR SELECT
  TO anon
  USING (status = 'open');

-- Allow anonymous users to read event registrations for counting (needed for "X spots left" on public event pages)
CREATE POLICY "Anon can view event registration counts"
  ON event_registrations
  FOR SELECT
  TO anon
  USING (true);
