import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Send, Heart, MessageCircle, Trash2, Loader2, Image,
  Sparkles, TrendingUp, Users, Calendar, Zap, BookOpen,
  MoreHorizontal, Share2, Bookmark
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useFeed } from '../../hooks/useFeed';
import { useToast } from '../../components/ui/Toast';
import Avatar from '../../components/ui/Avatar';
import PostComments from '../../components/feed/PostComments';
import type { PostCategory } from '../../types';

const categoryColors: Record<string, { bg: string; text: string; border: string }> = {
  default: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
};

const categoryPalette = [
  { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
  { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
  { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
];

const roleGradients: Record<string, string> = {
  trainer: 'from-cyan-500 to-sky-600',
  corporate: 'from-amber-500 to-orange-600',
  vendor: 'from-emerald-500 to-teal-600',
  admin: 'from-rose-500 to-red-600',
};

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export default function FeedPage() {
  const { profile } = useAuth();
  const {
    posts, categories, loading, selectedCategory, setSelectedCategory,
    createPost, deletePost, toggleLike, fetchComments, addComment,
  } = useFeed(profile);
  const { showToast } = useToast();

  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<string | null>(null);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [posting, setPosting] = useState(false);
  const [expandedComments, setExpandedComments] = useState<string | null>(null);
  const [showImageInput, setShowImageInput] = useState(false);
  const [focusedPost, setFocusedPost] = useState<string | null>(null);

  const getCategoryStyle = (index: number) => categoryPalette[index % categoryPalette.length];

  const handlePost = async () => {
    if (!newContent.trim()) return;
    setPosting(true);
    const result = await createPost(newContent.trim(), newCategory, newImageUrl.trim() || undefined);
    if (result?.error) {
      showToast(result.error, 'error');
    } else {
      setNewContent('');
      setNewCategory(null);
      setNewImageUrl('');
      setShowImageInput(false);
    }
    setPosting(false);
  };

  const roleGrad = roleGradients[profile?.role || 'trainer'];

  return (
    <div className="max-w-7xl mx-auto animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-soft overflow-hidden">
            <div className={`h-16 bg-gradient-to-r ${roleGrad}`} />
            <div className="px-4 pb-4">
              <div className="-mt-8 mb-3">
                <div className="w-16 h-16 rounded-2xl border-4 border-white shadow-md overflow-hidden">
                  <Avatar src={profile?.avatar_url} size="lg" />
                </div>
              </div>
              <div className="font-bold text-neutral-900 text-sm">{profile?.full_name || 'User'}</div>
              <div className={`text-xs font-semibold capitalize bg-gradient-to-r ${roleGrad} bg-clip-text text-transparent`}>
                {profile?.role}
              </div>
              <div className="mt-3 pt-3 border-t border-neutral-100 grid grid-cols-2 gap-2 text-center">
                <div>
                  <div className="text-base font-bold text-neutral-800">—</div>
                  <div className="text-[10px] text-neutral-500 uppercase tracking-wide">Connections</div>
                </div>
                <div>
                  <div className="text-base font-bold text-neutral-800">—</div>
                  <div className="text-[10px] text-neutral-500 uppercase tracking-wide">Posts</div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-soft p-4">
            <div className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-3">Quick Links</div>
            <div className="space-y-1">
              {[
                { label: 'My Network', href: '/dashboard/network', icon: Users, color: 'text-emerald-500' },
                { label: 'Events', href: '/dashboard/events', icon: Calendar, color: 'text-rose-500' },
                { label: 'Assignments', href: '/dashboard/assignments', icon: Zap, color: 'text-amber-500' },
                { label: 'Content', href: '/dashboard/content', icon: BookOpen, color: 'text-teal-500' },
              ].map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 transition-colors"
                >
                  <link.icon className={`w-4 h-4 ${link.color}`} />
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-soft overflow-hidden">
            <div className={`h-1 bg-gradient-to-r ${roleGrad}`} />
            <div className="p-4">
              <div className="flex gap-3">
                <Avatar src={profile?.avatar_url} size="md" />
                <div className="flex-1 space-y-3">
                  <textarea
                    placeholder="Share something with the community..."
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    rows={newContent ? 3 : 2}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 focus:border-cyan-400 transition-all resize-none"
                  />

                  {showImageInput && (
                    <input
                      type="url"
                      placeholder="Paste image URL..."
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 focus:border-cyan-400 transition-all"
                    />
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <select
                        value={newCategory || ''}
                        onChange={(e) => setNewCategory(e.target.value || null)}
                        className="text-xs rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-neutral-600 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 cursor-pointer"
                      >
                        <option value="">No category</option>
                        {categories.map((c: PostCategory) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setShowImageInput(!showImageInput)}
                        className={`p-1.5 rounded-lg transition-colors ${showImageInput ? 'bg-cyan-50 text-cyan-600' : 'text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100'}`}
                      >
                        <Image className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      onClick={handlePost}
                      disabled={!newContent.trim() || posting}
                      className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-sm font-semibold transition-all
                        bg-gradient-to-r ${roleGrad} text-white shadow-sm hover:shadow-md hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100`}
                    >
                      {posting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      Post
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all border
                ${!selectedCategory
                  ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                  : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300'
                }`}
            >
              All Posts
            </button>
            {categories.map((c: PostCategory, idx: number) => {
              const style = getCategoryStyle(idx);
              const isSelected = selectedCategory === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCategory(c.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all border
                    ${isSelected
                      ? `${style.bg} ${style.text} ${style.border} shadow-sm`
                      : 'bg-white text-neutral-500 border-neutral-200 hover:border-neutral-300'
                    }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-7 h-7 text-neutral-300 animate-spin" />
                <span className="text-sm text-neutral-400">Loading feed...</span>
              </div>
            </div>
          ) : posts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-soft p-10 text-center">
              <Sparkles className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
              <p className="text-neutral-500 font-medium">No posts yet</p>
              <p className="text-sm text-neutral-400 mt-1">Be the first to share something with the community!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post, postIdx) => {
                const catIdx = categories.findIndex((c) => c.id === post.category?.id);
                const catStyle = catIdx >= 0 ? getCategoryStyle(catIdx) : categoryColors.default;
                const authorGrad = roleGradients[post.author?.role || 'trainer'];
                const isOwn = post.author_id === profile?.id;
                const commentsOpen = expandedComments === post.id;

                return (
                  <article
                    key={post.id}
                    className={`bg-white rounded-2xl border shadow-soft transition-all duration-200
                      ${focusedPost === post.id ? 'border-cyan-300 shadow-md' : 'border-neutral-200/80 hover:border-neutral-300 hover:shadow-md'}`}
                    style={{ animationDelay: `${postIdx * 50}ms` }}
                    onFocus={() => setFocusedPost(post.id)}
                    onBlur={() => setFocusedPost(null)}
                  >
                    <div className="p-4">
                      <div className="flex items-start gap-3 mb-3">
                        <div className="relative shrink-0">
                          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${authorGrad} p-0.5`}>
                            <div className="w-full h-full rounded-[10px] overflow-hidden bg-white">
                              <Avatar src={post.author?.avatar_url} size="sm" />
                            </div>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link
                              to={`/dashboard/profile/${post.author_id}`}
                              className="font-bold text-neutral-900 text-sm hover:text-cyan-600 transition-colors"
                            >
                              {post.author?.full_name}
                            </Link>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize bg-gradient-to-r ${authorGrad} text-white`}>
                              {post.author?.role}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-xs text-neutral-400">{formatDate(post.created_at)}</span>
                            {post.category && (
                              <>
                                <span className="text-neutral-300">·</span>
                                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}>
                                  {post.category.name}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {isOwn && (
                            <button
                              onClick={async () => { const r = await deletePost(post.id); if (r?.error) showToast(r.error, 'error'); }}
                              className="p-1.5 rounded-lg text-neutral-300 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button className="p-1.5 rounded-lg text-neutral-300 hover:text-neutral-500 hover:bg-neutral-100 transition-colors">
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm text-neutral-700 whitespace-pre-wrap leading-relaxed mb-3">{post.content}</p>

                      {post.image_url && (
                        <div className="mb-3 rounded-xl overflow-hidden border border-neutral-100">
                          <img
                            src={post.image_url}
                            alt=""
                            className="w-full object-cover max-h-72"
                          />
                        </div>
                      )}

                      <div className="flex items-center gap-1 pt-2.5 border-t border-neutral-100">
                        <button
                          onClick={async () => { const r = await toggleLike(post.id); if (r?.error) showToast(r.error, 'error'); }}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-semibold transition-all
                            ${post.liked_by_me
                              ? 'bg-rose-50 text-rose-500 hover:bg-rose-100'
                              : 'text-neutral-400 hover:bg-neutral-100 hover:text-rose-400'
                            }`}
                        >
                          <Heart className={`w-4 h-4 transition-transform ${post.liked_by_me ? 'fill-current scale-110' : ''}`} />
                          <span>{post.likes_count > 0 ? post.likes_count : ''}</span>
                        </button>
                        <button
                          onClick={() => setExpandedComments(commentsOpen ? null : post.id)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-semibold transition-all
                            ${commentsOpen
                              ? 'bg-sky-50 text-sky-600'
                              : 'text-neutral-400 hover:bg-neutral-100 hover:text-sky-500'
                            }`}
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>{post.comments_count > 0 ? post.comments_count : ''}</span>
                        </button>
                        <div className="flex-1" />
                        <button className="p-1.5 rounded-xl text-neutral-300 hover:text-neutral-500 hover:bg-neutral-100 transition-colors">
                          <Share2 className="w-4 h-4" />
                        </button>
                        <button className="p-1.5 rounded-xl text-neutral-300 hover:text-neutral-500 hover:bg-neutral-100 transition-colors">
                          <Bookmark className="w-4 h-4" />
                        </button>
                      </div>

                      {commentsOpen && (
                        <PostComments
                          postId={post.id}
                          profile={profile}
                          fetchComments={fetchComments}
                          addComment={addComment}
                        />
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="hidden lg:block lg:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-soft p-4">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-amber-500" />
              <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Trending Topics</span>
            </div>
            <div className="space-y-2">
              {[
                { tag: 'Leadership Training', count: '142 posts' },
                { tag: 'L&D Strategy', count: '98 posts' },
                { tag: 'Soft Skills', count: '87 posts' },
                { tag: 'Digital Learning', count: '74 posts' },
                { tag: 'Coaching', count: '61 posts' },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between py-1.5 cursor-pointer group">
                  <div>
                    <div className="text-sm font-semibold text-neutral-700 group-hover:text-cyan-600 transition-colors">
                      #{item.tag}
                    </div>
                    <div className="text-xs text-neutral-400">{item.count}</div>
                  </div>
                  <div className="text-neutral-300 text-xs font-bold">#{i + 1}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-soft p-4">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-cyan-500" />
              <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Upcoming Events</span>
            </div>
            <div className="space-y-3">
              {[
                { title: 'L&D Summit 2026', date: 'Mar 20', type: 'Virtual' },
                { title: 'Trainer Meetup', date: 'Mar 25', type: 'In-Person' },
                { title: 'Skills Workshop', date: 'Apr 2', type: 'Hybrid' },
              ].map((event, i) => (
                <Link
                  key={i}
                  to="/dashboard/events"
                  className="flex items-start gap-3 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-400 to-pink-600 flex flex-col items-center justify-center text-white shrink-0">
                    <div className="text-[10px] font-bold leading-none">{event.date.split(' ')[0]}</div>
                    <div className="text-xs font-black leading-none">{event.date.split(' ')[1]}</div>
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-neutral-700 group-hover:text-cyan-600 transition-colors leading-tight">{event.title}</div>
                    <div className="text-xs text-neutral-400 mt-0.5">{event.type}</div>
                  </div>
                </Link>
              ))}
              <Link to="/dashboard/events" className="block text-xs font-semibold text-cyan-600 hover:text-cyan-700 transition-colors pt-1">
                View all events →
              </Link>
            </div>
          </div>

          <div className="bg-gradient-to-br from-neutral-900 to-neutral-800 rounded-2xl p-4 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold uppercase tracking-widest text-white/60">Quick Action</span>
            </div>
            <p className="text-sm font-semibold mb-3 leading-snug">Complete your profile to get more visibility</p>
            <Link
              to="/dashboard/profile"
              className="block w-full text-center py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 text-white text-sm font-bold hover:shadow-lg transition-all hover:scale-[1.02]"
            >
              Update Profile
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
