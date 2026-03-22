import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types';

interface DashboardStats {
  stat1: number;
  stat2: number;
  stat3: number;
  stat4: number;
}

interface RecentItem {
  id: string;
  type: 'assignment' | 'application';
  title: string;
  subtitle: string;
  status: string;
  date: string;
}

export function useDashboardStats(profile: Profile | null) {
  const [stats, setStats] = useState<DashboardStats>({ stat1: 0, stat2: 0, stat3: 0, stat4: 0 });
  const [recentItems, setRecentItems] = useState<RecentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    fetchStats();
  }, [profile]);

  const fetchStats = async () => {
    if (!profile) return;
    setLoading(true);

    try {
      if (profile.role === 'trainer') {
        await fetchTrainerStats(profile.id);
      } else if (profile.role === 'corporate') {
        await fetchCorporateStats(profile.id);
      }
    } catch {
      // silently fail, stats will show 0
    }

    setLoading(false);
  };

  const fetchTrainerStats = async (userId: string) => {
    const [appsResult, shortlistedResult, acceptedResult, openAssignmentsResult, recentAppsResult] = await Promise.all([
      supabase.from('applications').select('id', { count: 'exact', head: true }).eq('trainer_id', userId),
      supabase.from('applications').select('id', { count: 'exact', head: true }).eq('trainer_id', userId).eq('status', 'shortlisted'),
      supabase.from('applications').select('id', { count: 'exact', head: true }).eq('trainer_id', userId).eq('status', 'accepted'),
      supabase.from('assignments').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      supabase
        .from('applications')
        .select('id, status, applied_at, assignments(title)')
        .eq('trainer_id', userId)
        .order('applied_at', { ascending: false })
        .limit(5),
    ]);

    setStats({
      stat1: appsResult.count ?? 0,
      stat2: openAssignmentsResult.count ?? 0,
      stat3: shortlistedResult.count ?? 0,
      stat4: acceptedResult.count ?? 0,
    });

    if (recentAppsResult.data) {
      setRecentItems(
        recentAppsResult.data.map((app: Record<string, unknown>) => ({
          id: app.id as string,
          type: 'application' as const,
          title: (app.assignments as Record<string, unknown>)?.title as string || 'Unknown Assignment',
          subtitle: 'Application submitted',
          status: app.status as string,
          date: app.applied_at as string,
        }))
      );
    }
  };

  const fetchCorporateStats = async (userId: string) => {
    const [activeResult, totalAppsResult, shortlistedAppsResult, recentAssignResult] = await Promise.all([
      supabase.from('assignments').select('id', { count: 'exact', head: true }).eq('created_by', userId).eq('status', 'open'),
      supabase
        .from('applications')
        .select('id', { count: 'exact', head: true })
        .in('assignment_id',
          (await supabase.from('assignments').select('id').eq('created_by', userId)).data?.map((a: { id: string }) => a.id) || []
        ),
      supabase
        .from('applications')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'shortlisted')
        .in('assignment_id',
          (await supabase.from('assignments').select('id').eq('created_by', userId)).data?.map((a: { id: string }) => a.id) || []
        ),
      supabase
        .from('assignments')
        .select('id, title, status, created_at, applications(count)')
        .eq('created_by', userId)
        .order('created_at', { ascending: false })
        .limit(5),
    ]);

    const allAssignments = (await supabase.from('assignments').select('id', { count: 'exact', head: true }).eq('created_by', userId));

    setStats({
      stat1: activeResult.count ?? 0,
      stat2: totalAppsResult.count ?? 0,
      stat3: shortlistedAppsResult.count ?? 0,
      stat4: allAssignments.count ?? 0,
    });

    if (recentAssignResult.data) {
      setRecentItems(
        recentAssignResult.data.map((a: Record<string, unknown>) => ({
          id: a.id as string,
          type: 'assignment' as const,
          title: a.title as string,
          subtitle: `${((a.applications as Array<{ count: number }>)?.[0]?.count ?? 0)} applications`,
          status: a.status as string,
          date: a.created_at as string,
        }))
      );
    }
  };

  return { stats, recentItems, loading };
}
