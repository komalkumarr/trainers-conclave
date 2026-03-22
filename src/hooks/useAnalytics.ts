import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { PlatformAnalytics, Profile } from '../types';

export function useAnalytics(profile: Profile | null) {
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    if (profile?.role !== 'admin') return;
    setLoading(true);
    setError(null);
    const { data, error: rpcError } = await supabase.rpc('get_platform_analytics');
    if (rpcError) {
      setError(rpcError.message);
    } else if (data) {
      setAnalytics(data as PlatformAnalytics);
    }
    setLoading(false);
  }, [profile]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return { analytics, loading, error, refresh: fetchAnalytics };
}
