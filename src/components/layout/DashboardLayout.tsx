import { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  User, Briefcase, Users, MessageSquare,
  Settings, LogOut, Menu, X, Store, Calendar, Crown,
  ShieldCheck, FileText, CreditCard, Rss, BookOpen, Trophy, Award,
  BarChart2, AlertTriangle, Search, Zap, TrendingUp
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useMessages } from '../../hooks/useMessages';
import { useConnections } from '../../hooks/useConnections';
import NotificationDropdown from '../notifications/NotificationDropdown';
import Avatar from '../ui/Avatar';
import type { UserRole } from '../../types';

interface NavItem {
  label: string;
  href: string;
  icon: typeof Rss;
  color?: string;
  section?: string;
}

const navByRole: Record<UserRole, NavItem[]> = {
  trainer: [
    { label: 'Feed', href: '/dashboard/feed', icon: Rss, color: 'text-cyan-400', section: 'community' },
    { label: 'My Network', href: '/dashboard/network', icon: Users, color: 'text-emerald-400', section: 'community' },
    { label: 'Messages', href: '/dashboard/messages', icon: MessageSquare, color: 'text-sky-400', section: 'community' },
    { label: 'My Profile', href: '/dashboard/profile', icon: User, color: 'text-violet-400', section: 'work' },
    { label: 'Assignments', href: '/dashboard/assignments', icon: Briefcase, color: 'text-amber-400', section: 'work' },
    { label: 'Events', href: '/dashboard/events', icon: Calendar, color: 'text-rose-400', section: 'work' },
    { label: 'Marketplace', href: '/dashboard/marketplace', icon: Store, color: 'text-orange-400', section: 'work' },
    { label: 'Content', href: '/dashboard/content', icon: BookOpen, color: 'text-teal-400', section: 'explore' },
    { label: 'Leaderboard', href: '/dashboard/leaderboard', icon: Trophy, color: 'text-yellow-400', section: 'explore' },
    { label: 'Subscription', href: '/dashboard/subscription', icon: CreditCard, color: 'text-pink-400', section: 'account' },
  ],
  corporate: [
    { label: 'Feed', href: '/dashboard/feed', icon: Rss, color: 'text-cyan-400', section: 'community' },
    { label: 'My Network', href: '/dashboard/network', icon: Users, color: 'text-emerald-400', section: 'community' },
    { label: 'Messages', href: '/dashboard/messages', icon: MessageSquare, color: 'text-sky-400', section: 'community' },
    { label: 'Company Profile', href: '/dashboard/profile', icon: User, color: 'text-violet-400', section: 'work' },
    { label: 'Post Assignment', href: '/dashboard/assignments/new', icon: Zap, color: 'text-amber-400', section: 'work' },
    { label: 'My Assignments', href: '/dashboard/assignments', icon: Briefcase, color: 'text-orange-400', section: 'work' },
    { label: 'Find Trainers', href: '/dashboard/trainers', icon: TrendingUp, color: 'text-emerald-400', section: 'work' },
    { label: 'Events', href: '/dashboard/events', icon: Calendar, color: 'text-rose-400', section: 'work' },
    { label: 'Marketplace', href: '/dashboard/marketplace', icon: Store, color: 'text-teal-400', section: 'explore' },
    { label: 'Content', href: '/dashboard/content', icon: BookOpen, color: 'text-sky-400', section: 'explore' },
    { label: 'Subscription', href: '/dashboard/subscription', icon: CreditCard, color: 'text-pink-400', section: 'account' },
  ],
  vendor: [
    { label: 'Feed', href: '/dashboard/feed', icon: Rss, color: 'text-cyan-400', section: 'community' },
    { label: 'My Network', href: '/dashboard/network', icon: Users, color: 'text-emerald-400', section: 'community' },
    { label: 'Messages', href: '/dashboard/messages', icon: MessageSquare, color: 'text-sky-400', section: 'community' },
    { label: 'Company Profile', href: '/dashboard/profile', icon: User, color: 'text-violet-400', section: 'work' },
    { label: 'Post Assignment', href: '/dashboard/assignments/new', icon: Zap, color: 'text-amber-400', section: 'work' },
    { label: 'My Assignments', href: '/dashboard/assignments', icon: Briefcase, color: 'text-orange-400', section: 'work' },
    { label: 'Events', href: '/dashboard/events', icon: Calendar, color: 'text-rose-400', section: 'work' },
    { label: 'Marketplace', href: '/dashboard/marketplace', icon: Store, color: 'text-teal-400', section: 'explore' },
    { label: 'Subscription', href: '/dashboard/subscription', icon: CreditCard, color: 'text-pink-400', section: 'account' },
  ],
  admin: [
    { label: 'Feed', href: '/dashboard/feed', icon: Rss, color: 'text-cyan-400', section: 'community' },
    { label: 'Dashboard', href: '/dashboard/admin', icon: BarChart2, color: 'text-emerald-400', section: 'admin' },
    { label: 'Analytics', href: '/dashboard/admin/analytics', icon: TrendingUp, color: 'text-sky-400', section: 'admin' },
    { label: 'Users', href: '/dashboard/admin/users', icon: Users, color: 'text-violet-400', section: 'admin' },
    { label: 'Verifications', href: '/dashboard/admin/verifications', icon: ShieldCheck, color: 'text-emerald-400', section: 'admin' },
    { label: 'Assignments', href: '/dashboard/admin/assignments', icon: Briefcase, color: 'text-amber-400', section: 'admin' },
    { label: 'Awards', href: '/dashboard/admin/awards', icon: Award, color: 'text-yellow-400', section: 'admin' },
    { label: 'Content', href: '/dashboard/admin/content', icon: AlertTriangle, color: 'text-orange-400', section: 'admin' },
    { label: 'Subscriptions', href: '/dashboard/admin/subscriptions', icon: Crown, color: 'text-pink-400', section: 'admin' },
    { label: 'Platform Settings', href: '/dashboard/admin/settings', icon: Settings, color: 'text-teal-400', section: 'admin' },
    { label: 'Audit Log', href: '/dashboard/admin/audit-log', icon: FileText, color: 'text-rose-400', section: 'admin' },
  ],
};

