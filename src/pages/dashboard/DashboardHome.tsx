import { Briefcase, Users, TrendingUp, CheckCircle, ArrowRight, Clock, FileText, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useDashboardStats } from '../../hooks/useDashboardStats';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import AdminDashboard from '../admin/AdminDashboard';
import type { UserRole } from '../../types';

interface StatConfig {
  label: string;
  key: 'stat1' | 'stat2' | 'stat3' | 'stat4';
  icon: typeof Briefcase;
  color: string;
  prefix?: string;
}

const statsConfig: Record<string, StatConfig[]> = {
  trainer: [
    { label: 'Applications Sent', key: 'stat1', icon: FileText, color: 'from-primary-500 to-primary-600' },
    { label: 'Open Assignments', key: 'stat2', icon: Briefcase, color: 'from-secondary-500 to-secondary-600' },
    { label: 'Shortlisted', key: 'stat3', icon: TrendingUp, color: 'from-accent-500 to-accent-600' },
    { label: 'Accepted', key: 'stat4', icon: CheckCircle, color: 'from-success-500 to-success-600' },
  ],
  corporate: [
    { label: 'Active Assignments', key: 'stat1', icon: Briefcase, color: 'from-primary-500 to-primary-600' },
    { label: 'Applications Received', key: 'stat2', icon: FileText, color: 'from-secondary-500 to-secondary-600' },
    { label: 'Shortlisted', key: 'stat3', icon: Users, color: 'from-accent-500 to-accent-600' },
    { label: 'Total Assignments', key: 'stat4', icon: TrendingUp, color: 'from-warning-500 to-warning-600' },
  ],
  vendor: [
    { label: 'Marketplace Listings', key: 'stat1', icon: Briefcase, color: 'from-primary-500 to-primary-600' },
    { label: 'Page Views', key: 'stat2', icon: TrendingUp, color: 'from-secondary-500 to-secondary-600' },
    { label: 'Inquiries', key: 'stat3', icon: Users, color: 'from-accent-500 to-accent-600' },
    { label: 'Messages', key: 'stat4', icon: FileText, color: 'from-warning-500 to-warning-600' },
  ],
  admin: [
    { label: 'Total Users', key: 'stat1', icon: Users, color: 'from-primary-500 to-primary-600' },
    { label: 'Active Assignments', key: 'stat2', icon: Briefcase, color: 'from-secondary-500 to-secondary-600' },
    { label: 'Revenue', key: 'stat3', icon: TrendingUp, color: 'from-accent-500 to-accent-600', prefix: '\u20B9' },
    { label: 'Support Tickets', key: 'stat4', icon: FileText, color: 'from-warning-500 to-warning-600' },
  ],
};

const quickActionsByRole: Record<UserRole, { label: string; href: string; description: string }[]> = {
  trainer: [
    { label: 'Complete Your Profile', href: '/dashboard/profile', description: 'Add expertise, bio, and certifications to stand out.' },
    { label: 'Browse Assignments', href: '/dashboard/assignments', description: 'Find corporate training opportunities near you.' },
    { label: 'Grow Your Network', href: '/dashboard/network', description: 'Connect with fellow trainers and corporates.' },
  ],
  corporate: [
    { label: 'Complete Company Profile', href: '/dashboard/profile', description: 'Add your company details to attract top trainers.' },
    { label: 'Post an Assignment', href: '/dashboard/assignments/new', description: 'Create your first training assignment.' },
    { label: 'Browse Trainers', href: '/dashboard/trainers', description: 'Discover verified corporate trainers.' },
  ],
  vendor: [
    { label: 'Complete Company Profile', href: '/dashboard/profile', description: 'Showcase your services and products.' },
    { label: 'Visit Marketplace', href: '/dashboard/marketplace', description: 'List your products for trainers and corporates.' },
    { label: 'Browse Events', href: '/dashboard/events', description: 'Find relevant industry events.' },
  ],
  admin: [
    { label: 'Manage Users', href: '/dashboard/admin/users', description: 'Review and manage platform users.' },
    { label: 'Verification Queue', href: '/dashboard/admin/verifications', description: 'Review pending trainer verifications.' },
    { label: 'Manage Subscriptions', href: '/dashboard/admin/subscriptions', description: 'Configure plans and subscriptions.' },
  ],
};

