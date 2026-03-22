/*
  # Auto-pause stale assignments

  1. New Function
    - `set_assignment_auto_pause()` trigger - Sets auto_pause_at to 30 days from creation for new assignments
    - `auto_pause_stale_assignments()` - Callable function that pauses assignments past their auto_pause_at date

  2. Behavior
    - New assignments automatically get a 30-day auto-pause deadline
    - The pause function creates a notification for the assignment owner
    - Function can be called from an edge function on a schedule

  3. Security
    - Functions run with SECURITY DEFINER for cross-user updates
    - Search path explicitly set
*/

CREATE OR REPLACE FUNCTION public.set_assignment_auto_pause()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.auto_pause_at IS NULL AND NEW.status = 'open' THEN
    NEW.auto_pause_at := NOW() + INTERVAL '30 days';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_assignment_auto_pause ON public.assignments;
CREATE TRIGGER trg_set_assignment_auto_pause
  BEFORE INSERT ON public.assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_assignment_auto_pause();

CREATE OR REPLACE FUNCTION public.auto_pause_stale_assignments()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  paused_count integer;
  rec RECORD;
BEGIN
  paused_count := 0;
  FOR rec IN
    SELECT id, created_by, title
    FROM public.assignments
    WHERE status IN ('open', 'in_review')
      AND auto_pause_at IS NOT NULL
      AND auto_pause_at <= NOW()
  LOOP
    UPDATE public.assignments SET status = 'paused', updated_at = NOW() WHERE id = rec.id;

    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (
      rec.created_by,
      'system',
      'Assignment Auto-Paused',
      'Your assignment "' || rec.title || '" has been automatically paused due to inactivity.',
      '/dashboard/assignments/' || rec.id
    );

    paused_count := paused_count + 1;
  END LOOP;

  RETURN paused_count;
END;
$$;
