import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Profile, ContentItem, ContentType } from '../types';

export function useContent(profile: Profile | null) {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<ContentType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchItems = useCallback(async () => {
    if (!profile) return;
    setLoading(true);

    let query = supabase
      .from('content_items')
      .select('*, author:profiles!content_items_author_id_fkey(*)')
      .order('created_at', { ascending: false })
      .limit(50);

    if (filterType !== 'all') {
      query = query.eq('content_type', filterType);
    }

    if (searchQuery.trim()) {
      query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%`);
    }

    const { data } = await query;

    if (data) {
      setItems(data.map((item) => ({ ...item, author: item.author as Profile })));
    }
    setLoading(false);
  }, [profile, filterType, searchQuery]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const createItem = async (item: {
    title: string;
    description: string;
    content_type: ContentType;
    url: string;
    thumbnail_url?: string;
    category: string;
    tags: string[];
    access_level: string;
  }) => {
    if (!profile) return { error: 'Not authenticated' };
    const { error } = await supabase.from('content_items').insert({
      ...item,
      author_id: profile.id,
    });
    if (!error) await fetchItems();
    return { error: error?.message || null };
  };

  const deleteItem = async (id: string) => {
    const { error } = await supabase.from('content_items').delete().eq('id', id);
    if (!error) setItems((prev) => prev.filter((i) => i.id !== id));
  };

  return {
    items,
    loading,
    filterType,
    setFilterType,
    searchQuery,
    setSearchQuery,
    createItem,
    deleteItem,
    refreshItems: fetchItems,
  };
}
