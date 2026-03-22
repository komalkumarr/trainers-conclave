import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { PlatformSetting, Profile } from '../types';

export function usePlatformSettings(profile: Profile | null) {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const fetchSettings = useCallback(async () => {
    if (profile?.role !== 'admin') return;
    setLoading(true);
    const { data } = await supabase
      .from('platform_settings')
      .select('*');
    if (data) {
      const map: Record<string, string> = {};
      (data as PlatformSetting[]).forEach((s) => { map[s.key] = s.value; });
      setSettings(map);
    }
    setLoading(false);
  }, [profile]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const updateSetting = async (key: string, value: string) => {
    const { error } = await supabase
      .from('platform_settings')
      .update({ value, updated_at: new Date().toISOString() })
      .eq('key', key);
    if (!error) setSettings((prev) => ({ ...prev, [key]: value }));
    return { error: error?.message || null };
  };

  return { settings, loading, updateSetting, refresh: fetchSettings };
}
