import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Search, Filter, Loader2, ArrowRight, UserPlus } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import EventCard from '../../components/events/EventCard';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { EventType, EventWithOrganizer, Profile } from '../../types';

const eventTypes: { value: '' | EventType; label: string }[] = [
  { value: '', label: 'All Types' },
  { value: 'webinar', label: 'Webinar' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'conference', label: 'Conference' },
  { value: 'meetup', label: 'Meetup' },
];

export default function PublicEventsPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventWithOrganizer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'' | EventType>('');

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);

    const { data: eventsData } = await supabase
      .from('events')
      .select('*')
      .eq('status', 'published')
      .gte('end_at', new Date().toISOString())
      .order('start_at', { ascending: true });

    if (!eventsData || eventsData.length === 0) {
      setEvents([]);
      setLoading(false);
      return;
    }

    const organizerIds = [...new Set(eventsData.map((e) => e.organizer_id))];
    let profilesMap: Record<string, Profile> = {};
    if (organizerIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .in('id', organizerIds);
      if (profiles) {
        profilesMap = Object.fromEntries(profiles.map((p) => [p.id, p as Profile]));
      }
    }

    const eventIds = eventsData.map((e) => e.id);
    const regCounts: Record<string, number> = {};

    if (eventIds.length > 0) {
      const { data: counts } = await supabase.rpc('batch_event_registration_counts', {
        event_ids: eventIds,
      });
      if (counts) {
        (counts as { event_id: string; count: number }[]).forEach((r) => {
          regCounts[r.event_id] = r.count;
        });
      }
    }

    const enriched: EventWithOrganizer[] = eventsData.map((e) => ({
      ...e,
      organizer: profilesMap[e.organizer_id] || { id: e.organizer_id, full_name: 'Unknown', email: '', role: 'trainer' } as Profile,
      registration_count: regCounts[e.id] || 0,
      is_registered: false,
    }));

    setEvents(enriched);
    setLoading(false);
  };

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      const matchesSearch = !searchQuery ||
        e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesType = !typeFilter || e.event_type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [events, searchQuery, typeFilter]);

  return (
    <div className="pt-24 pb-16">
      <div className="container-app">
        <div className="text-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-primary-100 flex items-center justify-center mx-auto mb-4">
            <Calendar className="w-7 h-7 text-primary-600" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-neutral-800 mb-3">
            Training Events
          </h1>
          <p className="text-neutral-500 max-w-lg mx-auto">
            Discover workshops, webinars, conferences, and meetups from top corporate trainers.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-8 max-w-2xl mx-auto">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search events..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as '' | EventType)}
              className="pl-9 pr-8 py-2.5 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white appearance-none cursor-pointer"
            >
              {eventTypes.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
          </div>
        ) : filteredEvents.length === 0 ? (
          <Card padding="lg">
            <div className="text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-7 h-7 text-neutral-400" />
              </div>
              <h3 className="text-lg font-semibold text-neutral-800 mb-1">No upcoming events</h3>
              <p className="text-sm text-neutral-500">Check back later for new training events.</p>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onClick={() => navigate(`/events/${event.id}`)}
              />
            ))}
          </div>
        )}

        <div className="mt-12 bg-gradient-to-br from-primary-50 to-secondary-50 rounded-2xl p-8 text-center">
          <h3 className="text-xl font-bold text-neutral-800 mb-2">Want to register for events?</h3>
          <p className="text-neutral-600 mb-6 max-w-md mx-auto">
            Create a free account to register for events, connect with trainers, and access exclusive content.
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
