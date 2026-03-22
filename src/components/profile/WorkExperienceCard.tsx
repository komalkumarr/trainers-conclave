import { useState, useEffect } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Building2,
  Loader2,
  X as XIcon,
  Save,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import RichTextEditor from '../ui/RichTextEditor';
import type { TrainerWorkExperience } from '../../types';

interface WorkExperienceCardProps {
  userId?: string;
}

const EMPTY_ENTRY: Omit<TrainerWorkExperience, 'id' | 'user_id' | 'created_at'> = {
  company_name: '',
  role: '',
  duration: '',
  description: '',
};

export default function WorkExperienceCard({ userId }: WorkExperienceCardProps) {
  const [entries, setEntries] = useState<TrainerWorkExperience[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY_ENTRY);
  const [saving, setSaving] = useState(false);

  const fetchEntries = async () => {
    if (!userId) return;
    const { data } = await supabase
      .from('trainer_work_experience')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    setEntries(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchEntries();
  }, [userId]);

  const handleAdd = async () => {
    if (!userId || !form.company_name.trim()) return;
    setSaving(true);
    await supabase.from('trainer_work_experience').insert({
      user_id: userId,
      company_name: form.company_name,
      role: form.role,
      duration: form.duration,
      description: form.description,
    });
    setForm(EMPTY_ENTRY);
    setAdding(false);
    setSaving(false);
    await fetchEntries();
  };

  const handleUpdate = async () => {
    if (!editing || !form.company_name.trim()) return;
    setSaving(true);
    await supabase
      .from('trainer_work_experience')
      .update({
        company_name: form.company_name,
        role: form.role,
        duration: form.duration,
        description: form.description,
      })
      .eq('id', editing);
    setEditing(null);
    setForm(EMPTY_ENTRY);
    setSaving(false);
    await fetchEntries();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('trainer_work_experience').delete().eq('id', id);
    await fetchEntries();
  };

  const startEdit = (entry: TrainerWorkExperience) => {
    setEditing(entry.id);
    setAdding(false);
    setForm({
      company_name: entry.company_name,
      role: entry.role,
      duration: entry.duration,
      description: entry.description,
    });
  };

  const cancelForm = () => {
    setAdding(false);
    setEditing(null);
    setForm(EMPTY_ENTRY);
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
          <Building2 className="w-5 h-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-neutral-800">Professional Work Experience</h3>
        </div>
        {!adding && !editing && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setAdding(true);
              setForm(EMPTY_ENTRY);
            }}
            icon={<Plus className="w-4 h-4" />}
          >
            Add Experience
          </Button>
        )}
      </div>

      {(adding || editing) && (
        <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50 mb-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Company Name"
              value={form.company_name}
              onChange={(e) => setForm((p) => ({ ...p, company_name: e.target.value }))}
              placeholder="Company name"
            />
            <Input
              label="Role / Designation"
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              placeholder="e.g., Senior Manager"
            />
          </div>
          <Input
            label="Duration"
            value={form.duration}
            onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))}
            placeholder="e.g., Jan 2018 - Dec 2022 (4 years)"
          />
          <RichTextEditor
            label="Description"
            value={form.description}
            onChange={(html) => setForm((p) => ({ ...p, description: html }))}
            placeholder="Describe your responsibilities and achievements..."
          />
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

      {entries.length === 0 && !adding ? (
        <p className="text-sm text-neutral-400 text-center py-6">
          No work experience added yet. Click "Add Experience" to get started.
        </p>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="p-4 rounded-xl border border-neutral-200 bg-white hover:border-neutral-300 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-secondary-50 flex items-center justify-center shrink-0 mt-0.5">
                    <Building2 className="w-5 h-5 text-secondary-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-neutral-800">{entry.company_name}</h4>
                    {entry.role && (
                      <p className="text-sm text-neutral-600 mt-0.5">{entry.role}</p>
                    )}
                    {entry.duration && (
                      <p className="text-xs text-neutral-400 mt-0.5">{entry.duration}</p>
                    )}
                    {entry.description && (
                      <div
                        className="text-sm text-neutral-600 mt-2 prose prose-sm max-w-none"
                        dangerouslySetInnerHTML={{ __html: entry.description }}
                      />
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => startEdit(entry)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-error-600 hover:bg-error-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
