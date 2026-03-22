/*
  # Create notifications table and auto-notification triggers

  1. New Tables
    - `notifications`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles.id) - who receives the notification
      - `type` (text) - connection_request, connection_accepted, new_message, application_update, event_reminder, system
      - `title` (text) - short notification title
      - `body` (text) - notification body text
      - `link` (text) - in-app URL to navigate to
      - `read` (boolean, default false)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS
    - Users can only read and update their own notifications

  3. Trigger Functions
    - Auto-create notification on new connection request
    - Auto-create notification on connection acceptance
    - Auto-create notification on new message
    - Auto-create notification on application status change

  4. Important Notes
    - Notifications are real-time enabled via Supabase Realtime
    - Each trigger inserts a row with appropriate type, title, body, and link
*/

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'system' CHECK (type IN ('connection_request', 'connection_accepted', 'new_message', 'application_update', 'event_reminder', 'system')),
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  link text NOT NULL DEFAULT '',
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, read) WHERE read = false;

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can insert notifications"
  ON notifications FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Trigger: new connection request -> notify addressee
CREATE OR REPLACE FUNCTION public.notify_connection_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requester_name text;
BEGIN
  SELECT full_name INTO requester_name FROM profiles WHERE id = NEW.requester_id;

  INSERT INTO notifications (user_id, type, title, body, link)
  VALUES (
    NEW.addressee_id,
    'connection_request',
    'New Connection Request',
    COALESCE(requester_name, 'Someone') || ' wants to connect with you.',
    '/dashboard/network'
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_connection_request
  AFTER INSERT ON connections
  FOR EACH ROW
  WHEN (NEW.status = 'pending')
  EXECUTE FUNCTION public.notify_connection_request();

-- Trigger: connection accepted -> notify requester
CREATE OR REPLACE FUNCTION public.notify_connection_accepted()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  accepter_name text;
BEGIN
  IF OLD.status = 'pending' AND NEW.status = 'accepted' THEN
    SELECT full_name INTO accepter_name FROM profiles WHERE id = NEW.addressee_id;

    INSERT INTO notifications (user_id, type, title, body, link)
    VALUES (
      NEW.requester_id,
      'connection_accepted',
      'Connection Accepted',
      COALESCE(accepter_name, 'Someone') || ' accepted your connection request.',
      '/dashboard/network'
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_connection_accepted
  AFTER UPDATE ON connections
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_connection_accepted();

-- Trigger: new message -> notify recipient
CREATE OR REPLACE FUNCTION public.notify_new_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sender_name text;
  recipient_id uuid;
  conv record;
BEGIN
  SELECT full_name INTO sender_name FROM profiles WHERE id = NEW.sender_id;
  SELECT * INTO conv FROM conversations WHERE id = NEW.conversation_id;

  IF conv.participant_one = NEW.sender_id THEN
    recipient_id := conv.participant_two;
  ELSE
    recipient_id := conv.participant_one;
  END IF;

  INSERT INTO notifications (user_id, type, title, body, link)
  VALUES (
    recipient_id,
    'new_message',
    'New Message',
    COALESCE(sender_name, 'Someone') || ': ' || LEFT(NEW.content, 100),
    '/dashboard/messages'
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_new_message
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_new_message();

-- Trigger: application status change -> notify trainer
CREATE OR REPLACE FUNCTION public.notify_application_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assignment_title text;
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status AND NEW.status != 'pending' THEN
    SELECT title INTO assignment_title FROM assignments WHERE id = NEW.assignment_id;

    INSERT INTO notifications (user_id, type, title, body, link)
    VALUES (
      NEW.trainer_id,
      'application_update',
      'Application Update',
      'Your application for "' || COALESCE(assignment_title, 'an assignment') || '" has been ' || NEW.status || '.',
      '/dashboard/assignments'
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_application_status
  AFTER UPDATE ON applications
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_application_status();
