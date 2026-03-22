import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { EventWithOrganizer, Profile } from '../types';

export function useEvents(profile: Profile | null) {
  const [events, setEvents] = useState<EventWithOrganizer[]>([]);
  const [myEvents, setMyEvents] = useState<EventWithOrganizer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);

    const { data: eventsData, error: fetchError } = await supabase
      .from('events')
      .select('*')
      .eq('status', 'published')
      .gte('end_at', new Date().toISOString())
      .order('start_at', { ascending: true });

    if (fetchError) {
      setError(fetchError.message);
      setLoading(false);
      return;
    }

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
    const userRegs = new Set<string>();

    if (eventIds.length > 0) {
      const { data: counts } = await supabase.rpc('batch_event_registration_counts', {
        event_ids: eventIds,
      });
      if (counts) {
        (counts as { event_id: string; count: number }[]).forEach((r) => {
          regCounts[r.event_id] = r.count;
        });
      }

      const { data: myRegs } = await supabase
        .from('event_registrations')
        .select('event_id')
        .eq('user_id', profile.id)
        .eq('status', 'registered')
        .in('event_id', eventIds);

      if (myRegs) {
        myRegs.forEach((r) => userRegs.add(r.event_id));
      }
    }

    const fallbackProfile = (id: string): Profile => ({ id, full_name: 'Unknown', email: '', role: 'trainer' } as Profile);

    const enriched: EventWithOrganizer[] = eventsData.map((e) => ({
      ...e,
      organizer: profilesMap[e.organizer_id] || fallbackProfile(e.organizer_id),
      registration_count: regCounts[e.id] || 0,
      is_registered: userRegs.has(e.id),
    }));

    setEvents(enriched);
    setLoading(false);
  }, [profile?.id]);

  const fetchMyEvents = useCallback(async () => {
    if (!profile) return;

    const { data: created, error: createdErr } = await supabase
      .from('events')
      .select('*')
      .eq('organizer_id', profile.id)
      .order('start_at', { ascending: false });

    if (createdErr) return;

    const { data: registeredEvts } = await supabase
      .from('event_registrations')
      .select('event_id')
      .eq('user_id', profile.id)
      .eq('status', 'registered');

    const regEventIds = registeredEvts?.map((r) => r.event_id) || [];

    const fallbackProfile = (id: string): Profile => ({ id, full_name: 'Unknown', email: '', role: 'trainer' } as Profile);

    let registeredEvents: EventWithOrganizer[] = [];
    if (regEventIds.length > 0) {
      const { data: regData } = await supabase
        .from('events')
        .select('*')
        .in('id', regEventIds);

      if (regData) {
        const organizerIds = [...new Set(regData.map((e) => e.organizer_id))];
        let profilesMap: Record<string, Profile> = {};
        if (organizerIds.length > 0) {
          const { data: profiles } = await supabase.from('profiles').select('*').in('id', organizerIds);
          if (profiles) profilesMap = Object.fromEntries(profiles.map((p) => [p.id, p as Profile]));
        }
        registeredEvents = regData.map((e) => ({
          ...e,
          organizer: profilesMap[e.organizer_id] || fallbackProfile(e.organizer_id),
          registration_count: 0,
          is_registered: true,
        }));
      }
    }

    const createdEvents: EventWithOrganizer[] = (created || []).map((e) => ({
      ...e,
      organizer: profile,
      registration_count: 0,
      is_registered: false,
    }));

    const allMyEventsMap = new Map<string, EventWithOrganizer>();
    createdEvents.forEach((e) => allMyEventsMap.set(e.id, e));
    registeredEvents.forEach((e) => { if (!allMyEventsMap.has(e.id)) allMyEventsMap.set(e.id, e); });

    setMyEvents(Array.from(allMyEventsMap.values()));
  }, [profile?.id]);

  useEffect(() => {
    fetchEvents();
    fetchMyEvents();
  }, [fetchEvents, fetchMyEvents]);

  const registerForEvent = async (eventId: string) => {
    if (!profile) return { error: 'Not authenticated' };
    const { error } = await supabase.from('event_registrations').insert({
      event_id: eventId,
      user_id: profile.id,
    });
    if (error) return { error: error.message };
    await fetchEvents();
    await fetchMyEvents();
    return { error: null };
  };

  const unregisterFromEvent = async (eventId: string) => {
    if (!profile) return { error: 'Not authenticated' };
    const { error } = await supabase
      .from('event_registrations')
      .delete()
      .eq('event_id', eventId)
      .eq('user_id', profile.id);
    if (error) return { error: error.message };
    await fetchEvents();
    await fetchMyEvents();
    return { error: null };
  };

  const createEvent = async (eventData: {
    title: string;
    description: string;
    event_type: string;
    start_at: string;
    end_at: string;
    location: string;
    max_attendees: number | null;
    price: number;
    is_paid?: boolean;
    ticket_price?: number;
    tags: string[];
    status: string;
  }) => {
    if (!profile) return { error: 'Not authenticated', id: null };
    const { data, error } = await supabase
      .from('events')
      .insert({ ...eventData, organizer_id: profile.id })
      .select('id')
      .maybeSingle();
    if (error) return { error: error.message, id: null };
    await fetchMyEvents();
    return { error: null, id: data?.id || null };
  };

  return {
    events,
    myEvents,
    loading,
    error,
    registerForEvent,
    unregisterFromEvent,
    createEvent,
    refresh: fetchEvents,
  };
}
