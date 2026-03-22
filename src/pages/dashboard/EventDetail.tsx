import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Calendar, Clock, MapPin, Users, Tag, Loader2, CheckCircle, XCircle, Ticket, TrendingUp
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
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

export default function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventWithOrganizer | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchEvent();
  }, [id, profile?.id]);

  const fetchEvent = async () => {
    if (!id || !profile) return;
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

    const { data: myReg } = await supabase
      .from('event_registrations')
      .select('id')
      .eq('event_id', id)
      .eq('user_id', profile.id)
      .eq('status', 'registered')
      .maybeSingle();

    setEvent({
      ...data,
      organizer: (organizer as Profile) || { id: data.organizer_id, full_name: 'Unknown' } as Profile,
      registration_count: count ?? 0,
      is_registered: !!myReg,
    });
    setLoading(false);
  };

  const handleRegister = async () => {
    if (!profile || !event) return;
    setActionLoading(true);
    await supabase.from('event_registrations').insert({
      event_id: event.id,
      user_id: profile.id,
    });
    await fetchEvent();
    setActionLoading(false);
  };

  const handleUnregister = async () => {
    if (!profile || !event) return;
    setActionLoading(true);
    await supabase
      .from('event_registrations')
      .delete()
      .eq('event_id', event.id)
      .eq('user_id', profile.id);
    await fetchEvent();
    setActionLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="text-center py-20">
        <p className="text-neutral-500">Event not found.</p>
        <Button variant="ghost" className="mt-4" onClick={() => navigate('/dashboard/events')}>
          Back to Events
        </Button>
      </div>
    );
  }

  const startDate = new Date(event.start_at);
  const endDate = new Date(event.end_at);
  const spotsLeft = event.max_attendees ? event.max_attendees - event.registration_count : null;
  const isFull = spotsLeft !== null && spotsLeft <= 0;
  const isOrganizer = profile?.id === event.organizer_id;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <button
        onClick={() => navigate('/dashboard/events')}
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
          {!event.is_paid && event.price === 0 ? (
            <Badge variant="success" size="md">Free</Badge>
          ) : event.is_paid ? (
            <span className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-lg text-sm font-bold text-neutral-800">
              {'\u20B9'}{Number(event.ticket_price || 0).toLocaleString('en-IN')}
            </span>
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
                <div>
                  <p className="text-sm font-medium text-neutral-800">
                    {startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} - {endDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </p>
                </div>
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

            {event.is_paid && (
              <div className="flex items-center gap-3 pt-3 border-t border-neutral-100 mt-3">
                <Ticket className="w-5 h-5 text-amber-500 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-neutral-800">
                    Ticket Price: ₹{Number(event.ticket_price || 0).toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">Paid event</p>
                </div>
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-neutral-100">
              {isOrganizer ? (
                <div className="space-y-3">
                  <p className="text-sm text-neutral-500 text-center">You are the organizer</p>
                  {event.is_paid && (
                    <div className="bg-neutral-50 rounded-xl p-3 flex items-center gap-3">
                      <TrendingUp className="w-4 h-4 text-success-600 shrink-0" />
                      <div>
                        <p className="text-xs text-neutral-500">Estimated Revenue</p>
                        <p className="text-sm font-semibold text-neutral-800">
                          ₹{(event.registration_count * Number(event.ticket_price || 0)).toLocaleString('en-IN')}
                        </p>
                        <p className="text-xs text-neutral-400">{event.registration_count} registrations</p>
                      </div>
                    </div>
                  )}
                </div>
              ) : event.is_registered ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 justify-center text-success-600">
                    <CheckCircle className="w-5 h-5" />
                    <span className="text-sm font-medium">You're registered!</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    loading={actionLoading}
                    onClick={handleUnregister}
                    icon={<XCircle className="w-4 h-4" />}
                  >
                    Cancel Registration
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Button
                    className="w-full"
                    disabled={isFull}
                    loading={actionLoading}
                    onClick={handleRegister}
                    icon={event.is_paid ? <Ticket className="w-4 h-4" /> : undefined}
                  >
                    {isFull ? 'Event Full' : event.is_paid
                      ? `Buy Ticket — ₹${Number(event.ticket_price || 0).toLocaleString('en-IN')}`
                      : 'Register Now'}
                  </Button>
                  {event.is_paid && !isFull && (
                    <p className="text-xs text-neutral-400 text-center">Payment gateway integration coming soon</p>
                  )}
                </div>
              )}
            </div>
          </Card>

          <Card padding="md">
            <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">Organizer</p>
            <Link to={`/dashboard/trainers/${event.organizer.id}`} className="flex items-center gap-3 group">
              <Avatar src={event.organizer.avatar_url} size="md" />
              <div>
                <p className="text-sm font-semibold text-neutral-800 group-hover:text-primary-600 transition-colors">
                  {event.organizer.full_name}
                </p>
                <p className="text-xs text-neutral-500 capitalize">{event.organizer.role}</p>
              </div>
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
