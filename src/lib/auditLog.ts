import { supabase } from './supabase';

export async function logAdminAction(
  adminId: string,
  action: string,
  targetType: 'user' | 'assignment' | 'subscription' | 'verification' | 'plan',
  targetId: string | null,
  details: Record<string, unknown> = {}
) {
  await supabase.from('audit_logs').insert({
    admin_id: adminId,
    action,
    target_type: targetType,
    target_id: targetId,
    details,
  });
}
