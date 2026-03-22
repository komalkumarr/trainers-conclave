import { useState } from 'react';
import {
  FileText, Video, BookOpen, Plus, Search, ExternalLink, Trash2,
  Loader2, Download, Lock,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useContent } from '../../hooks/useContent';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Modal from '../../components/ui/Modal';
import type { ContentType, ContentItem } from '../../types';

const TYPE_CONFIG: Record<ContentType, { icon: typeof FileText; label: string; color: string }> = {
  whitepaper: { icon: FileText, label: 'Whitepaper', color: 'bg-primary-50 text-primary-600' },
  video: { icon: Video, label: 'Video', color: 'bg-secondary-50 text-secondary-600' },
  article: { icon: BookOpen, label: 'Article', color: 'bg-accent-50 text-accent-600' },
};

const CATEGORIES = [
  'Leadership', 'Sales Training', 'Digital Marketing', 'Soft Skills',
  'Technology', 'HR & Compliance', 'Strategy', 'Innovation',
];

export default function ContentPage() {
  const { profile } = useAuth();
  const {
    items, loading, filterType, setFilterType, searchQuery, setSearchQuery,
    createItem, deleteItem,
  } = useContent(profile);

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', content_type: 'article' as ContentType,
    url: '', thumbnail_url: '', category: '', tags: '' as string, access_level: 'public',
  });
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (!form.title.trim() || !form.url.trim()) return;
    setSaving(true);
    await createItem({
      ...form,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
    });
    setSaving(false);
    setShowCreate(false);
    setForm({ title: '', description: '', content_type: 'article', url: '', thumbnail_url: '', category: '', tags: '', access_level: 'public' });
  };

  const typeFilters: { value: ContentType | 'all'; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'whitepaper', label: 'Whitepapers' },
    { value: 'video', label: 'Videos' },
    { value: 'article', label: 'Articles' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">Content Library</h1>
          <p className="text-neutral-500 mt-1">Browse whitepapers, videos, and articles from the community.</p>
        </div>
        <Button onClick={() => setShowCreate(true)} icon={<Plus className="w-4 h-4" />}>
          Publish Content
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="flex-1 w-full sm:max-w-xs">
          <Input
            placeholder="Search content..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="w-4 h-4" />}
          />
        </div>
        <div className="flex gap-2">
          {typeFilters.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilterType(f.value)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors
                ${filterType === f.value ? 'bg-primary-600 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <Card padding="lg">
          <div className="text-center py-12">
            <div className="w-14 h-14 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-7 h-7 text-neutral-400" />
            </div>
            <p className="text-neutral-500 mb-1">No content found.</p>
            <p className="text-sm text-neutral-400">Be the first to publish a whitepaper, video, or article.</p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item: ContentItem) => {
            const config = TYPE_CONFIG[item.content_type];
            const Icon = config.icon;
            return (
              <Card key={item.id} hover padding="none" className="overflow-hidden">
                {item.thumbnail_url ? (
                  <img src={item.thumbnail_url} alt="" className="w-full h-40 object-cover" />
                ) : (
                  <div className={`w-full h-40 flex items-center justify-center ${config.color} bg-opacity-30`}>
                    <Icon className="w-12 h-12 opacity-40" />
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant={item.content_type === 'whitepaper' ? 'primary' : item.content_type === 'video' ? 'secondary' : 'accent'} size="sm">
                      {config.label}
                    </Badge>
                    {item.access_level === 'premium' && (
                      <Badge variant="warning" size="sm" icon={<Lock className="w-3 h-3" />}>Premium</Badge>
                    )}
                  </div>
                  <h3 className="font-semibold text-neutral-800 text-sm line-clamp-2 mb-1">{item.title}</h3>
                  <p className="text-xs text-neutral-500 line-clamp-2 mb-3">{item.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs text-neutral-400">
                      <Download className="w-3 h-3" />
                      {item.download_count} views
                    </div>
                    <div className="flex items-center gap-1">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg text-primary-600 hover:bg-primary-50 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      {item.author_id === profile?.id && (
                        <button
                          onClick={() => deleteItem(item.id)}
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-error-500 hover:bg-error-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Publish Content">
        <div className="space-y-4">
          <Input
            label="Title"
            placeholder="Content title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <Textarea
            label="Description"
            placeholder="Brief description..."
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Type</label>
              <select
                value={form.content_type}
                onChange={(e) => setForm({ ...form, content_type: e.target.value as ContentType })}
                className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="article">Article</option>
                <option value="whitepaper">Whitepaper</option>
                <option value="video">Video</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Access</label>
              <select
                value={form.access_level}
                onChange={(e) => setForm({ ...form, access_level: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="public">Public</option>
                <option value="free">Free (Logged in)</option>
                <option value="premium">Premium Only</option>
              </select>
            </div>
          </div>
          <Input
            label="URL"
            placeholder="https://example.com/content"
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
            required
          />
          <Input
            label="Thumbnail URL (optional)"
            placeholder="https://example.com/thumbnail.jpg"
            value={form.thumbnail_url}
            onChange={(e) => setForm({ ...form, thumbnail_url: e.target.value })}
          />
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <Input
            label="Tags (comma separated)"
            placeholder="training, leadership, workshop"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} loading={saving} disabled={!form.title.trim() || !form.url.trim()}>
              Publish
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