const STATUS_VARIANTS: Record<string, 'success' | 'warning' | 'error' | 'neutral' | 'primary'> = {
  open: 'success',
  in_review: 'warning',
  shortlisted: 'primary',
  paused: 'neutral',
  closed: 'error',
  pending: 'warning',
  reviewed: 'primary',
  accepted: 'success',
  rejected: 'error',
};

export default function DashboardHome() {
  const { profile } = useAuth();
  const { stats, recentItems, loading } = useDashboardStats(profile);

  const role = (profile?.role || 'trainer') as UserRole;

  if (role === 'admin') {
    return <AdminDashboard />;
  }
  const currentStats = statsConfig[role] || statsConfig.trainer;
  const quickActions = quickActionsByRole[role];

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const formatRelativeDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-800">
          {greeting()}, {profile?.full_name?.split(' ')[0] || 'there'}
        </h1>
        <p className="text-neutral-500 mt-1">Here's what's happening with your account.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {currentStats.map((stat) => (
          <Card key={stat.label} padding="md">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-neutral-500">{stat.label}</p>
                {loading ? (
                  <div className="h-8 mt-1 flex items-center">
                    <Loader2 className="w-5 h-5 text-neutral-300 animate-spin" />
                  </div>
                ) : (
                  <p className="text-2xl font-bold text-neutral-800 mt-1">
                    {stat.prefix || ''}{stats[stat.key].toLocaleString()}
                  </p>
                )}
              </div>
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shrink-0`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-neutral-800">Recent Activity</h2>
            <Link
              to="/dashboard/assignments"
              className="text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors"
            >
              View all
            </Link>
          </div>

          {loading ? (
            <Card padding="lg">
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
              </div>
            </Card>
          ) : recentItems.length > 0 ? (
            <Card padding="none">
              <div className="divide-y divide-neutral-100">
                {recentItems.map((item) => (
                  <Link
                    key={item.id}
                    to={item.type === 'assignment' ? `/dashboard/assignments/${item.id}` : `/dashboard/assignments`}
                    className="flex items-center gap-4 px-5 py-4 hover:bg-neutral-50 transition-colors"
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      item.type === 'assignment' ? 'bg-primary-50' : 'bg-secondary-50'
                    }`}>
                      {item.type === 'assignment'
                        ? <Briefcase className="w-4 h-4 text-primary-600" />
                        : <FileText className="w-4 h-4 text-secondary-600" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-neutral-800 truncate">{item.title}</p>
                      <p className="text-xs text-neutral-400">{item.subtitle}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <Badge variant={STATUS_VARIANTS[item.status] || 'neutral'} size="sm">
                        {item.status.replace('_', ' ')}
                      </Badge>
                      <span className="text-xs text-neutral-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatRelativeDate(item.date)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          ) : (
            <Card padding="lg">
              <div className="text-center py-8">
                <div className="w-12 h-12 rounded-xl bg-neutral-100 flex items-center justify-center mx-auto mb-3">
                  <Clock className="w-6 h-6 text-neutral-400" />
                </div>
                <p className="text-sm text-neutral-500">No recent activity yet.</p>
                <p className="text-xs text-neutral-400 mt-1">
                  {role === 'trainer' ? 'Browse assignments to get started.' : 'Post an assignment to start receiving applications.'}
                </p>
              </div>
            </Card>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-neutral-800">Quick Actions</h2>
            <Badge variant="primary" size="sm">Get Started</Badge>
          </div>
          <div className="space-y-3">
            {quickActions.map((action) => (
              <Link key={action.href} to={action.href}>
                <Card hover padding="sm" className="group">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-neutral-800 group-hover:text-primary-600 transition-colors mb-1">
                        {action.label}
                      </h3>
                      <p className="text-sm text-neutral-500">{action.description}</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-neutral-300 group-hover:text-primary-500 shrink-0 mt-0.5 transition-colors" />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
