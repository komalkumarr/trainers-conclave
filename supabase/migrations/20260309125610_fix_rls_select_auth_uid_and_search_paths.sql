/*
  # Fix RLS Performance and Mutable Search Paths

  ## Summary
  This migration addresses two categories of security/performance issues:

  ### 1. RLS Policy Performance (auth function wrapping)
  All RLS policies that call `auth.uid()` or `auth.jwt()` directly are updated
  to use `(select auth.uid())` / `(select auth.jwt())` instead. This ensures the
  auth function is evaluated once per query rather than re-evaluated for every row,
  dramatically improving performance at scale.

  ### 2. Mutable search_path on Functions
  Three functions (`handle_updated_at`, `set_assignments_updated_at`,
  `set_applications_updated_at`) are recreated with an explicit
  `SET search_path = public` to prevent search_path injection attacks.

  ## Tables Affected
  - `profiles` (6 policies)
  - `trainer_profiles` (4 policies)
  - `corporate_profiles` (3 policies)
  - `vendor_profiles` (3 policies)
  - `assignments` (6 policies)
  - `applications` (6 policies)
  - `connections` (4 policies)
  - `conversations` (3 policies)
  - `messages` (3 policies)
  - `events` (4 policies)
  - `event_registrations` (4 policies)
  - `notifications` (4 policies)

  ## Functions Fixed
  - `handle_updated_at` - added SET search_path = public
  - `set_assignments_updated_at` - added SET search_path = public
  - `set_applications_updated_at` - added SET search_path = public

  ## Security
  - No changes to access control logic; only performance optimization
  - Function search_path hardened against injection
*/

-- ============================================================
-- PROFILES TABLE
-- ============================================================

DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT TO authenticated
  USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can view connected user profiles" ON profiles;
CREATE POLICY "Users can view connected user profiles"
  ON profiles FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM connections
      WHERE status = 'accepted'
      AND (
        (requester_id = (select auth.uid()) AND addressee_id = profiles.id)
        OR (addressee_id = (select auth.uid()) AND requester_id = profiles.id)
      )
    )
  );

DROP POLICY IF EXISTS "Users can view conversation partner profiles" ON profiles;
CREATE POLICY "Users can view conversation partner profiles"
  ON profiles FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE (c.participant_one = (select auth.uid()) AND c.participant_two = profiles.id)
         OR (c.participant_two = (select auth.uid()) AND c.participant_one = profiles.id)
    )
  );

DROP POLICY IF EXISTS "Authenticated users can view active user profiles" ON profiles;
CREATE POLICY "Authenticated users can view active user profiles"
  ON profiles FOR SELECT TO authenticated
  USING (role = 'trainer' AND is_active = true);

-- ============================================================
-- TRAINER PROFILES TABLE
-- ============================================================

DROP POLICY IF EXISTS "Trainers can read own profile" ON trainer_profiles;
CREATE POLICY "Trainers can read own profile"
  ON trainer_profiles FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Trainers can insert own profile" ON trainer_profiles;
CREATE POLICY "Trainers can insert own profile"
  ON trainer_profiles FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Trainers can update own profile" ON trainer_profiles;
CREATE POLICY "Trainers can update own profile"
  ON trainer_profiles FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Authenticated users can browse public trainer details" ON trainer_profiles;
CREATE POLICY "Authenticated users can browse public trainer details"
  ON trainer_profiles FOR SELECT TO authenticated
  USING (
    profile_visibility = 'public'
    OR (select auth.uid()) = user_id
  );

-- ============================================================
-- CORPORATE PROFILES TABLE
-- ============================================================

DROP POLICY IF EXISTS "Corporates can read own profile" ON corporate_profiles;
CREATE POLICY "Corporates can read own profile"
  ON corporate_profiles FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Corporates can insert own profile" ON corporate_profiles;
CREATE POLICY "Corporates can insert own profile"
  ON corporate_profiles FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Corporates can update own profile" ON corporate_profiles;
CREATE POLICY "Corporates can update own profile"
  ON corporate_profiles FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- ============================================================
-- VENDOR PROFILES TABLE
-- ============================================================

DROP POLICY IF EXISTS "Vendors can read own profile" ON vendor_profiles;
CREATE POLICY "Vendors can read own profile"
  ON vendor_profiles FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Vendors can insert own profile" ON vendor_profiles;
