import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Profile, PostWithAuthor, PostComment, PostCategory } from '../types';

export function useFeed(profile: Profile | null) {
  const [posts, setPosts] = useState<PostWithAuthor[]>([]);
  const [categories, setCategories] = useState<PostCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const fetchPosts = useCallback(async () => {
    if (!profile) return;
    setLoading(true);

    let query = supabase
      .from('posts')
      .select('*, author:profiles!posts_author_id_fkey(*), category:post_categories(*)')
      .order('created_at', { ascending: false })
      .limit(50);

    if (selectedCategory) {
      query = query.eq('category_id', selectedCategory);
    }

    const { data, error: fetchError } = await query;

    if (fetchError) {
      setLoading(false);
      return { error: fetchError.message };
    }

    if (data) {
      const { data: likes } = await supabase
        .from('post_likes')
        .select('post_id')
        .eq('user_id', profile.id);

      const likedIds = new Set((likes || []).map((l: { post_id: string }) => l.post_id));

      setPosts(
        data.map((p) => ({
          ...p,
          author: p.author as Profile,
          category: p.category as PostCategory | null,
          liked_by_me: likedIds.has(p.id),
        }))
      );
    }

    setLoading(false);
    return { error: null };
  }, [profile, selectedCategory]);

  useEffect(() => {
    supabase.from('post_categories').select('*').order('name').then(({ data }) => {
      if (data) setCategories(data);
    });
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const createPost = async (content: string, categoryId: string | null, imageUrl?: string) => {
    if (!profile) return { error: 'Not authenticated' };
    const { error } = await supabase.from('posts').insert({
      author_id: profile.id,
      content,
      category_id: categoryId,
      image_url: imageUrl || null,
    });
    if (error) return { error: error.message };
    await fetchPosts();
    return { error: null };
  };

  const deletePost = async (postId: string) => {
    const { error } = await supabase.from('posts').delete().eq('id', postId);
    if (error) return { error: error.message };
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    return { error: null };
  };

  const toggleLike = async (postId: string) => {
    if (!profile) return { error: 'Not authenticated' };
    const post = posts.find((p) => p.id === postId);
    if (!post) return { error: 'Post not found' };

    if (post.liked_by_me) {
      const { error } = await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', profile.id);
      if (error) return { error: error.message };
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, liked_by_me: false, likes_count: Math.max(0, p.likes_count - 1) } : p
        )
      );
    } else {
      const { error } = await supabase.from('post_likes').insert({ post_id: postId, user_id: profile.id });
      if (error) return { error: error.message };
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, liked_by_me: true, likes_count: p.likes_count + 1 } : p
        )
      );
    }
    return { error: null };
  };

  const fetchComments = async (postId: string): Promise<PostComment[]> => {
    const { data, error } = await supabase
      .from('post_comments')
      .select('*, author:profiles!post_comments_author_id_fkey(*)')
      .eq('post_id', postId)
      .order('created_at', { ascending: true });

    if (error) return [];
    return (data || []).map((c) => ({ ...c, author: c.author as Profile }));
  };

  const addComment = async (postId: string, content: string) => {
    if (!profile) return { error: 'Not authenticated' };
    const { error } = await supabase.from('post_comments').insert({
      post_id: postId,
      author_id: profile.id,
      content,
    });
    if (error) return { error: error.message };
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comments_count: p.comments_count + 1 } : p))
    );
    return { error: null };
  };

  return {
    posts,
    categories,
    loading,
    selectedCategory,
    setSelectedCategory,
    createPost,
    deletePost,
    toggleLike,
    fetchComments,
    addComment,
    refreshPosts: fetchPosts,
  };
}
