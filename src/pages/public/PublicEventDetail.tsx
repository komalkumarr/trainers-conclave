import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Calendar, Clock, MapPin, Users, Tag, Loader2, LogIn, UserPlus
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import type { EventWithOrganizer, Profile } from '../../types';

const typeColors: Record<string, 'primary' | 'secondary' | 'accent' | 'warning'> = {
  webinar: 'primary',
  workshop: 'secondary',
  conference: 'accent',
  meetup: 'warning',
};

export default function PublicEventDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventWithOrganizer | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    fetchEvent();
  }, [id]);

  const fetchEvent = async () => {
    if (!id) return;
    setLoading(true);

    const { data } = await supabase.from('events').select('*').eq('id', id).maybeSingle();
    if (!data) {
      setLoading(false);
      return;
    }

    const { data: organizer } = await supabase.from('profiles').select('*').eq('id', data.organizer_id).maybeSingle();
    const { count } = await supabase
      .from('event_registrations')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', id)
      .eq('status', 'registered');

    setEvent({
      ...data,
      organizer: (organizer as Profile) || { id: data.organizer_id, full_name: 'Unknown' } as Profile,
      registration_count: count ?? 0,
      is_registered: false,
    });
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="pt-24 pb-16 flex items-center justify-center min-h-screen">
        <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="pt-24 pb-16 text-center min-h-screen flex items-center justify-center">
        <div>
          <p className="text-neutral-500 mb-4">Event not found.</p>
          <Button variant="ghost" onClick={() => navigate('/events')}>
            Back to Events
          </Button>
        </div>
      </div>
    );
  }

  const startDate = new Date(event.start_at);
  const endDate = new Date(event.end_at);
  const spotsLeft = event.max_attendees ? event.max_attendees - event.registration_count : null;
  const isFull = spotsLeft !== null && spotsLeft <= 0;

  return (
    <div className="pt-24 pb-16">
      <div className="container-app max-w-4xl mx-auto space-y-6">
        <button
          onClick={() => navigate('/events')}
          className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Events
        </button>

        <div className="relative h-48 md:h-64 rounded-2xl overflow-hidden bg-gradient-to-br from-primary-600 to-secondary-500">
          {event.cover_url && (
            <img src={event.cover_url} alt="" className="w-full h-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <div className="absolute bottom-4 left-4 flex items-center gap-2">
            <Badge variant={typeColors[event.event_type] || 'primary'} size="md">
              {event.event_type}
            </Badge>
            {event.price === 0 ? (
              <Badge variant="success" size="md">Free</Badge>
            ) : (
              <span className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-lg text-sm font-bold text-neutral-800">
                {'\u20B9'}{event.price}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card padding="lg">
              <h1 className="text-2xl font-bold text-neutral-800">{event.title}</h1>
              <p className="text-neutral-600 mt-4 leading-relaxed whitespace-pre-wrap">{event.description}</p>

              {event.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-6">
                  {event.tags.map((tag) => (
                    <Badge key={tag} variant="primary" size="sm" icon={<Tag className="w-3 h-3" />}>
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="space-y-4">
            <Card padding="lg">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-primary-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-neutral-800">
                      {startDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {endDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-primary-500 mt-0.5 shrink-0" />
                  <p className="text-sm font-medium text-neutral-800">
                    {startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} - {endDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </p>
                </div>

                {event.location && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-primary-500 mt-0.5 shrink-0" />
                    <p className="text-sm font-medium text-neutral-800">{event.location}</p>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  <Users className="w-5 h-5 text-primary-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-neutral-800">
                      {event.registration_count} registered
                    </p>
                    {event.max_attendees && (
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {spotsLeft} of {event.max_attendees} spots remaining
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-neutral-100 space-y-3">
                {isFull ? (
                  <p className="text-sm text-neutral-500 text-center font-medium">This event is full</p>
                ) : (
                  <>
                    <Link to="/register" className="block">
                      <Button className="w-full" icon={<UserPlus className="w-4 h-4" />}>
                        Sign Up to Register
                      </Button>
                    </Link>
                    <Link to="/login" className="block">
                      <Button variant="outline" className="w-full" icon={<LogIn className="w-4 h-4" />}>
                        Already have an account?
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </Card>

            <Card padding="md">
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">Organizer</p>
              <div className="flex items-center gap-3">
                <Avatar src={event.organizer.avatar_url} size="md" />
                <div>
                  <p className="text-sm font-semibold text-neutral-800">
                    {event.organizer.full_name}
                  </p>
                  <p className="text-xs text-neutral-500 capitalize">{event.organizer.role}</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
