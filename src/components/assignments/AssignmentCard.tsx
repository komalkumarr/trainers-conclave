import { Link } from 'react-router-dom';
import { MapPin, Calendar, IndianRupee, ArrowUpRight, Users, Monitor } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';

interface AssignmentCardProps {
  id: string;
  title: string;
  description: string;
  location: string;
  budgetMin: number;
  budgetMax: number;
  timelineStart: string;
  timelineEnd: string;
  requiredExpertise: string[];
  status: string;
  createdAt: string;
  applicationCount?: number;
  companyName?: string;
  linkPrefix?: string;
  deliveryMode?: string;
  numberOfParticipants?: number;
}

const STATUS_VARIANTS: Record<string, 'success' | 'warning' | 'error' | 'neutral' | 'primary'> = {
  open: 'success',
  in_review: 'warning',
  shortlisted: 'primary',
  paused: 'neutral',
  closed: 'error',
};

const DELIVERY_LABELS: Record<string, string> = {
  onsite: 'Onsite',
  offsite: 'Offsite',
  hybrid: 'Hybrid',
  virtual: 'Virtual',
};

function stripHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent || '';
}

export default function AssignmentCard({
  id,
  title,
  description,
  location,
  budgetMin,
  budgetMax,
  timelineStart,
  requiredExpertise,
  status,
  createdAt,
  applicationCount,
  companyName,
  linkPrefix = '/dashboard/assignments',
  deliveryMode,
  numberOfParticipants,
}: AssignmentCardProps) {
  const postedDate = new Date(createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  const startDate = timelineStart
    ? new Date(timelineStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : null;

  const plainDescription = description.startsWith('<') ? stripHtml(description) : description;

  return (
    <Link to={`${linkPrefix}/${id}`}>
      <Card hover padding="none" className="h-full group">
        <div className="p-5">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-neutral-800 group-hover:text-primary-700 transition-colors line-clamp-1">
                {title}
              </h3>
              {companyName && (
                <p className="text-xs text-neutral-400 mt-0.5">{companyName}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge variant={STATUS_VARIANTS[status] || 'neutral'} size="sm">
                {status.replace('_', ' ')}
              </Badge>
              <ArrowUpRight className="w-4 h-4 text-neutral-300 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>

          <p className="text-sm text-neutral-500 line-clamp-2 mb-4">
            {plainDescription}
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-500 mb-4">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-neutral-400" />
              {location || 'Remote'}
            </span>
            <span className="flex items-center gap-1">
              <IndianRupee className="w-3.5 h-3.5 text-neutral-400" />
              {'\u20B9'}{budgetMin.toLocaleString()} - {'\u20B9'}{budgetMax.toLocaleString()}
            </span>
            {startDate && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                Starts {startDate}
              </span>
            )}
            {deliveryMode && (
              <span className="flex items-center gap-1">
                <Monitor className="w-3.5 h-3.5 text-neutral-400" />
                {DELIVERY_LABELS[deliveryMode] || deliveryMode}
              </span>
            )}
            {applicationCount !== undefined && (
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-neutral-400" />
                {applicationCount} applicant{applicationCount !== 1 ? 's' : ''}
              </span>
            )}
            {numberOfParticipants !== undefined && numberOfParticipants > 0 && (
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-neutral-400" />
                {numberOfParticipants} participant{numberOfParticipants !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          {requiredExpertise.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {requiredExpertise.slice(0, 4).map((skill) => (
                <Badge key={skill} variant="primary" size="sm">{skill}</Badge>
              ))}
              {requiredExpertise.length > 4 && (
                <Badge variant="neutral" size="sm">+{requiredExpertise.length - 4}</Badge>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-neutral-100 text-xs text-neutral-400">
          Posted {postedDate}
        </div>
      </Card>
    </Link>
  );
}
