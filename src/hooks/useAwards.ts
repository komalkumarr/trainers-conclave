import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Award, Profile } from '../types';

export function useAwards(profile: Profile | null) {
  const [awards, setAwards] = useState<Award[]>([]);
  const [userAwards, setUserAwards] = useState<Award[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAllAwards = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('awards')
      .select('*, recipient:profiles!awards_awarded_to_fkey(*), awarder:profiles!awards_awarded_by_fkey(*)')
      .order('awarded_at', { ascending: false });
    if (fetchError) {
      setError(fetchError.message);
    } else if (data) {
      setAwards(data as Award[]);
    }
    setLoading(false);
  }, []);

  const fetchUserAwards = useCallback(async (userId: string) => {
    const { data, error: fetchError } = await supabase
      .from('awards')
      .select('*, awarder:profiles!awards_awarded_by_fkey(*)')
      .eq('awarded_to', userId)
      .eq('is_public', true)
      .order('awarded_at', { ascending: false });
    if (!fetchError && data) setUserAwards(data as Award[]);
  }, []);

  useEffect(() => {
    if (profile?.role === 'admin') {
      fetchAllAwards();
    } else if (profile) {
      fetchUserAwards(profile.id);
    }
  }, [profile, fetchAllAwards, fetchUserAwards]);

  const createAward = async (data: {
    title: string;
    description: string;
    icon: string;
    awarded_to: string;
    is_public: boolean;
  }) => {
    if (!profile) return { error: 'Not authenticated' };
    if (profile.role !== 'admin') return { error: 'Only admins can grant awards' };
    const { error } = await supabase.from('awards').insert({
      ...data,
      awarded_by: profile.id,
    });
    if (!error) await fetchAllAwards();
    return { error: error?.message || null };
  };

  const updateAward = async (id: string, data: Partial<Award>) => {
    if (!profile || profile.role !== 'admin') return { error: 'Only admins can update awards' };
    const { error } = await supabase.from('awards').update(data).eq('id', id);
    if (!error) await fetchAllAwards();
    return { error: error?.message || null };
  };

  const deleteAward = async (id: string) => {
    if (!profile || profile.role !== 'admin') return { error: 'Only admins can delete awards' };
    const { error } = await supabase.from('awards').delete().eq('id', id);
    if (!error) setAwards((prev) => prev.filter((a) => a.id !== id));
    return { error: error?.message || null };
  };

  const fetchAwardsForUser = useCallback(async (userId: string): Promise<Award[]> => {
    const { data, error: fetchError } = await supabase
      .from('awards')
      .select('*, awarder:profiles!awards_awarded_by_fkey(*)')
      .eq('awarded_to', userId)
      .eq('is_public', true)
      .order('awarded_at', { ascending: false });
    if (fetchError) return [];
    return (data as Award[]) || [];
  }, []);

  return {
    awards,
    userAwards,
    loading,
    error,
    createAward,
    updateAward,
    deleteAward,
    fetchUserAwards,
    fetchAwardsForUser,
    refreshAwards: fetchAllAwards,
  };
}
