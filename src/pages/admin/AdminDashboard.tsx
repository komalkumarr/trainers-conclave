import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, Briefcase, ShieldCheck, UserPlus, ArrowRight, Clock,
  Loader2, Crown, FileText, Award, BarChart2, AlertTriangle, Settings
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';

interface AdminStats {
  totalUsers: number;
  activeAssignments: number;
  pendingVerifications: number;
  recentRegistrations: number;
}

interface RecentLog {
  id: string;
  action: string;
  target_type: string;
  details: Record<string, unknown>;
  created_at: string;
  profiles: { full_name: string } | null;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0, activeAssignments: 0, pendingVerifications: 0, recentRegistrations: 0,
  });
  const [recentLogs, setRecentLogs] = useState<RecentLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const [usersRes, assignmentsRes, verificationsRes, recentUsersRes, logsRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('assignments').select('id', { count: 'exact', head: true }).eq('status', 'open'),
        supabase.from('trainer_profiles').select('user_id', { count: 'exact', head: true }).eq('verification_status', 'pending'),
        supabase.from('profiles').select('id', { count: 'exact', head: true })
          .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
        supabase.from('audit_logs').select('*, profiles(full_name)')
          .order('created_at', { ascending: false }).limit(5),
      ]);

      setStats({
        totalUsers: usersRes.count ?? 0,
        activeAssignments: assignmentsRes.count ?? 0,
        pendingVerifications: verificationsRes.count ?? 0,
        recentRegistrations: recentUsersRes.count ?? 0,
      });

      if (logsRes.data) {
        setRecentLogs(logsRes.data as unknown as RecentLog[]);
      }

      setLoading(false);
    };

    fetchStats();
  }, []);

  const statCards = [
    { label: 'Total Users', value: stats.totalUsers, icon: Users, gradient: 'from-primary-500 to-primary-600' },
    { label: 'Active Assignments', value: stats.activeAssignments, icon: Briefcase, gradient: 'from-secondary-500 to-secondary-600' },
    { label: 'Pending Verifications', value: stats.pendingVerifications, icon: ShieldCheck, gradient: 'from-warning-500 to-warning-600' },
    { label: 'New Users (7d)', value: stats.recentRegistrations, icon: UserPlus, gradient: 'from-success-500 to-success-600' },
  ];

  const quickActions = [
    { label: 'Analytics', href: '/dashboard/admin/analytics', description: 'Real-time platform-wide analytics.', icon: BarChart2 },
    { label: 'User Management', href: '/dashboard/admin/users', description: 'View and manage all platform users.', icon: Users },
    { label: 'Verification Queue', href: '/dashboard/admin/verifications', description: 'Review pending trainer verifications.', icon: ShieldCheck },
    { label: 'Assignment Moderation', href: '/dashboard/admin/assignments', description: 'Monitor and moderate assignments.', icon: Briefcase },
    { label: 'Awards Management', href: '/dashboard/admin/awards', description: 'Grant and manage platform awards.', icon: Award },
    { label: 'Content Moderation', href: '/dashboard/admin/content', description: 'Review and remove inappropriate content.', icon: AlertTriangle },
    { label: 'Subscription Management', href: '/dashboard/admin/subscriptions', description: 'Manage plans and user subscriptions.', icon: Crown },
    { label: 'Platform Settings', href: '/dashboard/admin/settings', description: 'Configure commission rates and settings.', icon: Settings },
  ];

  const formatRelativeDate = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-800">Admin Dashboard</h1>
        <p className="text-neutral-500 mt-1">Platform overview and management tools.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <Card key={stat.label} padding="md">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-neutral-500">{stat.label}</p>
                <p className="text-2xl font-bold text-neutral-800 mt-1">
                  {stat.value.toLocaleString()}
                </p>
              </div>
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center shrink-0`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-neutral-800">Recent Admin Activity</h2>
            <Link
              to="/dashboard/admin/audit-log"
              className="text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors"
            >
              View all
            </Link>
          </div>

          {recentLogs.length > 0 ? (
            <Card padding="none">
              <div className="divide-y divide-neutral-100">
                {recentLogs.map((log) => (
                  <div key={log.id} className="flex items-center gap-4 px-5 py-4">
                    <div className="w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4 text-neutral-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-neutral-800 truncate">
                        {log.action.replace(/_/g, ' ')}
                      </p>
                      <p className="text-xs text-neutral-400">
                        by {log.profiles?.full_name || 'Unknown'} on {log.target_type}
                      </p>
                    </div>
                    <span className="text-xs text-neutral-400 flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" />
                      {formatRelativeDate(log.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Card padding="lg">
              <div className="text-center py-8">
                <div className="w-12 h-12 rounded-xl bg-neutral-100 flex items-center justify-center mx-auto mb-3">
                  <Clock className="w-6 h-6 text-neutral-400" />
                </div>
                <p className="text-sm text-neutral-500">No admin activity yet.</p>
              </div>
            </Card>
          )}
        </div>

        <div>
          <h2 className="text-lg font-semibold text-neutral-800 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            {quickActions.map((action) => (
              <Link key={action.href} to={action.href}>
                <Card hover padding="sm" className="group">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary-50 flex items-center justify-center shrink-0 group-hover:bg-primary-100 transition-colors">
                      <action.icon className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-neutral-800 group-hover:text-primary-600 transition-colors text-sm">
                        {action.label}
                      </h3>
                      <p className="text-xs text-neutral-500 mt-0.5">{action.description}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-neutral-300 group-hover:text-primary-500 shrink-0 mt-1 transition-colors" />
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          {stats.pendingVerifications > 0 && (
            <Link to="/dashboard/admin/verifications">
              <Card padding="md" className="mt-4 bg-warning-50 border-warning-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-warning-100 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-warning-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-warning-800">
                      {stats.pendingVerifications} pending verification{stats.pendingVerifications !== 1 ? 's' : ''}
                    </p>
                    <p className="text-xs text-warning-600">Requires your attention</p>
                  </div>
                  <Badge variant="warning" size="sm">{stats.pendingVerifications}</Badge>
                </div>
              </Card>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
