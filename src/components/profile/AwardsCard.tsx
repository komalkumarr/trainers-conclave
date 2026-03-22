import { useState, useEffect } from 'react';
import { Award, Trophy, Medal, Star, ShieldCheck, Zap } from 'lucide-react';
import { useAwards } from '../../hooks/useAwards';
import type { Award as AwardType } from '../../types';

const ICON_MAP: Record<string, typeof Award> = {
  Award, Trophy, Medal, Star, ShieldCheck, Zap,
};

function AwardIconComponent({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICON_MAP[icon] || Award;
  return <Icon className={className} />;
}

interface AwardsCardProps {
  userId: string;
}

export default function AwardsCard({ userId }: AwardsCardProps) {
  const { fetchAwardsForUser } = useAwards(null);
  const [awards, setAwards] = useState<AwardType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAwardsForUser(userId).then((data) => {
      setAwards(data);
      setLoading(false);
    });
  }, [userId, fetchAwardsForUser]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-neutral-200 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="w-4 h-4 text-yellow-500" />
          <div className="h-4 w-36 bg-neutral-100 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[1, 2].map((i) => (
            <div key={i} className="flex items-start gap-3 bg-neutral-50 border border-neutral-100 rounded-xl p-3">
              <div className="w-9 h-9 rounded-lg bg-neutral-200 animate-pulse shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="h-3 w-3/4 bg-neutral-200 rounded animate-pulse" />
                <div className="h-2.5 w-1/2 bg-neutral-100 rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (awards.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Trophy className="w-4 h-4 text-yellow-500" />
        <h3 className="font-semibold text-neutral-800">Awards & Recognition</h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {awards.map((award) => (
          <div key={award.id} className="flex items-start gap-3 bg-gradient-to-br from-yellow-50 to-amber-50 border border-yellow-100 rounded-xl p-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shrink-0">
              <AwardIconComponent icon={award.icon} className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="font-medium text-neutral-800 text-sm leading-snug">{award.title}</p>
              {award.description && (
                <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2">{award.description}</p>
              )}
              <p className="text-xs text-amber-600 mt-1">
                {new Date(award.awarded_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
