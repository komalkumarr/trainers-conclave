import { useState, useEffect } from 'react';
import { Send, Loader2 } from 'lucide-react';
import Avatar from '../ui/Avatar';
import { useToast } from '../ui/Toast';
import type { Profile, PostComment } from '../../types';

interface PostCommentsProps {
  postId: string;
  profile: Profile | null;
  fetchComments: (postId: string) => Promise<PostComment[]>;
  addComment: (postId: string, content: string) => Promise<{ error: string | null } | undefined>;
}

export default function PostComments({ postId, profile, fetchComments, addComment }: PostCommentsProps) {
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    setLoading(true);
    fetchComments(postId).then((data) => {
      setComments(data);
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, [postId, fetchComments]);

  const handleSubmit = async () => {
    if (!text.trim()) return;
    setSubmitting(true);
    const result = await addComment(postId, text.trim());
    if (result?.error) {
      showToast(result.error, 'error');
    } else {
      setText('');
      const updated = await fetchComments(postId);
      setComments(updated);
    }
    setSubmitting(false);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="mt-3 pt-3 border-t border-neutral-100 space-y-3">
      {loading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="w-4 h-4 text-neutral-300 animate-spin" />
        </div>
      ) : (
        comments.map((c) => (
          <div key={c.id} className="flex gap-2.5">
            <Avatar src={c.author?.avatar_url} size="sm" />
            <div className="flex-1 bg-neutral-50 rounded-xl px-3 py-2">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-xs font-semibold text-neutral-700">{c.author?.full_name}</span>
                <span className="text-xs text-neutral-400">{formatDate(c.created_at)}</span>
              </div>
              <p className="text-sm text-neutral-600">{c.content}</p>
            </div>
          </div>
        ))
      )}

      <div className="flex gap-2 items-center">
        <Avatar src={profile?.avatar_url} size="sm" />
        <div className="flex-1 flex gap-2">
          <input
            type="text"
            placeholder="Write a comment..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}
            className="flex-1 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <button
            onClick={handleSubmit}
            disabled={!text.trim() || submitting}
            className="p-2 rounded-lg text-primary-600 hover:bg-primary-50 disabled:opacity-50 transition-colors"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
