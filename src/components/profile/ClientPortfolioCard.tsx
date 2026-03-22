import { useState, useEffect } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Briefcase,
  Loader2,
  X as XIcon,
  Save,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import type { TrainerClient } from '../../types';

interface ClientPortfolioCardProps {
  userId?: string;
}

const EMPTY_CLIENT: Omit<TrainerClient, 'id' | 'user_id' | 'created_at'> = {
  client_name: '',
  website: '',
  engagement_type: '',
  year: '',
};

export default function ClientPortfolioCard({ userId }: ClientPortfolioCardProps) {
  const [clients, setClients] = useState<TrainerClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY_CLIENT);
  const [saving, setSaving] = useState(false);

  const fetchClients = async () => {
    if (!userId) return;
    const { data } = await supabase
      .from('trainer_clients')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    setClients(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchClients();
  }, [userId]);

  const handleAdd = async () => {
    if (!userId || !form.client_name.trim()) return;
    setSaving(true);
    await supabase.from('trainer_clients').insert({
      user_id: userId,
      client_name: form.client_name,
      website: form.website,
      engagement_type: form.engagement_type,
      year: form.year || null,
    });
    setForm(EMPTY_CLIENT);
    setAdding(false);
    setSaving(false);
    await fetchClients();
  };

  const handleUpdate = async () => {
    if (!editing || !form.client_name.trim()) return;
    setSaving(true);
    await supabase
      .from('trainer_clients')
      .update({
        client_name: form.client_name,
        website: form.website,
        engagement_type: form.engagement_type,
        year: form.year || null,
      })
      .eq('id', editing);
    setEditing(null);
    setForm(EMPTY_CLIENT);
    setSaving(false);
    await fetchClients();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('trainer_clients').delete().eq('id', id);
    await fetchClients();
  };

  const startEdit = (client: TrainerClient) => {
    setEditing(client.id);
    setAdding(false);
    setForm({
      client_name: client.client_name,
      website: client.website,
      engagement_type: client.engagement_type,
      year: client.year || '',
    });
  };

  const cancelForm = () => {
    setAdding(false);
    setEditing(null);
    setForm(EMPTY_CLIENT);
  };

  if (loading) {
    return (
      <Card padding="lg">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-primary-600 animate-spin" />
        </div>
      </Card>
    );
  }

  return (
    <Card padding="lg">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-neutral-800">Clients Worked With</h3>
        </div>
        {!adding && !editing && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setAdding(true);
              setForm(EMPTY_CLIENT);
            }}
            icon={<Plus className="w-4 h-4" />}
          >
            Add Client
          </Button>
        )}
      </div>

      {(adding || editing) && (
        <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50 mb-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Client Name"
              value={form.client_name}
              onChange={(e) => setForm((p) => ({ ...p, client_name: e.target.value }))}
              placeholder="Organization name"
            />
            <Input
              label="Website"
              value={form.website}
              onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
              placeholder="https://client.com"
            />
            <Select
              label="Engagement Type"
              value={form.engagement_type}
              onChange={(e) => setForm((p) => ({ ...p, engagement_type: e.target.value }))}
            >
              <option value="">Select type</option>
              <option value="Training">Training</option>
              <option value="Consulting">Consulting</option>
              <option value="Other">Other</option>
            </Select>
            <Input
              label="Year (optional)"
              value={form.year || ''}
              onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))}
              placeholder="e.g., 2024"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={editing ? handleUpdate : handleAdd}
              loading={saving}
              icon={<Save className="w-4 h-4" />}
            >
              {editing ? 'Update' : 'Add'}
            </Button>
            <Button variant="ghost" size="sm" onClick={cancelForm} icon={<XIcon className="w-4 h-4" />}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {clients.length === 0 && !adding ? (
        <p className="text-sm text-neutral-400 text-center py-6">
          No clients added yet. Click "Add Client" to get started.
        </p>
      ) : (
        <div className="space-y-3">
          {clients.map((client) => (
            <div
              key={client.id}
              className="flex items-center gap-4 p-4 rounded-xl border border-neutral-200 bg-white hover:border-neutral-300 transition-colors"
            >
              <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5 text-primary-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-neutral-800">
                    {client.client_name}
                  </span>
                  {client.engagement_type && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-500">
                      {client.engagement_type}
                    </span>
                  )}
                  {client.year && (
                    <span className="text-xs text-neutral-400">{client.year}</span>
                  )}
                </div>
                {client.website && (
                  <a
                    href={client.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-primary-600 hover:underline flex items-center gap-1 mt-0.5"
                  >
                    {client.website}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => startEdit(client)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(client.id)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-error-600 hover:bg-error-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
