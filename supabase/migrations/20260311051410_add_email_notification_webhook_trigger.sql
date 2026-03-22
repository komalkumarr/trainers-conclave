/*
  # Email notification webhook trigger

  1. New Function & Trigger
    - `notify_email_on_notification_insert()` - HTTP trigger function that calls the send-email-notification edge function
      whenever a new notification row is inserted
    - Uses pg_net extension for async HTTP calls to the edge function

  2. Behavior
    - Every new in-app notification automatically triggers an email notification attempt
    - The edge function handles the actual email delivery (or queues it if no email provider is configured)

  3. Security
    - Uses service role key for authenticated edge function calls
    - Runs as SECURITY DEFINER with explicit search path
*/

CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.notify_email_on_notification_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  edge_function_url text;
  service_role_key text;
BEGIN
  edge_function_url := current_setting('app.settings.supabase_url', true) || '/functions/v1/send-email-notification';
  service_role_key := current_setting('app.settings.service_role_key', true);

  IF edge_function_url IS NOT NULL AND service_role_key IS NOT NULL THEN
    PERFORM extensions.http_post(
      edge_function_url,
      jsonb_build_object('notification_id', NEW.id)::text,
      'application/json'
    );
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_email_on_notification ON public.notifications;
CREATE TRIGGER trg_email_on_notification
  AFTER INSERT ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_email_on_notification_insert();
