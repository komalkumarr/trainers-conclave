/*
  # Add batch count functions for events and messages

  1. New Functions
    - `batch_event_registration_counts(event_ids uuid[])` 
      - Returns registration counts for multiple events in a single query
      - Replaces N+1 per-event count queries
    - `batch_unread_message_counts(p_user_id uuid, conversation_ids uuid[])`
      - Returns unread message counts for multiple conversations in a single query
      - Replaces N+1 per-conversation count queries

  2. Security
    - Both functions use SECURITY INVOKER (default) so RLS still applies
    - search_path set to public for safety
*/

CREATE OR REPLACE FUNCTION batch_event_registration_counts(event_ids uuid[])
RETURNS TABLE(event_id uuid, count bigint)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT er.event_id, count(*)::bigint
  FROM event_registrations er
  WHERE er.event_id = ANY(event_ids)
    AND er.status = 'registered'
  GROUP BY er.event_id;
$$;

CREATE OR REPLACE FUNCTION batch_unread_message_counts(p_user_id uuid, conversation_ids uuid[])
RETURNS TABLE(conversation_id uuid, count bigint)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT m.conversation_id, count(*)::bigint
  FROM messages m
  WHERE m.conversation_id = ANY(conversation_ids)
    AND m.sender_id != p_user_id
    AND m.read_at IS NULL
  GROUP BY m.conversation_id;
$$;
