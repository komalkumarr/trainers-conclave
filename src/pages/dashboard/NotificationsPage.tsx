import { useNavigate } from 'react-router-dom';
import {
  Bell, UserPlus, UserCheck, MessageSquare, Briefcase, Calendar, Info,
  CheckCheck, Loader2
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../hooks/useNotifications';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { NotificationType } from '../../types';

const typeIcons: Record<NotificationType, typeof Bell> = {
  connection_request: UserPlus,
  connection_accepted: UserCheck,
  new_message: MessageSquare,
  application_update: Briefcase,
  event_reminder: Calendar,
  system: Info,
};

const typeColors: Record<NotificationType, string> = {
  connection_request: 'bg-primary-100 text-primary-600',
  connection_accepted: 'bg-success-100 text-success-600',
  new_message: 'bg-secondary-100 text-secondary-600',
  application_update: 'bg-accent-100 text-accent-600',
  event_reminder: 'bg-warning-100 text-warning-600',
  system: 'bg-neutral-100 text-neutral-600',
};

export default function NotificationsPage() {
  const { profile } = useAuth();
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications(profile);
  const navigate = useNavigate();

  const handleClick = async (notifId: string, link: string, isRead: boolean) => {
    if (!isRead) {
      await markAsRead(notifId);
    }
    if (link) navigate(link);
  };

  const formatTime = (dateStr: string) => {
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
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">Notifications</h1>
          <p className="text-neutral-500 mt-1">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={markAllAsRead}
            icon={<CheckCheck className="w-4 h-4" />}
          >
            Mark all as read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
        </div>
      ) : notifications.length === 0 ? (
        <Card padding="lg">
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto mb-4">
              <Bell className="w-8 h-8 text-neutral-400" />
            </div>
            <h3 className="text-lg font-semibold text-neutral-800 mb-1">No notifications</h3>
            <p className="text-sm text-neutral-500">You'll see updates about connections, messages, and events here.</p>
          </div>
        </Card>
      ) : (
        <Card padding="none">
          <div className="divide-y divide-neutral-100">
            {notifications.map((notif) => {
              const Icon = typeIcons[notif.type] || Bell;
              const colorClass = typeColors[notif.type] || typeColors.system;

              return (
                <button
                  key={notif.id}
                  onClick={() => handleClick(notif.id, notif.link, notif.read)}
                  className={`w-full flex items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-neutral-50 ${
                    !notif.read ? 'bg-primary-50/30' : ''
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${colorClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm ${!notif.read ? 'font-semibold text-neutral-900' : 'font-medium text-neutral-700'}`}>
                        {notif.title}
                      </p>
                      <span className="text-xs text-neutral-400 shrink-0">{formatTime(notif.created_at)}</span>
                    </div>
                    <p className="text-sm text-neutral-500 mt-0.5">{notif.body}</p>
                  </div>
                  {!notif.read && (
                    <div className="w-2.5 h-2.5 rounded-full bg-primary-500 mt-2 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