const sectionLabels: Record<string, string> = {
  community: 'Community',
  work: 'Work',
  explore: 'Explore',
  account: 'Account',
  admin: 'Administration',
};

const roleColors: Record<UserRole, { bg: string; text: string; dot: string; headerText: string }> = {
  trainer: { bg: 'bg-cyan-500/20', text: 'text-cyan-300', dot: 'bg-cyan-400', headerText: 'text-cyan-600' },
  corporate: { bg: 'bg-amber-500/20', text: 'text-amber-300', dot: 'bg-amber-400', headerText: 'text-amber-600' },
  vendor: { bg: 'bg-emerald-500/20', text: 'text-emerald-300', dot: 'bg-emerald-400', headerText: 'text-emerald-600' },
  admin: { bg: 'bg-rose-500/20', text: 'text-rose-300', dot: 'bg-rose-400', headerText: 'text-rose-600' },
};

const roleLabels: Record<UserRole, string> = {
  trainer: 'Trainer',
  corporate: 'Corporate',
  vendor: 'Vendor',
  admin: 'Admin',
};

export default function DashboardLayout() {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { totalUnread: unreadMessages } = useMessages(profile);
  const { pendingReceived } = useConnections(profile);

  const role = (profile?.role || 'trainer') as UserRole;
  const navItems = navByRole[role];

  const badgeCounts: Record<string, number> = {
    '/dashboard/messages': unreadMessages,
    '/dashboard/network': pendingReceived.length,
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const isActive = (href: string) =>
    location.pathname === href ||
    (href !== '/dashboard' && href !== '/dashboard/feed' && location.pathname.startsWith(href + '/'));

  const sections = [...new Set(navItems.map((i) => i.section))];

  const currentPageLabel = navItems.find((item) => isActive(item.href))?.label || 'Feed';

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between h-16 px-4 border-b border-white/10">
        <Link to="/dashboard/feed" className="flex items-center gap-2.5" onClick={() => setSidebarOpen(false)}>
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-400 to-sky-600 flex items-center justify-center shadow-lg">
            <Rss className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold text-white leading-tight tracking-wide">Trainers</div>
            <div className="text-xs text-white/50 leading-tight tracking-widest uppercase">Conclave</div>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-white/40 hover:text-white/80 hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
        {sections.map((section) => {
          const items = navItems.filter((i) => i.section === section);
          return (
            <div key={section}>
              <div className="px-3 mb-1.5">
                <span className="text-[10px] font-bold tracking-widest uppercase text-white/30">
                  {sectionLabels[section!] || section}
                </span>
              </div>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const active = isActive(item.href);
                  const badge = badgeCounts[item.href];
                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative
                        ${active
                          ? 'bg-white/15 text-white shadow-sm'
                          : 'text-white/60 hover:bg-white/8 hover:text-white/90'
                        }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-gradient-to-b from-cyan-400 to-sky-500" />
                      )}
                      <item.icon className={`w-4.5 h-4.5 shrink-0 transition-colors ${active ? item.color || 'text-cyan-400' : 'text-white/40 group-hover:text-white/70'}`} style={{ width: '18px', height: '18px' }} />
                      <span className="flex-1 truncate">{item.label}</span>
                      {badge > 0 && (
                        <span className="min-w-[20px] h-5 bg-gradient-to-r from-cyan-500 to-sky-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1.5 shadow-sm">
                          {badge > 99 ? '99+' : badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        <div className="flex items-center gap-3 px-3 py-2.5 mb-1">
          <div className="relative">
            <Avatar src={profile?.avatar_url} size="sm" />
            <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-neutral-900 ${roleColors[role].dot}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-white truncate">{profile?.full_name || 'User'}</div>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${roleColors[role].bg} ${roleColors[role].text}`}>
              {roleLabels[role]}
            </span>
          </div>
        </div>
        <Link
          to="/dashboard/settings"
          onClick={() => setSidebarOpen(false)}
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-white/50 hover:text-white/80 hover:bg-white/8 transition-colors"
        >
          <Settings className="w-4 h-4" />
          Settings
        </Link>
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-rose-400/80 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-neutral-100/50">
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64
          bg-gradient-to-b from-neutral-900 via-neutral-900 to-neutral-950
          border-r border-white/8
          transform transition-transform duration-300 ease-in-out
          lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at top left, rgba(6,182,212,0.15) 0%, transparent 60%), radial-gradient(ellipse at bottom right, rgba(14,165,233,0.10) 0%, transparent 60%)',
          }}
        />
        <div className="relative z-10 h-full">
          <SidebarContent />
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-neutral-900/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-neutral-200/70 shadow-sm">
          <div className="flex items-center justify-between h-14 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl text-neutral-600 hover:bg-neutral-100 transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="hidden sm:flex items-center gap-2">
                <div className="w-1.5 h-6 rounded-full bg-gradient-to-b from-cyan-400 to-sky-600" />
                <h2 className="text-base font-bold text-neutral-800 tracking-tight">
                  {currentPageLabel}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button className="hidden sm:flex p-2 rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700 transition-colors">
                <Search className="w-4.5 h-4.5" style={{ width: '18px', height: '18px' }} />
              </button>

              <div className="relative">
                <NotificationDropdown />
              </div>

              <div className="w-px h-6 bg-neutral-200 mx-1" />

              <Link
                to="/dashboard/profile"
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl hover:bg-neutral-100 transition-colors"
              >
                <div className="relative">
                  <Avatar src={profile?.avatar_url} size="sm" />
                  <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${roleColors[role].dot}`} />
                </div>
                <div className="hidden sm:block">
                  <div className="text-xs font-semibold text-neutral-800 leading-tight">{profile?.full_name?.split(' ')[0] || 'User'}</div>
                  <div className={`text-[10px] font-bold ${roleColors[role].headerText}`}>{roleLabels[role]}</div>
                </div>
              </Link>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
