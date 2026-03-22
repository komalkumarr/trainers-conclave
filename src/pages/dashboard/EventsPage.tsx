import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar, Plus, Search, Filter, Loader2, CalendarDays
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useEvents } from '../../hooks/useEvents';
import { useSubscription } from '../../hooks/useSubscription';
import EventCard from '../../components/events/EventCard';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import type { EventType, EventWithOrganizer } from '../../types';

type Tab = 'browse' | 'my-events';

const eventTypes: { value: '' | EventType; label: string }[] = [
  { value: '', label: 'All Types' },
  { value: 'webinar', label: 'Webinar' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'conference', label: 'Conference' },
  { value: 'meetup', label: 'Meetup' },
];

export default function EventsPage() {
  const { profile } = useAuth();
  const { events, myEvents, loading } = useEvents(profile);
  const { canHostEvents } = useSubscription(profile);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<Tab>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'' | EventType>('');

  const filterEvents = (list: EventWithOrganizer[]) => {
    return list.filter((e) => {
      const matchesSearch = e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesType = !typeFilter || e.event_type === typeFilter;
      return matchesSearch && matchesType;
    });
  };

  const filteredEvents = filterEvents(events);
  const filteredMyEvents = filterEvents(myEvents);

  const tabs = [
    { key: 'browse' as Tab, label: 'Browse Events', icon: Calendar },
    { key: 'my-events' as Tab, label: 'My Events', icon: CalendarDays },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">Events</h1>
          <p className="text-neutral-500 mt-1">Discover and attend training events.</p>
        </div>
        {canHostEvents() && (
          <Button
            onClick={() => navigate('/dashboard/events/new')}
            icon={<Plus className="w-4 h-4" />}
          >
            Create Event
          </Button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex gap-1 bg-neutral-100 p-1 rounded-xl w-fit">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                activeTab === tab.key
                  ? 'bg-white text-neutral-800 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-700'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 flex-1 sm:justify-end">
          <div className="relative flex-1 sm:flex-none">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search events..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-64 pl-9 pr-4 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as '' | EventType)}
              className="pl-9 pr-8 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white appearance-none cursor-pointer"
            >
              {eventTypes.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
        </div>
      ) : (
        <>
          {activeTab === 'browse' && (
            filteredEvents.length === 0 ? (
              <Card padding="lg">
                <div className="text-center py-8">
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
                    onClick={() => navigate(`/dashboard/events/${event.id}`)}
                  />
                ))}
              </div>
            )
          )}

          {activeTab === 'my-events' && (
            filteredMyEvents.length === 0 ? (
              <Card padding="lg">
                <div className="text-center py-8">
                  <div className="w-14 h-14 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto mb-4">
                    <CalendarDays className="w-7 h-7 text-neutral-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-800 mb-1">No events yet</h3>
                  <p className="text-sm text-neutral-500">
                    {canHostEvents() ? 'Create your first event or register for one.' : 'Register for events to see them here.'}
                  </p>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredMyEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onClick={() => navigate(`/dashboard/events/${event.id}`)}
                  />
                ))}
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
