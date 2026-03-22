import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Briefcase, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import AssignmentCard from '../../components/assignments/AssignmentCard';

interface AssignmentRow {
  id: string;
  created_by: string;
  title: string;
  description: string;
  location: string;
  budget_min: number;
  budget_max: number;
  timeline_start: string;
  timeline_end: string;
  required_expertise: string[];
  delivery_mode: string;
  number_of_participants: number;
  status: string;
  created_at: string;
  profiles: { full_name: string } | null;
  applications: { count: number }[];
}

const STATUS_TABS = [
  { label: 'All', value: '' },
  { label: 'Open', value: 'open' },
  { label: 'In Review', value: 'in_review' },
  { label: 'Closed', value: 'closed' },
  { label: 'Paused', value: 'paused' },
];

export default function AssignmentList() {
  const { profile } = useAuth();
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const isCorporate = profile?.role === 'corporate';

  useEffect(() => {
    fetchAssignments();
  }, [profile]);

  const fetchAssignments = async () => {
    if (!profile) return;
    setLoading(true);

    let query = supabase
      .from('assignments')
      .select('*, profiles(full_name), applications(count)')
      .order('created_at', { ascending: false });

    if (!isCorporate) {
      query = query.eq('status', 'open');
    }

    const { data, error } = await query;

    if (!error && data) {
      setAssignments(data as unknown as AssignmentRow[]);
    }
    setLoading(false);
  };

  const filteredAssignments = useMemo(() => {
    return assignments.filter((a) => {
      const matchesSearch = !searchQuery ||
        a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.required_expertise.some((e) => e.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus = !statusFilter || a.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [assignments, searchQuery, statusFilter]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">
            {isCorporate ? 'My Assignments' : 'Browse Assignments'}
          </h1>
          <p className="text-neutral-500 mt-1">
            {isCorporate
              ? 'Manage your posted training assignments.'
              : 'Find training opportunities that match your expertise.'}
          </p>
        </div>
        {isCorporate && (
          <Link to="/dashboard/assignments/new">
            <Button icon={<Plus className="w-4 h-4" />}>
              Post Assignment
            </Button>
          </Link>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search by title, skill, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="w-4 h-4" />}
          />
        </div>
      </div>

      {isCorporate && (
        <div className="flex gap-1 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setStatusFilter(tab.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors
                ${statusFilter === tab.value
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-neutral-600 border border-neutral-200 hover:border-primary-300 hover:text-primary-600'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
        </div>
      ) : filteredAssignments.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredAssignments.map((a) => (
            <AssignmentCard
              key={a.id}
              id={a.id}
              title={a.title}
              description={a.description}
              location={a.location}
              budgetMin={a.budget_min}
              budgetMax={a.budget_max}
              timelineStart={a.timeline_start}
              timelineEnd={a.timeline_end}
              requiredExpertise={a.required_expertise}
              status={a.status}
              createdAt={a.created_at}
              applicationCount={a.applications?.[0]?.count ?? 0}
              companyName={!isCorporate ? (a.profiles?.full_name ?? undefined) : undefined}
              deliveryMode={a.delivery_mode || undefined}
              numberOfParticipants={a.number_of_participants}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-neutral-100 flex items-center justify-center mb-4">
            <Briefcase className="w-8 h-8 text-neutral-400" />
          </div>
          <h3 className="text-lg font-semibold text-neutral-800 mb-1">No assignments found</h3>
          <p className="text-sm text-neutral-500 max-w-sm">
            {isCorporate
              ? "You haven't posted any assignments yet. Create your first one to start finding trainers."
              : searchQuery
                ? 'Try adjusting your search to find more assignments.'
                : 'No open assignments available right now. Check back soon.'}
          </p>
          {isCorporate && (
            <Link to="/dashboard/assignments/new" className="mt-4">
              <Button size="sm" icon={<Plus className="w-4 h-4" />}>
                Post Assignment
              </Button>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
