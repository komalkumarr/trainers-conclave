/*
  # Comprehensive Assignment Notification Triggers

  Adds four notification triggers to cover all assignment-related scenarios:

  1. Updated Functions
    - `notify_application_status()` - Improved version that sends human-readable status
      labels to the trainer (e.g. "Under Review" instead of "reviewed", "Shortlisted"
      instead of "shortlisted") and deep-links to the specific assignment

  2. New Functions & Triggers
    - `notify_assignment_closed()` - Fires when an assignment status changes to 'closed'.
      Notifies every trainer who applied (except those already rejected) that the
      assignment has been closed.
    - `notify_new_application()` - Fires when a new application is inserted.
      Notifies the assignment owner that a trainer has submitted a proposal.
    - `notify_new_assignment_posted()` - Fires when a new open assignment is created.
      Notifies all active trainers and vendors (excluding the poster) about the
      new opportunity.

  3. Security
    - All functions use SECURITY DEFINER with explicit search_path = public
    - This allows them to insert into the notifications table (which has RLS enabled)
      without requiring the triggering user to own the notification row

  4. Important Notes
    - These triggers work with the existing email notification pipeline:
      the `trg_email_on_notification` trigger fires on every INSERT to notifications
      and calls the send-email-notification edge function automatically
    - No frontend changes are needed; existing Realtime subscriptions pick up new rows
    - The notify_new_assignment_posted trigger broadcasts to all eligible users,
      which is appropriate for the current user base; for very large user bases,
      a queue-based approach would be preferable
*/

-- 1. Replace notify_application_status with improved human-readable labels
CREATE OR REPLACE FUNCTION public.notify_application_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assignment_title text;
  status_label text;
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status AND NEW.status != 'pending' THEN
    SELECT title INTO assignment_title FROM assignments WHERE id = NEW.assignment_id;

    CASE NEW.status
      WHEN 'reviewed' THEN status_label := 'Under Review';
      WHEN 'shortlisted' THEN status_label := 'Shortlisted';
      WHEN 'accepted' THEN status_label := 'Accepted';
      WHEN 'rejected' THEN status_label := 'Rejected';
      ELSE status_label := NEW.status;
    END CASE;

    INSERT INTO notifications (user_id, type, title, body, link)
    VALUES (
      NEW.trainer_id,
      'application_update',
      'Application ' || status_label,
      'Your application for "' || COALESCE(assignment_title, 'an assignment') || '" has been marked as ' || status_label || '.',
      '/dashboard/assignments/' || NEW.assignment_id
    );
  END IF;

  RETURN NEW;
END;
$$;

-- 2. Notify trainers when an assignment is closed
CREATE OR REPLACE FUNCTION public.notify_assignment_closed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  app record;
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'closed' THEN
    FOR app IN
      SELECT DISTINCT trainer_id
      FROM applications
      WHERE assignment_id = NEW.id
        AND status != 'rejected'
    LOOP
      INSERT INTO notifications (user_id, type, title, body, link)
      VALUES (
        app.trainer_id,
        'application_update',
        'Assignment Closed',
        'The assignment "' || COALESCE(NEW.title, 'Untitled') || '" has been closed.',
        '/dashboard/assignments'
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_assignment_closed
  AFTER UPDATE ON assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_assignment_closed();

-- 3. Notify assignment owner when a new application is submitted
CREATE OR REPLACE FUNCTION public.notify_new_application()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assignment_title text;
  assignment_owner uuid;
  trainer_name text;
BEGIN
  SELECT title, created_by INTO assignment_title, assignment_owner
  FROM assignments
  WHERE id = NEW.assignment_id;

  SELECT full_name INTO trainer_name
  FROM profiles
  WHERE id = NEW.trainer_id;

  INSERT INTO notifications (user_id, type, title, body, link)
  VALUES (
    assignment_owner,
    'application_update',
    'New Application Received',
    COALESCE(trainer_name, 'A trainer') || ' has submitted a proposal for "' || COALESCE(assignment_title, 'an assignment') || '".',
    '/dashboard/assignments/' || NEW.assignment_id
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_new_application
  AFTER INSERT ON applications
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_new_application();

-- 4. Notify all active trainers and vendors when a new open assignment is posted
CREATE OR REPLACE FUNCTION public.notify_new_assignment_posted()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  eligible record;
BEGIN
  FOR eligible IN
    SELECT id
    FROM profiles
    WHERE role IN ('trainer', 'vendor')
      AND is_active = true
      AND id != NEW.created_by
  LOOP
    INSERT INTO notifications (user_id, type, title, body, link)
    VALUES (
      eligible.id,
      'system',
      'New Assignment Available',
      'A new assignment "' || COALESCE(NEW.title, 'Untitled') || '" has been posted. Check it out and apply!',
      '/dashboard/assignments/' || NEW.id
    );
  END LOOP;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_new_assignment_posted
  AFTER INSERT ON assignments
  FOR EACH ROW
  WHEN (NEW.status = 'open')
  EXECUTE FUNCTION public.notify_new_assignment_posted();
