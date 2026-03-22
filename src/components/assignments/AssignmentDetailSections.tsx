import {
  MapPin, Calendar, IndianRupee, Clock, Monitor, Award, Users, GraduationCap
} from 'lucide-react';
import Badge from '../ui/Badge';

interface AssignmentFields {
  location: string;
  budget_min: number;
  budget_max: number;
  timeline_start: string;
  timeline_end: string;
  created_at: string;
  delivery_mode?: string;
  required_experience_years?: number;
  estimated_training_hours?: number;
}

const DELIVERY_LABELS: Record<string, string> = {
  onsite: 'Onsite',
  offsite: 'Offsite',
  hybrid: 'Hybrid',
  virtual: 'Virtual',
};

const LEVEL_LABELS: Record<string, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export function MetadataGrid({ assignment }: { assignment: AssignmentFields }) {
  const cells = [
    {
      icon: <MapPin className="w-4 h-4 text-primary-600 shrink-0" />,
      label: 'Location',
      value: assignment.location || 'Remote',
    },
    {
      icon: <IndianRupee className="w-4 h-4 text-accent-600 shrink-0" />,
      label: 'Budget (INR)',
      value: `\u20B9${assignment.budget_min.toLocaleString()} - \u20B9${assignment.budget_max.toLocaleString()}`,
    },
    {
      icon: <Calendar className="w-4 h-4 text-secondary-600 shrink-0" />,
      label: 'Timeline',
      value: `${assignment.timeline_start
        ? new Date(assignment.timeline_start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : 'TBD'} - ${assignment.timeline_end
        ? new Date(assignment.timeline_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : 'TBD'}`,
    },
    {
      icon: <Clock className="w-4 h-4 text-warning-600 shrink-0" />,
      label: 'Posted',
      value: new Date(assignment.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    },
  ];

  if (assignment.delivery_mode) {
    cells.push({
      icon: <Monitor className="w-4 h-4 text-primary-600 shrink-0" />,
      label: 'Delivery Mode',
      value: DELIVERY_LABELS[assignment.delivery_mode] || assignment.delivery_mode,
    });
  }

  if (assignment.estimated_training_hours && assignment.estimated_training_hours > 0) {
    cells.push({
      icon: <GraduationCap className="w-4 h-4 text-secondary-600 shrink-0" />,
      label: 'Training Hours',
      value: `${assignment.estimated_training_hours} hrs`,
    });
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
      {cells.map((cell) => (
        <div key={cell.label} className="flex items-center gap-3 p-3 rounded-xl bg-neutral-50">
          {cell.icon}
          <div>
            <div className="text-xs text-neutral-400">{cell.label}</div>
            <div className="text-sm font-medium text-neutral-700">{cell.value}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function RichTextBlock({ title, html }: { title: string; html: string }) {
  if (!html || html === '<p></p>') return null;
  return (
    <div className="mb-6">
      <h2 className="text-lg font-semibold text-neutral-800 mb-2">{title}</h2>
      <div
        className="prose prose-sm max-w-none text-neutral-600"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}

export function TrainerRequirementsBlock({
  requiredExperienceYears,
  requiredExpertise,
}: {
  requiredExperienceYears: number;
  requiredExpertise: string[];
}) {
  const hasExperience = requiredExperienceYears > 0;
  const hasExpertise = requiredExpertise.length > 0;
  if (!hasExperience && !hasExpertise) return null;

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <Award className="w-5 h-5 text-warning-600" />
        <h2 className="text-lg font-semibold text-neutral-800">Trainer Requirements</h2>
      </div>
      {hasExperience && (
        <p className="text-sm text-neutral-600 mb-3">
          Minimum Experience: <span className="font-semibold">{requiredExperienceYears} Year{requiredExperienceYears !== 1 ? 's' : ''}</span>
        </p>
      )}
      {hasExpertise && (
        <div className="flex flex-wrap gap-2">
          {requiredExpertise.map((skill) => (
            <Badge key={skill} variant="primary" size="md">{skill}</Badge>
          ))}
        </div>
      )}
    </div>
  );
}

export function AudienceProfileBlock({
  audienceType,
  audienceLevel,
  numberOfParticipants,
}: {
  audienceType: string;
  audienceLevel: string;
  numberOfParticipants: number;
}) {
  if (!audienceType && !audienceLevel && (!numberOfParticipants || numberOfParticipants === 0)) return null;

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <Users className="w-5 h-5 text-secondary-600" />
        <h2 className="text-lg font-semibold text-neutral-800">Audience Profile</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {audienceType && (
          <div className="p-3 rounded-xl bg-neutral-50">
            <div className="text-xs text-neutral-400 mb-0.5">Audience Type</div>
            <div className="text-sm font-medium text-neutral-700">{audienceType}</div>
          </div>
        )}
        {audienceLevel && (
          <div className="p-3 rounded-xl bg-neutral-50">
            <div className="text-xs text-neutral-400 mb-0.5">Level</div>
            <div className="text-sm font-medium text-neutral-700">{LEVEL_LABELS[audienceLevel] || audienceLevel}</div>
          </div>
        )}
        {numberOfParticipants > 0 && (
          <div className="p-3 rounded-xl bg-neutral-50">
            <div className="text-xs text-neutral-400 mb-0.5">Participants</div>
            <div className="text-sm font-medium text-neutral-700">{numberOfParticipants}</div>
          </div>
        )}
      </div>
    </div>
  );
}
