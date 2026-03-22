import { MapPin, Users, Clock } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Avatar from '../ui/Avatar';
import type { EventWithOrganizer } from '../../types';

interface EventCardProps {
  event: EventWithOrganizer;
  onClick: () => void;
}

const typeColors: Record<string, 'primary' | 'secondary' | 'accent' | 'warning'> = {
  webinar: 'primary',
  workshop: 'secondary',
  conference: 'accent',
  meetup: 'warning',
};

export default function EventCard({ event, onClick }: EventCardProps) {
  const startDate = new Date(event.start_at);
  const month = startDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  const day = startDate.getDate();
  const time = startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  const spotsLeft = event.max_attendees ? event.max_attendees - event.registration_count : null;

  return (
    <Card hover padding="none" className="overflow-hidden group" onClick={onClick}>
      <div className="relative h-32 bg-gradient-to-br from-primary-600 to-secondary-500">
        {event.cover_url && (
          <img src={event.cover_url} alt="" className="w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        <div className="absolute top-3 left-3">
          <Badge variant={typeColors[event.event_type] || 'primary'} size="sm">
            {event.event_type}
          </Badge>
        </div>
        {event.price > 0 && (
          <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg">
            <span className="text-sm font-bold text-neutral-800">{'\u20B9'}{event.price}</span>
          </div>
        )}
        {event.price === 0 && (
          <div className="absolute top-3 right-3 bg-success-500 px-2 py-1 rounded-lg">
            <span className="text-xs font-bold text-white">FREE</span>
          </div>
        )}
      </div>

      <div className="p-5">
        <div className="flex gap-4">
          <div className="flex flex-col items-center shrink-0">
            <span className="text-xs font-bold text-primary-600">{month}</span>
            <span className="text-2xl font-bold text-neutral-800 leading-none">{day}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-neutral-800 group-hover:text-primary-600 transition-colors line-clamp-1">
              {event.title}
            </h3>
            <p className="text-sm text-neutral-500 mt-1 line-clamp-2">{event.description}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-4 text-xs text-neutral-500">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-neutral-400" />
            {time}
          </span>
          {event.location && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-neutral-400" />
              <span className="truncate max-w-[120px]">{event.location}</span>
            </span>
          )}
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-neutral-400" />
            {event.registration_count} registered
            {spotsLeft !== null && spotsLeft > 0 && (
              <span className="text-success-600 font-medium"> ({spotsLeft} left)</span>
            )}
          </span>
        </div>

        {event.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {event.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="neutral" size="sm">
                {tag}
              </Badge>
            ))}
            {event.tags.length > 3 && (
              <Badge variant="neutral" size="sm">+{event.tags.length - 3}</Badge>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-neutral-100">
          <Avatar src={event.organizer.avatar_url} size="sm" />
          <span className="text-xs text-neutral-600 font-medium">{event.organizer.full_name}</span>
          {event.is_registered && (
            <Badge variant="success" size="sm" className="ml-auto">Registered</Badge>
          )}
        </div>
      </div>
    </Card>
  );
}