CREATE POLICY "Vendors can insert own profile"
  ON vendor_profiles FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Vendors can update own profile" ON vendor_profiles;
CREATE POLICY "Vendors can update own profile"
  ON vendor_profiles FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- ============================================================
-- ASSIGNMENTS TABLE
-- ============================================================

DROP POLICY IF EXISTS "Corporates can view own assignments" ON assignments;
CREATE POLICY "Corporates can view own assignments"
  ON assignments FOR SELECT TO authenticated
  USING ((select auth.uid()) = created_by);

DROP POLICY IF EXISTS "Corporates can create assignments" ON assignments;
CREATE POLICY "Corporates can create assignments"
  ON assignments FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = created_by
    AND public.get_user_role() = 'corporate'
  );

DROP POLICY IF EXISTS "Corporates can update own assignments" ON assignments;
CREATE POLICY "Corporates can update own assignments"
  ON assignments FOR UPDATE TO authenticated
  USING ((select auth.uid()) = created_by)
  WITH CHECK ((select auth.uid()) = created_by);

DROP POLICY IF EXISTS "Corporates can delete own assignments" ON assignments;
CREATE POLICY "Corporates can delete own assignments"
  ON assignments FOR DELETE TO authenticated
  USING ((select auth.uid()) = created_by);

DROP POLICY IF EXISTS "Trainers can view open assignments" ON assignments;
CREATE POLICY "Trainers can view open assignments"
  ON assignments FOR SELECT TO authenticated
  USING (
    status = 'open'
    AND public.get_user_role() = 'trainer'
  );

-- ============================================================
-- APPLICATIONS TABLE
-- ============================================================

DROP POLICY IF EXISTS "Trainers can view own applications" ON applications;
CREATE POLICY "Trainers can view own applications"
  ON applications FOR SELECT TO authenticated
  USING ((select auth.uid()) = trainer_id);

DROP POLICY IF EXISTS "Corporates can view applications on own assignments" ON applications;
CREATE POLICY "Corporates can view applications on own assignments"
  ON applications FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM assignments
      WHERE assignments.id = applications.assignment_id
      AND assignments.created_by = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Trainers can submit applications" ON applications;
CREATE POLICY "Trainers can submit applications"
  ON applications FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = trainer_id
    AND public.get_user_role() = 'trainer'
  );

DROP POLICY IF EXISTS "Corporates can update applications on own assignments" ON applications;
CREATE POLICY "Corporates can update applications on own assignments"
  ON applications FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM assignments
      WHERE assignments.id = applications.assignment_id
      AND assignments.created_by = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM assignments
      WHERE assignments.id = applications.assignment_id
      AND assignments.created_by = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Trainers can withdraw own pending applications" ON applications;
CREATE POLICY "Trainers can withdraw own pending applications"
  ON applications FOR DELETE TO authenticated
  USING (
    (select auth.uid()) = trainer_id
    AND status = 'pending'
  );

-- ============================================================
-- CONNECTIONS TABLE
-- ============================================================

DROP POLICY IF EXISTS "Users can view own connections" ON connections;
CREATE POLICY "Users can view own connections"
  ON connections FOR SELECT TO authenticated
  USING ((select auth.uid()) = requester_id OR (select auth.uid()) = addressee_id);

DROP POLICY IF EXISTS "Users can send connection requests" ON connections;
CREATE POLICY "Users can send connection requests"
  ON connections FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = requester_id);

DROP POLICY IF EXISTS "Addressee can update connection status" ON connections;
CREATE POLICY "Addressee can update connection status"
  ON connections FOR UPDATE TO authenticated
  USING ((select auth.uid()) = addressee_id)
  WITH CHECK ((select auth.uid()) = addressee_id);

DROP POLICY IF EXISTS "Either party can delete connection" ON connections;
CREATE POLICY "Either party can delete connection"
  ON connections FOR DELETE TO authenticated
  USING ((select auth.uid()) = requester_id OR (select auth.uid()) = addressee_id);

-- ============================================================
-- CONVERSATIONS TABLE
-- ============================================================

