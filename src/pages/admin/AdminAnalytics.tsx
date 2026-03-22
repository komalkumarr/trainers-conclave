import { RefreshCw, Loader2, Users, Briefcase, FileText, Store, Calendar, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAnalytics } from '../../hooks/useAnalytics';
import Card from '../../components/ui/Card';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';

function StatCard({
  label,
  value,
  icon: Icon,
  color,
  sub,
  trend,
}: {
  label: string;
  value: number | string;
  icon: typeof Users;
  color: string;
  sub?: string;
  trend?: 'up' | 'down' | 'neutral';
}) {
  const colorMap: Record<string, string> = {
    blue: 'from-blue-500 to-blue-700',
    green: 'from-success-500 to-success-700',
    amber: 'from-amber-400 to-amber-600',
    red: 'from-error-500 to-error-700',
    teal: 'from-teal-500 to-teal-700',
    neutral: 'from-neutral-500 to-neutral-700',
  };
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  const trendColor = trend === 'up' ? 'text-success-600' : trend === 'down' ? 'text-error-600' : 'text-neutral-400';

  return (
    <Card padding="md">
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorMap[color] || colorMap.neutral} flex items-center justify-center shrink-0`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-neutral-500 font-medium uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold text-neutral-800 mt-0.5">{typeof value === 'number' ? value.toLocaleString() : value}</p>
          {sub && (
            <div className={`flex items-center gap-1 mt-0.5 text-xs ${trendColor}`}>
              <TrendIcon className="w-3 h-3" />
              <span>{sub}</span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

function MiniBarChart({ data, label }: { data: Array<{ week_start: string; count: number }>; label: string }) {
  if (!data || data.length === 0) return null;
  const sorted = [...data].sort((a, b) => new Date(a.week_start).getTime() - new Date(b.week_start).getTime());
  const max = Math.max(...sorted.map((d) => Number(d.count)), 1);

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-neutral-700">{label}</h3>
      <div className="flex items-end gap-1.5 h-24">
        {sorted.map((d, i) => {
          const height = Math.max((Number(d.count) / max) * 100, 4);
          const date = new Date(d.week_start);
          const weekLabel = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
              <div className="relative w-full">
                <div
                  className="w-full bg-primary-500 rounded-t-md transition-all hover:bg-primary-600 group-hover:opacity-90"
                  style={{ height: `${height}%`, minHeight: '4px' }}
                />
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-neutral-800 text-white text-xs px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none z-10">
                  {d.count}
                </div>
              </div>
              <span className="text-xs text-neutral-400 leading-none">{weekLabel}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DonutSegment({ value, total, color, label }: { value: number; total: number; color: string; label: string }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className={`w-3 h-3 rounded-full ${color} shrink-0`} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-neutral-600 truncate">{label}</span>
          <span className="text-xs font-semibold text-neutral-800 ml-2">{value.toLocaleString()} <span className="font-normal text-neutral-400">({pct}%)</span></span>
        </div>
        <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
          <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}

export default function AdminAnalytics() {
  const { profile } = useAuth();
  const { analytics, loading, error, refresh } = useAnalytics(profile);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20">
        <p className="text-error-600 mb-4">{error}</p>
        <Button variant="outline" onClick={refresh}>Try Again</Button>
      </div>
    );
  }

  if (!analytics) return null;

  const totalUsers = analytics.total_users;
  const weekGrowth = analytics.new_users_last_week > 0
    ? Math.round(((analytics.new_users_this_week - analytics.new_users_last_week) / analytics.new_users_last_week) * 100)
    : 0;

  const totalSubs = analytics.subscriptions_free + analytics.subscriptions_premium_trainer + analytics.subscriptions_corporate_premium + analytics.subscriptions_vendor_premium;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">Platform Analytics</h1>
          <p className="text-neutral-500 mt-1">Real-time insights across the entire platform.</p>
        </div>
        <Button variant="outline" size="sm" icon={<RefreshCw className="w-4 h-4" />} onClick={refresh}>Refresh</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Users"
          value={analytics.total_users}
          icon={Users}
          color="blue"
          sub={`+${analytics.new_users_this_week} this week`}
          trend={weekGrowth > 0 ? 'up' : weekGrowth < 0 ? 'down' : 'neutral'}
        />
        <StatCard
          label="Total Assignments"
          value={analytics.total_assignments}
          icon={Briefcase}
          color="amber"
          sub={`${analytics.open_assignments} currently open`}
          trend="neutral"
        />
        <StatCard
          label="Total Applications"
          value={analytics.total_applications}
          icon={FileText}
          color="teal"
        />
        <StatCard
          label="Marketplace Products"
          value={analytics.total_marketplace_products}
          icon={Store}
          color="green"
          sub={`${analytics.total_marketplace_orders} orders`}
          trend="neutral"
        />
        <StatCard
          label="Total Events"
          value={analytics.total_events}
          icon={Calendar}
          color="neutral"
        />
        <StatCard
          label="Active Connections"
          value={analytics.total_connections}
          icon={Users}
          color="blue"
        />
        <StatCard
          label="Platform Revenue"
          value={`₹${Number(analytics.total_marketplace_revenue).toLocaleString('en-IN')}`}
          icon={TrendingUp}
          color="green"
          sub={`₹${Number(analytics.total_commission).toLocaleString('en-IN')} commission earned`}
          trend="neutral"
        />
        <StatCard
          label="Total Posts"
          value={analytics.total_posts}
          icon={FileText}
          color="neutral"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card padding="lg">
          <MiniBarChart
            data={analytics.registrations_by_week || []}
            label="New User Registrations (Last 8 Weeks)"
          />
        </Card>
        <Card padding="lg">
          <MiniBarChart
            data={analytics.assignments_by_week || []}
            label="New Assignments Posted (Last 8 Weeks)"
          />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card padding="lg">
          <h3 className="text-sm font-semibold text-neutral-700 mb-4">User Role Distribution</h3>
          <div className="space-y-3">
            <DonutSegment value={analytics.trainers} total={totalUsers} color="bg-primary-500" label="Trainers" />
            <DonutSegment value={analytics.corporates} total={totalUsers} color="bg-amber-400" label="Corporates" />
            <DonutSegment value={analytics.vendors} total={totalUsers} color="bg-teal-500" label="Vendors" />
          </div>
        </Card>

        <Card padding="lg">
          <h3 className="text-sm font-semibold text-neutral-700 mb-4">Subscription Distribution</h3>
          <div className="space-y-3">
            <DonutSegment value={analytics.subscriptions_free} total={totalSubs} color="bg-neutral-400" label="Free" />
            <DonutSegment value={analytics.subscriptions_premium_trainer} total={totalSubs} color="bg-primary-500" label="Premium Trainer" />
            <DonutSegment value={analytics.subscriptions_corporate_premium} total={totalSubs} color="bg-amber-400" label="Corporate Premium" />
            <DonutSegment value={analytics.subscriptions_vendor_premium} total={totalSubs} color="bg-teal-500" label="Vendor Premium" />
          </div>
        </Card>
      </div>

      {analytics.top_trainers && analytics.top_trainers.length > 0 && (
        <Card padding="lg">
          <h3 className="text-sm font-semibold text-neutral-700 mb-4">Top Trainers by Applications</h3>
          <div className="space-y-3">
            {analytics.top_trainers.map((trainer, idx) => (
              <div key={trainer.id} className="flex items-center gap-4">
                <div className="w-7 text-center">
                  <span className={`text-sm font-bold ${idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-neutral-400' : idx === 2 ? 'text-amber-600' : 'text-neutral-300'}`}>
                    #{idx + 1}
                  </span>
                </div>
                <Avatar src={trainer.avatar_url} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-neutral-800 truncate">{trainer.full_name}</p>
                </div>
                <div className="text-right">
                  <span className="text-sm font-semibold text-neutral-800">{trainer.application_count}</span>
                  <p className="text-xs text-neutral-400">applications</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
