import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, Loader2, Pause, XCircle, Play, Eye,
  ArrowLeft, ArrowRight
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { logAdminAction } from '../../lib/auditLog';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import type { AssignmentStatus } from '../../types';

interface AssignmentRow {
  id: string;
  title: string;
  status: AssignmentStatus;
  location: string;
  created_at: string;
  profiles: { full_name: string; email: string } | null;
  applications: { count: number }[];
}

const PAGE_SIZE = 15;

const statusVariants: Record<string, 'success' | 'warning' | 'error' | 'neutral' | 'primary'> = {
  open: 'success',
  in_review: 'warning',
  shortlisted: 'primary',
  paused: 'neutral',
  closed: 'error',
};

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: 'All', value: '' },
  { label: 'Open', value: 'open' },
  { label: 'In Review', value: 'in_review' },
  { label: 'Paused', value: 'paused' },
  { label: 'Closed', value: 'closed' },
];

export default function AssignmentModeration() {
  const { profile: adminProfile } = useAuth();
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [actionTarget, setActionTarget] = useState<{ assignment: AssignmentRow; action: 'pause' | 'close' | 'reopen' } | null>(null);
  const [processing, setProcessing] = useState(false);

  const fetchAssignments = async () => {
    setLoading(true);

    let query = supabase
      .from('assignments')
      .select('id, title, status, location, created_at, profiles(full_name, email), applications(count)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

    if (searchQuery) {
      query = query.ilike('title', `%${searchQuery}%`);
    }
    if (filterStatus) {
      query = query.eq('status', filterStatus);
    }

    const { data, count } = await query;
    setAssignments((data || []) as unknown as AssignmentRow[]);
    setTotalCount(count ?? 0);
    setLoading(false);
  };

  useEffect(() => {
    fetchAssignments();
  }, [page, filterStatus]);

  useEffect(() => {
    const timeout = setTimeout(fetchAssignments, 300);
    return () => clearTimeout(timeout);
  }, [searchQuery]);

  const handleAction = async () => {
    if (!actionTarget || !adminProfile) return;
    setProcessing(true);

    const { assignment, action } = actionTarget;
    const newStatus = action === 'pause' ? 'paused' : action === 'close' ? 'closed' : 'open';

    await supabase.from('assignments').update({ status: newStatus }).eq('id', assignment.id);
    await logAdminAction(
      adminProfile.id,
      `assignment_${action}`,
      'assignment',
      assignment.id,
      { title: assignment.title, previous_status: assignment.status, new_status: newStatus }
    );

    setAssignments((prev) =>
      prev.map((a) => a.id === assignment.id ? { ...a, status: newStatus as AssignmentStatus } : a)
    );
    setProcessing(false);
    setActionTarget(null);
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-800">Assignment Moderation</h1>
        <p className="text-neutral-500 mt-1">Monitor and moderate all platform assignments.</p>
      </div>

      <Card padding="md">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search assignments..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => { setFilterStatus(f.value); setPage(0); }}
                className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  filterStatus === f.value
                    ? 'bg-primary-600 text-white'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card padding="none">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
          </div>
        ) : assignments.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-sm text-neutral-500">No assignments found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50">
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Assignment</th>
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Posted By</th>
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Status</th>
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Apps</th>
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Date</th>
                  <th className="text-right text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {assignments.map((assignment) => (
                  <tr key={assignment.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div>
                        <p className="text-sm font-medium text-neutral-800 truncate max-w-xs">{assignment.title}</p>
                        <p className="text-xs text-neutral-400">{assignment.location}</p>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-sm text-neutral-600">{assignment.profiles?.full_name || 'Unknown'}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={statusVariants[assignment.status] || 'neutral'} size="sm">
                        {assignment.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-sm text-neutral-600">
                        {assignment.applications?.[0]?.count ?? 0}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-sm text-neutral-500">
                        {new Date(assignment.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link to={`/dashboard/assignments/${assignment.id}`}>
                          <button className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors">
                            <Eye className="w-4 h-4" />
                          </button>
                        </Link>
                        {assignment.status === 'open' && (
                          <button
                            onClick={() => setActionTarget({ assignment, action: 'pause' })}
                            className="p-1.5 rounded-lg text-warning-500 hover:bg-warning-50 transition-colors"
                            title="Pause"
                          >
                            <Pause className="w-4 h-4" />
                          </button>
                        )}
                        {assignment.status === 'paused' && (
                          <button
                            onClick={() => setActionTarget({ assignment, action: 'reopen' })}
                            className="p-1.5 rounded-lg text-success-500 hover:bg-success-50 transition-colors"
                            title="Reopen"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                        )}
                        {assignment.status !== 'closed' && (
                          <button
                            onClick={() => setActionTarget({ assignment, action: 'close' })}
                            className="p-1.5 rounded-lg text-error-500 hover:bg-error-50 transition-colors"
                            title="Close"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-neutral-200">
            <p className="text-sm text-neutral-500">
              Showing {page * PAGE_SIZE + 1}-{Math.min((page + 1) * PAGE_SIZE, totalCount)} of {totalCount}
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

      <Modal
        isOpen={!!actionTarget}
        onClose={() => setActionTarget(null)}
        title={`${actionTarget?.action === 'pause' ? 'Pause' : actionTarget?.action === 'close' ? 'Close' : 'Reopen'} Assignment`}
        size="sm"
      >
        {actionTarget && (
          <div className="space-y-4">
            <p className="text-sm text-neutral-600">
              Are you sure you want to {actionTarget.action} the assignment{' '}
              <span className="font-semibold">"{actionTarget.assignment.title}"</span>?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setActionTarget(null)}>Cancel</Button>
              <Button
                onClick={handleAction}
                loading={processing}
                variant={actionTarget.action === 'close' ? 'danger' : 'primary'}
              >
                {actionTarget.action === 'pause' ? 'Pause' : actionTarget.action === 'close' ? 'Close' : 'Reopen'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
