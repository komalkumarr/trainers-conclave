import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import type { ConversationWithProfile, Message, Profile } from '../types';

export function useMessages(profile: Profile | null) {
  const [conversations, setConversations] = useState<ConversationWithProfile[]>([]);
  const [activeConversation, setActiveConversation] = useState<ConversationWithProfile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const activeConversationRef = useRef<ConversationWithProfile | null>(null);
  const profileRef = useRef<Profile | null>(null);

  useEffect(() => {
    activeConversationRef.current = activeConversation;
  }, [activeConversation]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  const fetchConversations = useCallback(async (silent = false) => {
    const currentProfile = profileRef.current;
    if (!currentProfile) return;
    if (!silent) setLoading(true);

    const { data } = await supabase
      .from('conversations')
      .select('*')
      .or(`participant_one.eq.${currentProfile.id},participant_two.eq.${currentProfile.id}`)
      .order('last_message_at', { ascending: false, nullsFirst: false });

    if (!data || data.length === 0) {
      setConversations([]);
      if (!silent) setLoading(false);
      return;
    }

    const otherIds = data.map((c) =>
      c.participant_one === currentProfile.id ? c.participant_two : c.participant_one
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

    const unreadCounts: Record<string, number> = {};
    const convIds = data.map((c) => c.id);
    if (convIds.length > 0) {
      const { data: counts } = await supabase.rpc('batch_unread_message_counts', {
        p_user_id: currentProfile.id,
        conversation_ids: convIds,
      });
      if (counts) {
        (counts as { conversation_id: string; count: number }[]).forEach((r) => {
          unreadCounts[r.conversation_id] = r.count;
        });
      }
    }

    const withProfiles: ConversationWithProfile[] = data.map((c) => {
      const otherId = c.participant_one === currentProfile.id ? c.participant_two : c.participant_one;
      return {
        ...c,
        other_user: profilesMap[otherId] || { id: otherId, full_name: 'Unknown', email: '', role: 'trainer' } as Profile,
        unread_count: unreadCounts[c.id] || 0,
      };
    });

    setConversations(withProfiles);
    if (!silent) setLoading(false);
  }, []);

  useEffect(() => {
    if (profile) {
      profileRef.current = profile;
      fetchConversations(false);
    }
  }, [profile?.id, fetchConversations]);

  useEffect(() => {
    if (!profile) return;

    const channel = supabase
      .channel(`messages-realtime-${profile.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const newMsg = payload.new as Message;
          const currentConv = activeConversationRef.current;
          const currentProfile = profileRef.current;

          setMessages((prev) => {
            if (!currentConv || newMsg.conversation_id !== currentConv.id) return prev;

            const alreadyExists = prev.some(
              (m) =>
                m.id === newMsg.id ||
                (m.id.startsWith('optimistic-') &&
                  m.sender_id === newMsg.sender_id &&
                  m.content === newMsg.content &&
                  m.conversation_id === newMsg.conversation_id)
            );
            if (alreadyExists) {
              return prev.map((m) =>
                m.id.startsWith('optimistic-') &&
                m.sender_id === newMsg.sender_id &&
                m.content === newMsg.content &&
                m.conversation_id === newMsg.conversation_id
                  ? newMsg
                  : m
              );
            }

            if (currentProfile && newMsg.sender_id !== currentProfile.id) {
              return [...prev, newMsg];
            }

            return prev;
          });

          fetchConversations(true);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id, fetchConversations]);

  const openConversation = async (conversation: ConversationWithProfile) => {
    setActiveConversation(conversation);
    activeConversationRef.current = conversation;
    setMessagesLoading(true);

    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversation.id)
      .order('created_at', { ascending: true });

    setMessages((data as Message[]) || []);
    setMessagesLoading(false);

    if (profile) {
      await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('conversation_id', conversation.id)
        .neq('sender_id', profile.id)
        .is('read_at', null);

      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversation.id ? { ...c, unread_count: 0 } : c
        )
      );
    }
  };

  const sendMessage = async (content: string) => {
    if (!profile || !activeConversation) return { error: 'No conversation selected' };

    const optimisticId = `optimistic-${Date.now()}`;
    const optimisticMsg: Message = {
      id: optimisticId,
      conversation_id: activeConversation.id,
      sender_id: profile.id,
      content,
      created_at: new Date().toISOString(),
      read_at: null,
    };

    setMessages((prev) => [...prev, optimisticMsg]);

    const { data: inserted, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: activeConversation.id,
        sender_id: profile.id,
        content,
      })
      .select()
      .maybeSingle();

    if (error) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      return { error: error.message };
    }

    if (inserted) {
      setMessages((prev) =>
        prev.map((m) => (m.id === optimisticId ? (inserted as Message) : m))
      );
    }

    return { error: null };
  };

  const startConversation = async (otherUserId: string): Promise<{ conversationId: string | null; error: string | null }> => {
    if (!profile) return { conversationId: null, error: 'Not authenticated' };

    const [p1, p2] = [profile.id, otherUserId].sort();

    const { data: existing } = await supabase
      .from('conversations')
      .select('*')
      .or(
        `and(participant_one.eq.${p1},participant_two.eq.${p2}),and(participant_one.eq.${p2},participant_two.eq.${p1})`
      )
      .maybeSingle();

    if (existing) {
      return { conversationId: existing.id, error: null };
    }

    const { data: newConv, error } = await supabase
      .from('conversations')
      .insert({
        participant_one: p1,
        participant_two: p2,
      })
      .select()
      .maybeSingle();

    if (error) return { conversationId: null, error: error.message };
    if (newConv) {
      await fetchConversations(false);
      return { conversationId: newConv.id, error: null };
    }
    return { conversationId: null, error: 'Failed to create conversation' };
  };

  const totalUnread = conversations.reduce((sum, c) => sum + c.unread_count, 0);

  return {
    conversations,
    activeConversation,
    messages,
    loading,
    messagesLoading,
    totalUnread,
    openConversation,
    sendMessage,
    startConversation,
    setActiveConversation,
    refresh: fetchConversations,
  };
}
