import { useState, useCallback } from 'react';
import { Trash2, AlertTriangle, Search, Loader2, MessageSquare, ThumbsUp, FileText, Video, BookOpen, Image } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { logAdminAction } from '../../lib/auditLog';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import type { Profile } from '../../types';

interface ModerationPost {
  id: string;
  content: string;
  image_url: string | null;
  likes_count: number;
  comments_count: number;
  created_at: string;
  author: Profile;
  category: { name: string } | null;
}

interface ModerationContent {
  id: string;
  title: string;
  description: string;
  content_type: string;
  url: string;
  thumbnail_url: string | null;
  access_level: string;
  download_count: number;
  created_at: string;
  author: Profile;
}

type ContentTab = 'posts' | 'content';

const CONTENT_TYPE_ICONS: Record<string, typeof FileText> = {
  whitepaper: FileText,
  video: Video,
  article: BookOpen,
};

export default function ContentModeration() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<ContentTab>('posts');
  const [posts, setPosts] = useState<ModerationPost[]>([]);
  const [contentItems, setContentItems] = useState<ModerationContent[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('posts')
      .select('*, author:profiles!posts_author_id_fkey(*), category:post_categories(*)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (search.trim()) query = query.ilike('content', `%${search}%`);
    const { data } = await query;
    if (data) setPosts(data as ModerationPost[]);
    setLoading(false);
  }, [search]);

  const fetchContent = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('content_items')
      .select('*, author:profiles!content_items_author_id_fkey(*)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (search.trim()) query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
    const { data } = await query;
    if (data) setContentItems(data as ModerationContent[]);
    setLoading(false);
  }, [search]);

  const loadData = useCallback(() => {
    setLoaded(true);
    if (activeTab === 'posts') fetchPosts();
    else fetchContent();
  }, [activeTab, fetchPosts, fetchContent]);

  const handleTabChange = (tab: ContentTab) => {
    setActiveTab(tab);
    setLoaded(false);
    setPosts([]);
    setContentItems([]);
  };

  const deletePost = async (postId: string, authorName: string) => {
    if (!profile) return;
    if (!confirm('Delete this post permanently?')) return;
    setDeleting(postId);
    setDeleteError(null);
    const { error } = await supabase.from('posts').delete().eq('id', postId);
    if (!error) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      await logAdminAction(profile.id, 'post_deleted', 'user' as const, postId, { author: authorName });
    } else {
      setDeleteError(error.message);
    }
    setDeleting(null);
  };

  const deleteContent = async (contentId: string, title: string, authorName: string) => {
    if (!profile) return;
    if (!confirm(`Delete "${title}" permanently?`)) return;
    setDeleting(contentId);
    setDeleteError(null);
    const { error } = await supabase.from('content_items').delete().eq('id', contentId);
    if (!error) {
      setContentItems((prev) => prev.filter((c) => c.id !== contentId));
      await logAdminAction(profile.id, 'content_deleted', 'user' as const, contentId, { title, author: authorName });
    } else {
      setDeleteError(error.message);
    }
    setDeleting(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-800">Content Moderation</h1>
        <p className="text-neutral-500 mt-1">Review and remove inappropriate posts and content items.</p>
      </div>

      <div className="flex gap-1 border-b border-neutral-200">
        {(['posts', 'content'] as ContentTab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => handleTabChange(tab)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px capitalize ${
              activeTab === tab ? 'border-primary-500 text-primary-700' : 'border-transparent text-neutral-500 hover:text-neutral-700'
            }`}
          >
            {tab === 'posts' ? 'Feed Posts' : 'Content Items'}
          </button>
        ))}
      </div>

      <div className="flex gap-3 items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <Button variant="outline" size="sm" onClick={loadData}>
          {loaded ? 'Refresh' : 'Load Content'}
        </Button>
      </div>

      {deleteError && (
        <div className="flex items-center gap-2 p-3 bg-error-50 border border-error-200 rounded-xl text-sm text-error-700">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {deleteError}
        </div>
      )}

      {!loaded ? (
        <div className="text-center py-16 text-neutral-400">
          <AlertTriangle className="w-10 h-10 mx-auto mb-3 text-neutral-200" />
          <p className="text-sm">Click "Load Content" to view items for moderation.</p>
        </div>
      ) : loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
        </div>
      ) : activeTab === 'posts' ? (
        <div className="space-y-3">
          {posts.length === 0 ? (
            <div className="text-center py-12 text-neutral-400">No posts found.</div>
          ) : (
            posts.map((post) => (
              <Card key={post.id} padding="md">
                <div className="flex items-start gap-4">
                  <Avatar src={post.author?.avatar_url} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-sm font-medium text-neutral-800">{post.author?.full_name}</span>
                        <span className="text-xs text-neutral-400 ml-2">
                          {new Date(post.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                        {post.category && (
                          <Badge variant="neutral" size="sm" className="ml-2">{post.category.name}</Badge>
                        )}
                      </div>
                      <button
                        onClick={() => deletePost(post.id, post.author?.full_name)}
                        disabled={deleting === post.id}
                        className="text-error-400 hover:text-error-600 transition-colors disabled:opacity-50 shrink-0"
                      >
                        {deleting === post.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <p className="text-sm text-neutral-700 mt-1.5 line-clamp-3">{post.content}</p>
                    {post.image_url && (
                      <div className="mt-2 flex items-center gap-1 text-xs text-neutral-400">
                        <Image className="w-3.5 h-3.5" /> Has image
                      </div>
                    )}
                    <div className="flex items-center gap-4 mt-2 text-xs text-neutral-400">
                      <span className="flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" /> {post.likes_count}</span>
                      <span className="flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> {post.comments_count}</span>
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {contentItems.length === 0 ? (
            <div className="text-center py-12 text-neutral-400">No content items found.</div>
          ) : (
            contentItems.map((item) => {
              const Icon = CONTENT_TYPE_ICONS[item.content_type] || FileText;
              return (
                <Card key={item.id} padding="md">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-neutral-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-neutral-800 text-sm truncate">{item.title}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-neutral-500">{item.author?.full_name}</span>
                            <Badge variant="neutral" size="sm" className="capitalize">{item.content_type}</Badge>
                            <Badge variant={item.access_level === 'premium' ? 'warning' : 'success'} size="sm" className="capitalize">{item.access_level}</Badge>
                          </div>
                        </div>
                        <button
                          onClick={() => deleteContent(item.id, item.title, item.author?.full_name)}
                          disabled={deleting === item.id}
                          className="text-error-400 hover:text-error-600 transition-colors disabled:opacity-50 shrink-0"
                        >
                          {deleting === item.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-neutral-500 mt-1.5 line-clamp-2">{item.description}</p>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-neutral-400">
                        <span>{item.download_count} downloads</span>
                        <span>{new Date(item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
