/*
  # Create events and event registrations tables

  1. New Tables
    - `events`
      - `id` (uuid, primary key)
      - `organizer_id` (uuid, references profiles.id) - who created the event
      - `title` (text)
      - `description` (text)
      - `event_type` (text) - webinar, workshop, conference, meetup
      - `start_at` (timestamptz)
      - `end_at` (timestamptz)
      - `location` (text) - physical address or virtual link
      - `max_attendees` (integer, nullable)
      - `price` (numeric) - 0 for free events
      - `tags` (text array) - expertise/topic tags
      - `cover_url` (text, nullable) - cover image
      - `status` (text) - draft, published, cancelled, completed
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `event_registrations`
      - `id` (uuid, primary key)
      - `event_id` (uuid, references events.id)
      - `user_id` (uuid, references profiles.id)
      - `status` (text) - registered, cancelled, waitlisted
      - `registered_at` (timestamptz)

  2. Security
    - Enable RLS on both tables
    - Published events visible to all authenticated users
    - Organizers manage own events
    - Users manage own registrations

  3. Indexes
    - organizer_id, status, start_at for events
    - event_id, user_id for registrations
*/

CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  event_type text NOT NULL DEFAULT 'webinar' CHECK (event_type IN ('webinar', 'workshop', 'conference', 'meetup')),
  start_at timestamptz NOT NULL DEFAULT now(),
  end_at timestamptz NOT NULL DEFAULT now(),
  location text NOT NULL DEFAULT '',
  max_attendees integer,
  price numeric NOT NULL DEFAULT 0,
  tags text[] NOT NULL DEFAULT '{}',
  cover_url text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'cancelled', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_organizer ON events(organizer_id);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_events_start ON events(start_at);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view published events"
  ON events FOR SELECT TO authenticated
  USING (status = 'published' OR organizer_id = auth.uid());

CREATE POLICY "Organizers can create events"
  ON events FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = organizer_id);

CREATE POLICY "Organizers can update own events"
  ON events FOR UPDATE TO authenticated
  USING (auth.uid() = organizer_id)
  WITH CHECK (auth.uid() = organizer_id);

CREATE POLICY "Organizers can delete own draft events"
  ON events FOR DELETE TO authenticated
  USING (auth.uid() = organizer_id AND status = 'draft');

CREATE TRIGGER set_events_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'registered' CHECK (status IN ('registered', 'cancelled', 'waitlisted')),
  registered_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_registrations_unique UNIQUE (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_event_reg_event ON event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_event_reg_user ON event_registrations(user_id);

ALTER TABLE event_registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view registrations for published events"
  ON event_registrations FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM events e
      WHERE e.id = event_registrations.event_id
      AND e.organizer_id = auth.uid()
    )
  );

CREATE POLICY "Users can register for published events"
  ON event_registrations FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM events e
      WHERE e.id = event_registrations.event_id
      AND e.status = 'published'
    )
  );

CREATE POLICY "Users can update own registration"
  ON event_registrations FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can cancel own registration"
  ON event_registrations FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
