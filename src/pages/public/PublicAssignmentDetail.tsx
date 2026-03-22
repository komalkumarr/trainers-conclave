import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, UserPlus, LogIn } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import {
  MetadataGrid,
  RichTextBlock,
  TrainerRequirementsBlock,
  AudienceProfileBlock,
} from '../../components/assignments/AssignmentDetailSections';

interface AssignmentData {
  id: string;
  created_by: string;
  title: string;
  description: string;
  training_objectives: string;
  remarks: string;
  location: string;
  budget_min: number;
  budget_max: number;
  timeline_start: string;
  timeline_end: string;
  required_expertise: string[];
  delivery_mode: string;
  required_experience_years: number;
  estimated_training_hours: number;
  audience_type: string;
  audience_level: string;
  number_of_participants: number;
  status: string;
  created_at: string;
  profiles: { full_name: string } | null;
}

const STATUS_VARIANTS: Record<string, 'success' | 'warning' | 'error' | 'neutral' | 'primary'> = {
  open: 'success',
  in_review: 'warning',
  shortlisted: 'primary',
  paused: 'neutral',
  closed: 'error',
};

export default function PublicAssignmentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState<AssignmentData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    fetchAssignment();
  }, [id]);

  const fetchAssignment = async () => {
    if (!id) return;
    setLoading(true);

    const { data } = await supabase
      .from('assignments')
      .select('*, profiles(full_name)')
      .eq('id', id)
      .maybeSingle();

    if (data) {
      setAssignment(data as unknown as AssignmentData);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="pt-24 pb-16 flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="pt-24 pb-16 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-neutral-800 mb-2">Assignment Not Found</h2>
          <p className="text-neutral-500 mb-6">This assignment may have been removed or is not accessible.</p>
          <Button variant="outline" onClick={() => navigate('/assignments')} icon={<ArrowLeft className="w-4 h-4" />}>
            Back to Assignments
          </Button>
        </div>
      </div>
    );
  }

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <div className="pt-24 pb-16">
      <div className="container-app max-w-4xl mx-auto space-y-6">
        <Link
          to="/assignments"
          className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Assignments
        </Link>

        <Card padding="lg">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold text-neutral-800">{assignment.title}</h1>
                <Badge variant={STATUS_VARIANTS[assignment.status] || 'neutral'} size="md">
                  {assignment.status.replace('_', ' ')}
                </Badge>
              </div>
              {assignment.profiles && (
                <p className="text-neutral-500 text-sm">
                  Posted by {assignment.profiles.full_name} on {formatDate(assignment.created_at)}
                </p>
              )}
            </div>
          </div>

          <MetadataGrid assignment={assignment} />

          <RichTextBlock title="Description" html={assignment.description} />
          <RichTextBlock title="Training Objectives" html={assignment.training_objectives} />

          <TrainerRequirementsBlock
            requiredExperienceYears={assignment.required_experience_years}
            requiredExpertise={assignment.required_expertise}
          />

          <AudienceProfileBlock
            audienceType={assignment.audience_type}
            audienceLevel={assignment.audience_level}
            numberOfParticipants={assignment.number_of_participants}
          />

          <RichTextBlock title="Additional Remarks" html={assignment.remarks} />
        </Card>

        <div className="bg-gradient-to-br from-primary-50 to-secondary-50 rounded-2xl p-8 text-center">
          <h3 className="text-xl font-bold text-neutral-800 mb-2">Interested in this assignment?</h3>
          <p className="text-neutral-600 mb-6 max-w-md mx-auto">
            Create a free account to submit your proposal and connect with the hiring organization.
          </p>
          <div className="flex justify-center gap-3">
            <Link to="/register">
              <Button icon={<UserPlus className="w-4 h-4" />}>
                Sign Up to Apply
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" icon={<LogIn className="w-4 h-4" />}>
                Already have an account?
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
