import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Profile, GamificationPoint, UserBadge, LeaderboardEntry } from '../types';

const ACTION_LABELS: Record<string, string> = {
  post_created: 'Created a post',
  assignment_posted: 'Posted an assignment',
  application_sent: 'Applied to assignment',
  event_hosted: 'Hosted an event',
  content_published: 'Published content',
};

export function useGamification(profile: Profile | null) {
  const [totalPoints, setTotalPoints] = useState(0);
  const [recentPoints, setRecentPoints] = useState<GamificationPoint[]>([]);
  const [badges, setBadges] = useState<UserBadge[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [myRank, setMyRank] = useState<number | null>(null);

  useEffect(() => {
    if (!profile) return;

    const fetchData = async () => {
      setLoading(true);

      const [pointsRes, badgesRes, leaderboardRes] = await Promise.all([
        supabase
          .from('gamification_points')
          .select('*')
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('user_badges')
          .select('*')
          .eq('user_id', profile.id)
          .order('earned_at', { ascending: false }),
        supabase.rpc('get_leaderboard', { lim: 50 }),
      ]);

      if (pointsRes.data) {
        setRecentPoints(pointsRes.data);
        setTotalPoints(pointsRes.data.reduce((sum: number, p: GamificationPoint) => sum + p.points, 0));
      }

      if (badgesRes.data) setBadges(badgesRes.data);

      if (leaderboardRes.data) {
        setLeaderboard(leaderboardRes.data);
        const rank = leaderboardRes.data.findIndex(
          (e: LeaderboardEntry) => e.user_id === profile.id
        );
        setMyRank(rank >= 0 ? rank + 1 : null);
      }

      setLoading(false);
    };

    fetchData();
  }, [profile]);

  const getActionLabel = (action: string) => ACTION_LABELS[action] || action;

  return {
    totalPoints,
    recentPoints,
    badges,
    leaderboard,
    myRank,
    loading,
    getActionLabel,
  };
}
