/*
  # Platform Analytics Function

  Creates a function that returns aggregated platform statistics
  for the admin analytics dashboard. Returns user counts by role,
  assignment activity, subscription distribution, and more.
*/

CREATE OR REPLACE FUNCTION get_platform_analytics()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'total_users', (SELECT COUNT(*) FROM profiles WHERE role != 'admin'),
    'trainers', (SELECT COUNT(*) FROM profiles WHERE role = 'trainer'),
    'corporates', (SELECT COUNT(*) FROM profiles WHERE role = 'corporate'),
    'vendors', (SELECT COUNT(*) FROM profiles WHERE role = 'vendor'),
    'total_assignments', (SELECT COUNT(*) FROM assignments),
    'open_assignments', (SELECT COUNT(*) FROM assignments WHERE status = 'open'),
    'closed_assignments', (SELECT COUNT(*) FROM assignments WHERE status = 'closed'),
    'total_applications', (SELECT COUNT(*) FROM applications),
    'total_events', (SELECT COUNT(*) FROM events),
    'total_connections', (SELECT COUNT(*) FROM connections WHERE status = 'accepted'),
    'total_posts', (SELECT COUNT(*) FROM posts),
    'total_marketplace_products', (SELECT COUNT(*) FROM marketplace_products WHERE status = 'active'),
    'total_marketplace_orders', (SELECT COUNT(*) FROM marketplace_orders WHERE status = 'completed'),
    'total_marketplace_revenue', COALESCE((SELECT SUM(amount) FROM marketplace_orders WHERE status = 'completed'), 0),
    'total_commission', COALESCE((SELECT SUM(commission_amount) FROM marketplace_orders WHERE status = 'completed'), 0),
    'subscriptions_free', (SELECT COUNT(*) FROM profiles WHERE subscription_tier = 'free' AND role != 'admin'),
    'subscriptions_premium_trainer', (SELECT COUNT(*) FROM profiles WHERE subscription_tier = 'premium_trainer'),
    'subscriptions_corporate_premium', (SELECT COUNT(*) FROM profiles WHERE subscription_tier = 'corporate_premium'),
    'subscriptions_vendor_premium', (SELECT COUNT(*) FROM profiles WHERE subscription_tier = 'vendor_premium'),
    'new_users_this_week', (SELECT COUNT(*) FROM profiles WHERE created_at >= now() - interval '7 days' AND role != 'admin'),
    'new_users_last_week', (SELECT COUNT(*) FROM profiles WHERE created_at >= now() - interval '14 days' AND created_at < now() - interval '7 days' AND role != 'admin'),
    'registrations_by_week', (
      SELECT jsonb_agg(week_data ORDER BY week_start DESC)
      FROM (
        SELECT
          date_trunc('week', created_at) AS week_start,
          COUNT(*) AS count
        FROM profiles
        WHERE role != 'admin' AND created_at >= now() - interval '8 weeks'
        GROUP BY week_start
        ORDER BY week_start DESC
        LIMIT 8
      ) week_data
    ),
    'assignments_by_week', (
      SELECT jsonb_agg(week_data ORDER BY week_start DESC)
      FROM (
        SELECT
          date_trunc('week', created_at) AS week_start,
          COUNT(*) AS count
        FROM assignments
        WHERE created_at >= now() - interval '8 weeks'
        GROUP BY week_start
        ORDER BY week_start DESC
        LIMIT 8
      ) week_data
    ),
    'top_trainers', (
      SELECT jsonb_agg(trainer_data)
      FROM (
        SELECT
          p.id,
          p.full_name,
          p.avatar_url,
          COUNT(a.id) AS application_count
        FROM profiles p
        LEFT JOIN applications a ON a.trainer_id = p.id
        WHERE p.role = 'trainer'
        GROUP BY p.id, p.full_name, p.avatar_url
        ORDER BY application_count DESC
        LIMIT 5
      ) trainer_data
    )
  ) INTO result;
  
  RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION get_platform_analytics() TO authenticated;
