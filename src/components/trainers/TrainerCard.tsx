import { Link } from 'react-router-dom';
import { MapPin, Award, Clock, Star, ArrowUpRight } from 'lucide-react';
import Card from '../ui/Card';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';

interface TrainerCardProps {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  headline: string;
  location: string;
  expertise: string[];
  yearsExperience: number;
  isVerified: boolean;
  hourlyRate: number | null;
  linkPrefix?: string;
}

export default function TrainerCard({
  id,
  fullName,
  avatarUrl,
  headline,
  location,
  expertise,
  yearsExperience,
  isVerified,
  hourlyRate,
  linkPrefix = '/dashboard/trainers',
}: TrainerCardProps) {
  return (
    <Link to={`${linkPrefix}/${id}`}>
      <Card hover padding="none" className="h-full group overflow-hidden">
        <div className="relative h-24 bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djZoNnYtNmgtNnptMC0xMHY2aDZ2LTZoLTZ6bTEwIDB2Nmg2di02aC02em0tMjAgMHY2aDZ2LTZoLTZ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
          {isVerified && (
            <div className="absolute top-3 right-3">
              <Badge variant="success" size="sm" icon={<Star className="w-3 h-3" />}>
                Verified
              </Badge>
            </div>
          )}
        </div>

        <div className="px-5 pb-5 -mt-8 relative">
          <Avatar src={avatarUrl} size="lg" className="ring-4 ring-white" />

          <div className="mt-3">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-neutral-800 group-hover:text-primary-700 transition-colors">
                {fullName}
              </h3>
              <ArrowUpRight className="w-4 h-4 text-neutral-300 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-sm text-neutral-500 mt-0.5 line-clamp-1">
              {headline || 'Corporate Trainer'}
            </p>
          </div>

          <div className="flex items-center gap-4 mt-3 text-xs text-neutral-500">
            {location && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                {location}
              </span>
            )}
            {yearsExperience > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-neutral-400" />
                {yearsExperience}y exp
              </span>
            )}
            {hourlyRate && (
              <span className="flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-neutral-400" />
                {'\u20B9'}{hourlyRate}/hr
              </span>
            )}
          </div>

          {expertise.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {expertise.slice(0, 3).map((skill) => (
                <Badge key={skill} variant="primary" size="sm">{skill}</Badge>
              ))}
              {expertise.length > 3 && (
                <Badge variant="neutral" size="sm">+{expertise.length - 3}</Badge>
              )}
            </div>
          )}
        </div>
      </Card>
    </Link>
  );
}
