import { useState, useCallback } from 'react';
import { Award, Plus, Trash2, Search, X, Loader2, Medal, Star, Trophy, ShieldCheck, Zap } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useAwards } from '../../hooks/useAwards';
import { logAdminAction } from '../../lib/auditLog';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import Modal from '../../components/ui/Modal';
import type { Profile } from '../../types';

const ICON_OPTIONS = [
  { value: 'Award', label: 'Award', icon: Award },
  { value: 'Trophy', label: 'Trophy', icon: Trophy },
  { value: 'Medal', label: 'Medal', icon: Medal },
  { value: 'Star', label: 'Star', icon: Star },
  { value: 'ShieldCheck', label: 'Shield', icon: ShieldCheck },
  { value: 'Zap', label: 'Zap', icon: Zap },
];

const ICON_MAP: Record<string, typeof Award> = {
  Award, Trophy, Medal, Star, ShieldCheck, Zap,
};

function AwardIconComponent({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICON_MAP[icon] || Award;
  return <Icon className={className} />;
}

export default function AwardsManagement() {
  const { profile } = useAuth();
  const { awards, loading, createAward, deleteAward } = useAwards(profile);

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [searching, setSearching] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [awardTitle, setAwardTitle] = useState('');
  const [awardDesc, setAwardDesc] = useState('');
  const [awardIcon, setAwardIcon] = useState('Award');
  const [isPublic, setIsPublic] = useState(true);
  const [tableSearch, setTableSearch] = useState('');

  const searchUsers = useCallback(async (q: string) => {
    if (!q.trim()) { setSearchResults([]); return; }
    setSearching(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .neq('role', 'admin')
      .or(`full_name.ilike.%${q}%,email.ilike.%${q}%`)
      .limit(8);
    if (data) setSearchResults(data as Profile[]);
    setSearching(false);
  }, []);

  const resetForm = () => {
    setAwardTitle('');
    setAwardDesc('');
    setAwardIcon('Award');
    setIsPublic(true);
    setSelectedUser(null);
    setUserSearch('');
    setSearchResults([]);
    setFormError(null);
  };

  const handleCreate = async () => {
    if (!awardTitle.trim()) { setFormError('Title is required'); return; }
    if (!selectedUser) { setFormError('Please select a recipient'); return; }
    setFormError(null);
    setSaving(true);
    const { error } = await createAward({
      title: awardTitle.trim(),
      description: awardDesc.trim(),
      icon: awardIcon,
      awarded_to: selectedUser.id,
      is_public: isPublic,
    });
    if (!error) {
      if (profile) {
        await logAdminAction(profile.id, 'award_granted', 'user', selectedUser.id, {
          award_title: awardTitle,
          recipient: selectedUser.full_name,
        });
      }
      setShowModal(false);
      resetForm();
    } else {
      setFormError(error);
    }
    setSaving(false);
  };

  const handleDelete = async (id: string, recipientName: string, awardTitle: string) => {
    if (!confirm(`Revoke "${awardTitle}" from ${recipientName}?`)) return;
    const result = await deleteAward(id);
    if (result.error) {
      setFormError(result.error);
      return;
    }
    if (profile) {
      await logAdminAction(profile.id, 'award_revoked', 'user', id, { award_title: awardTitle });
    }
  };

  const filtered = awards.filter((a) => {
    if (!tableSearch.trim()) return true;
    const q = tableSearch.toLowerCase();
    return (
      a.title.toLowerCase().includes(q) ||
      (a.recipient?.full_name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">Awards Management</h1>
          <p className="text-neutral-500 mt-1">Recognize and celebrate outstanding community members.</p>
        </div>
        <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setShowModal(true)}>
          Grant Award
        </Button>
      </div>

      <div className="flex gap-3 items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search awards or recipients..."
            value={tableSearch}
            onChange={(e) => setTableSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <span className="text-sm text-neutral-500">{filtered.length} award{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <Award className="w-12 h-12 text-neutral-200 mx-auto mb-3" />
          <p className="text-neutral-500">No awards granted yet. Recognize your community members!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((award) => (
            <Card key={award.id} padding="md" className="relative group">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shrink-0">
                  <AwardIconComponent icon={award.icon} className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-neutral-800 text-sm leading-snug">{award.title}</h3>
                    <button
                      onClick={() => handleDelete(award.id, award.recipient?.full_name || 'User', award.title)}
                      className="text-neutral-300 hover:text-error-500 transition-colors opacity-0 group-hover:opacity-100 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {award.description && (
                    <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2">{award.description}</p>
                  )}
                  {award.recipient && (
                    <div className="flex items-center gap-2 mt-3">
                      <Avatar src={award.recipient.avatar_url} size="xs" />
                      <span className="text-xs font-medium text-neutral-700">{award.recipient.full_name}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs text-neutral-400">
                      {new Date(award.awarded_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <Badge variant={award.is_public ? 'success' : 'neutral'} size="sm">
                      {award.is_public ? 'Public' : 'Private'}
                    </Badge>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => { setShowModal(false); resetForm(); }} title="Grant Award" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Award Title</label>
            <input
              type="text"
              value={awardTitle}
              onChange={(e) => setAwardTitle(e.target.value)}
              placeholder="e.g. Top Contributor of the Month"
              className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Description (optional)</label>
            <textarea
              value={awardDesc}
              onChange={(e) => setAwardDesc(e.target.value)}
              rows={2}
              placeholder="Describe why this award is being given..."
              className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">Icon</label>
            <div className="flex gap-2 flex-wrap">
              {ICON_OPTIONS.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAwardIcon(value)}
                  className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg border transition-colors ${
                    awardIcon === value
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-neutral-200 hover:border-neutral-300 text-neutral-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-xs">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Recipient</label>
            <div className="relative">
              {selectedUser ? (
                <div className="flex items-center gap-3 px-3 py-2.5 border border-primary-300 bg-primary-50 rounded-xl">
                  <Avatar src={selectedUser.avatar_url} size="xs" />
                  <span className="text-sm font-medium text-primary-800 flex-1">{selectedUser.full_name}</span>
                  <button onClick={() => setSelectedUser(null)} className="text-primary-400 hover:text-primary-700">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => { setUserSearch(e.target.value); searchUsers(e.target.value); }}
                    placeholder="Search by name or email..."
                    className="w-full pl-9 pr-3 py-2.5 border border-neutral-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  {searching && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 animate-spin" />
                  )}
                  {searchResults.length > 0 && (
                    <div className="absolute z-10 top-full mt-1 w-full bg-white border border-neutral-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                      {searchResults.map((user) => (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => { setSelectedUser(user); setUserSearch(''); setSearchResults([]); }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-neutral-50 text-left"
                        >
                          <Avatar src={user.avatar_url} size="xs" />
                          <div>
                            <p className="text-sm font-medium text-neutral-800">{user.full_name}</p>
                            <p className="text-xs text-neutral-400 capitalize">{user.role} · {user.email}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsPublic(!isPublic)}
              className={`relative w-10 h-6 rounded-full transition-colors ${isPublic ? 'bg-primary-500' : 'bg-neutral-300'}`}
            >
              <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${isPublic ? 'translate-x-4' : ''}`} />
            </button>
            <span className="text-sm text-neutral-700">Show publicly on recipient's profile</span>
          </div>

          {formError && <p className="text-sm text-error-600 bg-error-50 px-3 py-2 rounded-lg">{formError}</p>}

          <div className="flex gap-3 pt-1">
            <Button variant="primary" onClick={handleCreate} loading={saving} className="flex-1">
              Grant Award
            </Button>
            <Button variant="outline" onClick={() => { setShowModal(false); resetForm(); }}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
