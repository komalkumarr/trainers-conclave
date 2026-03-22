import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Loader2, Briefcase, UserPlus, ArrowRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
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
}

export default function PublicAssignmentsPage() {
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from('assignments')
      .select('*, profiles(full_name)')
      .eq('status', 'open')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setAssignments(data as unknown as AssignmentRow[]);
    }
    setLoading(false);
  };

  const filteredAssignments = useMemo(() => {
    return assignments.filter((a) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.required_expertise.some((e) => e.toLowerCase().includes(q))
      );
    });
  }, [assignments, searchQuery]);

  return (
    <div className="pt-24 pb-16">
      <div className="container-app">
        <div className="text-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-primary-100 flex items-center justify-center mx-auto mb-4">
            <Briefcase className="w-7 h-7 text-primary-600" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-neutral-800 mb-3">
            Training Assignments
          </h1>
          <p className="text-neutral-500 max-w-lg mx-auto">
            Browse open corporate training assignments and find opportunities that match your expertise.
          </p>
        </div>

        <div className="max-w-xl mx-auto mb-8">
          <Input
            placeholder="Search by title, skill, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="w-4 h-4" />}
          />
        </div>

        <div className="text-sm text-neutral-500 mb-4">
          {filteredAssignments.length} open assignment{filteredAssignments.length !== 1 ? 's' : ''}
        </div>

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
                companyName={a.profiles?.full_name ?? undefined}
                linkPrefix="/assignments"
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
            <h3 className="text-lg font-semibold text-neutral-800 mb-1">No open assignments</h3>
            <p className="text-sm text-neutral-500 max-w-sm">
              {searchQuery
                ? 'Try adjusting your search to find more assignments.'
                : 'No open assignments available right now. Check back soon.'}
            </p>
          </div>
        )}

        <div className="mt-12 bg-gradient-to-br from-primary-50 to-secondary-50 rounded-2xl p-8 text-center">
          <h3 className="text-xl font-bold text-neutral-800 mb-2">Ready to apply?</h3>
          <p className="text-neutral-600 mb-6 max-w-md mx-auto">
            Create a free account to apply for assignments, showcase your expertise, and grow your training career.
          </p>
          <div className="flex justify-center gap-3">
            <Button
              onClick={() => navigate('/register')}
              icon={<UserPlus className="w-4 h-4" />}
            >
              Get Started Free
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/login')}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Sign In
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