DROP POLICY IF EXISTS "Participants can view own conversations" ON conversations;
CREATE POLICY "Participants can view own conversations"
  ON conversations FOR SELECT TO authenticated
  USING ((select auth.uid()) = participant_one OR (select auth.uid()) = participant_two);

DROP POLICY IF EXISTS "Authenticated users can create conversations" ON conversations;
CREATE POLICY "Authenticated users can create conversations"
  ON conversations FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = participant_one OR (select auth.uid()) = participant_two);

DROP POLICY IF EXISTS "Participants can update own conversations" ON conversations;
CREATE POLICY "Participants can update own conversations"
  ON conversations FOR UPDATE TO authenticated
  USING ((select auth.uid()) = participant_one OR (select auth.uid()) = participant_two)
  WITH CHECK ((select auth.uid()) = participant_one OR (select auth.uid()) = participant_two);

-- ============================================================
-- MESSAGES TABLE
-- ============================================================

DROP POLICY IF EXISTS "Participants can view messages in their conversations" ON messages;
CREATE POLICY "Participants can view messages in their conversations"
  ON messages FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
      AND (c.participant_one = (select auth.uid()) OR c.participant_two = (select auth.uid()))
    )
  );

DROP POLICY IF EXISTS "Participants can send messages in their conversations" ON messages;
CREATE POLICY "Participants can send messages in their conversations"
  ON messages FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = sender_id
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
      AND (c.participant_one = (select auth.uid()) OR c.participant_two = (select auth.uid()))
    )
  );

DROP POLICY IF EXISTS "Recipients can mark messages as read" ON messages;
CREATE POLICY "Recipients can mark messages as read"
  ON messages FOR UPDATE TO authenticated
  USING (
    (select auth.uid()) != sender_id
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
      AND (c.participant_one = (select auth.uid()) OR c.participant_two = (select auth.uid()))
    )
  )
  WITH CHECK (
    (select auth.uid()) != sender_id
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
      AND (c.participant_one = (select auth.uid()) OR c.participant_two = (select auth.uid()))
    )
  );

-- ============================================================
-- EVENTS TABLE
-- ============================================================

DROP POLICY IF EXISTS "Users can view published events" ON events;
CREATE POLICY "Users can view published events"
  ON events FOR SELECT TO authenticated
  USING (status = 'published' OR organizer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Organizers can create events" ON events;
CREATE POLICY "Organizers can create events"
  ON events FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = organizer_id);

DROP POLICY IF EXISTS "Organizers can update own events" ON events;
CREATE POLICY "Organizers can update own events"
  ON events FOR UPDATE TO authenticated
  USING ((select auth.uid()) = organizer_id)
  WITH CHECK ((select auth.uid()) = organizer_id);

DROP POLICY IF EXISTS "Organizers can delete own draft events" ON events;
CREATE POLICY "Organizers can delete own draft events"
  ON events FOR DELETE TO authenticated
  USING ((select auth.uid()) = organizer_id AND status = 'draft');

-- ============================================================
-- EVENT REGISTRATIONS TABLE
-- ============================================================

DROP POLICY IF EXISTS "Users can view registrations for published events" ON event_registrations;
CREATE POLICY "Users can view registrations for published events"
  ON event_registrations FOR SELECT TO authenticated
  USING (
    user_id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM events e
      WHERE e.id = event_registrations.event_id
      AND e.organizer_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can register for published events" ON event_registrations;
CREATE POLICY "Users can register for published events"
  ON event_registrations FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM events e
      WHERE e.id = event_registrations.event_id
      AND e.status = 'published'
    )
  );

DROP POLICY IF EXISTS "Users can update own registration" ON event_registrations;
CREATE POLICY "Users can update own registration"
  ON event_registrations FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can cancel own registration" ON event_registrations;
CREATE POLICY "Users can cancel own registration"
  ON event_registrations FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- ============================================================
-- NOTIFICATIONS TABLE
-- ============================================================

DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "System can insert notifications" ON notifications;
CREATE POLICY "System can insert notifications"
  ON notifications FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own notifications" ON notifications;
CREATE POLICY "Users can delete own notifications"
  ON notifications FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id);

-- ============================================================
-- FIX MUTABLE SEARCH_PATH ON FUNCTIONS
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_assignments_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_applications_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
