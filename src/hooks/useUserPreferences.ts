import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { UserPreferences, Profile } from '../types';

export function useUserPreferences(profile: Profile | null) {
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchPreferences = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    const { data } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', profile.id)
      .maybeSingle();
    if (data) {
      setPreferences(data as UserPreferences);
    } else {
      const defaults: UserPreferences = {
        user_id: profile.id,
        email_notifications: true,
        connection_notifications: true,
        message_notifications: true,
        assignment_notifications: true,
        event_notifications: true,
        updated_at: new Date().toISOString(),
      };
      setPreferences(defaults);
    }
    setLoading(false);
  }, [profile]);

  useEffect(() => {
    fetchPreferences();
  }, [fetchPreferences]);

  const savePreferences = async (prefs: Partial<UserPreferences>) => {
    if (!profile) return { error: 'Not authenticated' };
    const { error } = await supabase
      .from('user_preferences')
      .upsert({ user_id: profile.id, ...prefs, updated_at: new Date().toISOString() });
    if (!error) {
      setPreferences((prev) => prev ? { ...prev, ...prefs } : null);
    }
    return { error: error?.message || null };
  };

  return { preferences, loading, savePreferences, refresh: fetchPreferences };
}
