import { Trophy, Medal, Star, Zap, Award, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useGamification } from '../../hooks/useGamification';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import type { LeaderboardEntry, UserBadge, GamificationPoint } from '../../types';

const BADGE_ICONS: Record<string, typeof Trophy> = {
  first_post: Star,
  ten_applications: Medal,
  verified_trainer: Award,
};

const ACTION_POINTS: Record<string, number> = {
  post_created: 5,
  assignment_posted: 10,
  application_sent: 3,
  event_hosted: 15,
  content_published: 8,
};

export default function LeaderboardPage() {
  const { profile } = useAuth();
  const { totalPoints, recentPoints, badges, leaderboard, myRank, loading, getActionLabel } = useGamification(profile);

  const rankColors = ['from-yellow-400 to-yellow-600', 'from-neutral-300 to-neutral-500', 'from-amber-500 to-amber-700'];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-800">Leaderboard & Points</h1>
        <p className="text-neutral-500 mt-1">Earn points by being active on the platform.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card padding="md">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Total Points</p>
              <p className="text-2xl font-bold text-neutral-800">{totalPoints.toLocaleString()}</p>
            </div>
          </div>
        </Card>
        <Card padding="md">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Your Rank</p>
              <p className="text-2xl font-bold text-neutral-800">#{myRank || '-'}</p>
            </div>
          </div>
        </Card>
        <Card padding="md">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center">
              <Award className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Badges Earned</p>
              <p className="text-2xl font-bold text-neutral-800">{badges.length}</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <h2 className="text-lg font-semibold text-neutral-800 mb-4">Top Contributors</h2>
          <Card padding="none">
            <div className="divide-y divide-neutral-100">
              {leaderboard.length === 0 ? (
                <div className="p-8 text-center text-neutral-500">No leaderboard data yet.</div>
              ) : (
                leaderboard.map((entry: LeaderboardEntry, idx: number) => {
                  const isMe = entry.user_id === profile?.id;
                  return (
                    <div
                      key={entry.user_id}
                      className={`flex items-center gap-4 px-5 py-3.5 ${isMe ? 'bg-primary-50' : ''}`}
                    >
                      <div className="w-8 text-center shrink-0">
                        {idx < 3 ? (
                          <div className={`w-7 h-7 rounded-full bg-gradient-to-br ${rankColors[idx]} flex items-center justify-center mx-auto`}>
                            <span className="text-xs font-bold text-white">{idx + 1}</span>
                          </div>
                        ) : (
                          <span className="text-sm font-semibold text-neutral-400">{idx + 1}</span>
                        )}
                      </div>
                      <Avatar src={entry.avatar_url} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate ${isMe ? 'text-primary-700' : 'text-neutral-800'}`}>
                          {entry.full_name} {isMe && '(You)'}
                        </p>
                        <p className="text-xs text-neutral-400 capitalize">{entry.role}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {entry.badge_count > 0 && (
                          <Badge variant="accent" size="sm">{entry.badge_count} badges</Badge>
                        )}
                        <span className="text-sm font-bold text-neutral-800">{Number(entry.total_points).toLocaleString()} pts</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-neutral-800 mb-4">Your Badges</h2>
            {badges.length === 0 ? (
              <Card padding="md">
                <p className="text-sm text-neutral-500 text-center">No badges earned yet. Stay active to earn badges!</p>
              </Card>
            ) : (
              <div className="space-y-2">
                {badges.map((b: UserBadge) => {
                  const Icon = BADGE_ICONS[b.badge_key] || Award;
                  return (
                    <Card key={b.id} padding="sm">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-accent-50 flex items-center justify-center">
                          <Icon className="w-4 h-4 text-accent-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-neutral-800">{b.badge_label}</p>
                          <p className="text-xs text-neutral-400">{new Date(b.earned_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-lg font-semibold text-neutral-800 mb-4">How to Earn Points</h2>
            <Card padding="md">
              <div className="space-y-2.5">
                {Object.entries(ACTION_POINTS).map(([action, pts]) => (
                  <div key={action} className="flex items-center justify-between text-sm">
                    <span className="text-neutral-600">{getActionLabel(action)}</span>
                    <Badge variant="primary" size="sm">+{pts} pts</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-neutral-800 mb-4">Recent Activity</h2>
            {recentPoints.length === 0 ? (
              <Card padding="md">
                <p className="text-sm text-neutral-500 text-center">No point activity yet.</p>
              </Card>
            ) : (
              <div className="space-y-2">
                {recentPoints.slice(0, 8).map((p: GamificationPoint) => (
                  <Card key={p.id} padding="sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Zap className="w-3.5 h-3.5 text-yellow-500" />
                        <span className="text-sm text-neutral-600">{getActionLabel(p.action)}</span>
                      </div>
                      <span className="text-sm font-semibold text-success-600">+{p.points}</span>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
