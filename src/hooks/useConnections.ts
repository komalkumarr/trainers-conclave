import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { ConnectionWithProfile, Profile } from '../types';

export function useConnections(profile: Profile | null) {
  const [connections, setConnections] = useState<ConnectionWithProfile[]>([]);
  const [pendingReceived, setPendingReceived] = useState<ConnectionWithProfile[]>([]);
  const [pendingSent, setPendingSent] = useState<ConnectionWithProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConnections = useCallback(async () => {
    if (!profile) return;
    setLoading(true);

    const { data: allConns } = await supabase
      .from('connections')
      .select('*')
      .or(`requester_id.eq.${profile.id},addressee_id.eq.${profile.id}`)
      .neq('status', 'blocked');

    if (!allConns) {
      setLoading(false);
      return;
    }

    const otherIds = allConns.map((c) =>
      c.requester_id === profile.id ? c.addressee_id : c.requester_id
    );

    const uniqueIds = [...new Set(otherIds)];
    let profilesMap: Record<string, Profile> = {};

    if (uniqueIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .in('id', uniqueIds);

      if (profiles) {
        profilesMap = Object.fromEntries(profiles.map((p) => [p.id, p as Profile]));
      }
    }

    const withProfiles: ConnectionWithProfile[] = allConns.map((c) => {
      const otherId = c.requester_id === profile.id ? c.addressee_id : c.requester_id;
      return {
        ...c,
        profile: profilesMap[otherId] || { id: otherId, full_name: 'Unknown', email: '', role: 'trainer' } as Profile,
      };
    });

    setConnections(withProfiles.filter((c) => c.status === 'accepted'));
    setPendingReceived(withProfiles.filter((c) => c.status === 'pending' && c.addressee_id === profile.id));
    setPendingSent(withProfiles.filter((c) => c.status === 'pending' && c.requester_id === profile.id));
    setLoading(false);
  }, [profile?.id]);

  useEffect(() => {
    fetchConnections();
  }, [fetchConnections]);

  const sendRequest = async (addresseeId: string) => {
    if (!profile) return { error: 'Not authenticated' };
    const { error } = await supabase.from('connections').insert({
      requester_id: profile.id,
      addressee_id: addresseeId,
      status: 'pending',
    });
    if (error) return { error: error.message };
    await fetchConnections();
    return { error: null };
  };

  const acceptRequest = async (connectionId: string) => {
    const { error } = await supabase
      .from('connections')
      .update({ status: 'accepted' })
      .eq('id', connectionId);
    if (error) return { error: error.message };
    await fetchConnections();
    return { error: null };
  };

  const declineRequest = async (connectionId: string) => {
    const { error } = await supabase
      .from('connections')
      .update({ status: 'declined' })
      .eq('id', connectionId);
    if (error) return { error: error.message };
    await fetchConnections();
    return { error: null };
  };

  const removeConnection = async (connectionId: string) => {
    const { error } = await supabase
      .from('connections')
      .delete()
      .eq('id', connectionId);
    if (error) return { error: error.message };
    await fetchConnections();
    return { error: null };
  };

  const cancelRequest = async (connectionId: string) => {
    const { error } = await supabase
      .from('connections')
      .delete()
      .eq('id', connectionId);
    if (error) return { error: error.message };
    await fetchConnections();
    return { error: null };
  };

  const getConnectionStatus = useCallback((userId: string): { status: string | null; connectionId: string | null } => {
    const all = [...connections, ...pendingReceived, ...pendingSent];
    const conn = all.find((c) => c.profile.id === userId);
    if (!conn) return { status: null, connectionId: null };
    return { status: conn.status, connectionId: conn.id };
  }, [connections, pendingReceived, pendingSent]);

  return {
    connections,
    pendingReceived,
    pendingSent,
    loading,
    sendRequest,
    acceptRequest,
    declineRequest,
    removeConnection,
    cancelRequest,
    getConnectionStatus,
    refresh: fetchConnections,
  };
}
