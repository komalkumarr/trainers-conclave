import { useState, useEffect } from 'react';
import {
  Loader2, FileText, Clock, ArrowLeft, ArrowRight, Filter
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

interface LogEntry {
  id: string;
  admin_id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
  profiles: { full_name: string; email: string } | null;
}

const PAGE_SIZE = 20;

const ACTION_FILTERS = [
  { label: 'All Actions', value: '' },
  { label: 'Role Changes', value: 'role_change' },
  { label: 'Verifications', value: 'verification' },
  { label: 'Assignments', value: 'assignment' },
  { label: 'Subscriptions', value: 'subscription' },
  { label: 'Plans', value: 'plan' },
  { label: 'User Status', value: 'user' },
];

const actionVariants: Record<string, 'success' | 'warning' | 'error' | 'primary' | 'neutral'> = {
  verification_approved: 'success',
  verification_rejected: 'error',
  role_change: 'warning',
  user_activated: 'success',
  user_deactivated: 'error',
  assignment_pause: 'warning',
  assignment_close: 'error',
  assignment_reopen: 'success',
  subscription_change: 'primary',
  plan_updated: 'primary',
};

export default function AuditLog() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [actionFilter, setActionFilter] = useState('');

  const fetchLogs = async () => {
    setLoading(true);

    let query = supabase
      .from('audit_logs')
      .select('*, profiles(full_name, email)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

    if (actionFilter) {
      query = query.ilike('action', `%${actionFilter}%`);
    }

    const { data, count } = await query;
    setLogs((data || []) as unknown as LogEntry[]);
    setTotalCount(count ?? 0);
    setLoading(false);
  };

  useEffect(() => {
    fetchLogs();
  }, [page, actionFilter]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDetails = (details: Record<string, unknown>): string => {
    const parts: string[] = [];
    if (details.email) parts.push(`User: ${details.email}`);
    if (details.trainer_email) parts.push(`Trainer: ${details.trainer_email}`);
    if (details.title) parts.push(`"${details.title}"`);
    if (details.previous_role && details.new_role) {
      parts.push(`${details.previous_role} -> ${details.new_role}`);
    }
    if (details.previous_tier && details.new_tier) {
      parts.push(`${details.previous_tier} -> ${details.new_tier}`);
    }
    if (details.previous_status && details.new_status) {
      parts.push(`${details.previous_status} -> ${details.new_status}`);
    }
    if (details.plan_name) parts.push(`Plan: ${details.plan_name}`);
    return parts.join(' | ') || JSON.stringify(details);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-800">Audit Log</h1>
        <p className="text-neutral-500 mt-1">Track all admin actions on the platform.</p>
      </div>

      <Card padding="md">
        <div className="flex gap-1.5 flex-wrap">
          {ACTION_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => { setActionFilter(f.value); setPage(0); }}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                actionFilter === f.value
                  ? 'bg-primary-600 text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </Card>

      <Card padding="none">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16">
            <Filter className="w-8 h-8 text-neutral-300 mx-auto mb-3" />
            <p className="text-sm text-neutral-500">No audit log entries found.</p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {logs.map((log) => (
              <div key={log.id} className="flex items-start gap-4 px-5 py-4 hover:bg-neutral-50 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0 mt-0.5">
                  <FileText className="w-4 h-4 text-neutral-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant={actionVariants[log.action] || 'neutral'}
                      size="sm"
                    >
                      {log.action.replace(/_/g, ' ')}
                    </Badge>
                    <span className="text-xs text-neutral-400">
                      on {log.target_type}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-600 mt-1 truncate">
                    {formatDetails(log.details)}
                  </p>
                  <p className="text-xs text-neutral-400 mt-1">
                    by {log.profiles?.full_name || 'Unknown Admin'}
                  </p>
                </div>
                <span className="text-xs text-neutral-400 flex items-center gap-1 shrink-0 mt-1">
                  <Clock className="w-3 h-3" />
                  {formatDate(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-neutral-200">
            <p className="text-sm text-neutral-500">
              {page * PAGE_SIZE + 1}-{Math.min((page + 1) * PAGE_SIZE, totalCount)} of {totalCount}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} icon={<ArrowLeft className="w-4 h-4" />}>
                Prev
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} icon={<ArrowRight className="w-4 h-4" />}>
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
