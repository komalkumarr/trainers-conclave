import { useState, useEffect } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  GraduationCap,
  Loader2,
  X as XIcon,
  Save,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Textarea from '../ui/Textarea';
import type { TrainerAssignmentDelivered } from '../../types';

interface TrainingAssignmentsCardProps {
  userId?: string;
}

const EMPTY_ENTRY: Omit<TrainerAssignmentDelivered, 'id' | 'user_id' | 'created_at'> = {
  client_organization: '',
  program_title: '',
  topic_domain: '',
  duration: '',
  year: '',
  feedback_outcome: '',
};

export default function TrainingAssignmentsCard({ userId }: TrainingAssignmentsCardProps) {
  const [entries, setEntries] = useState<TrainerAssignmentDelivered[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY_ENTRY);
  const [saving, setSaving] = useState(false);

  const fetchEntries = async () => {
    if (!userId) return;
    const { data } = await supabase
      .from('trainer_assignments_delivered')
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
    if (!userId || !form.client_organization.trim()) return;
    setSaving(true);
    await supabase.from('trainer_assignments_delivered').insert({
      user_id: userId,
      client_organization: form.client_organization,
      program_title: form.program_title,
      topic_domain: form.topic_domain,
      duration: form.duration,
      year: form.year || null,
      feedback_outcome: form.feedback_outcome,
    });
    setForm(EMPTY_ENTRY);
    setAdding(false);
    setSaving(false);
    await fetchEntries();
  };

  const handleUpdate = async () => {
    if (!editing || !form.client_organization.trim()) return;
    setSaving(true);
    await supabase
      .from('trainer_assignments_delivered')
      .update({
        client_organization: form.client_organization,
        program_title: form.program_title,
        topic_domain: form.topic_domain,
        duration: form.duration,
        year: form.year || null,
        feedback_outcome: form.feedback_outcome,
      })
      .eq('id', editing);
    setEditing(null);
    setForm(EMPTY_ENTRY);
    setSaving(false);
    await fetchEntries();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('trainer_assignments_delivered').delete().eq('id', id);
    await fetchEntries();
  };

  const startEdit = (entry: TrainerAssignmentDelivered) => {
    setEditing(entry.id);
    setAdding(false);
    setForm({
      client_organization: entry.client_organization,
      program_title: entry.program_title,
      topic_domain: entry.topic_domain,
      duration: entry.duration,
      year: entry.year || '',
      feedback_outcome: entry.feedback_outcome,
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
          <GraduationCap className="w-5 h-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-neutral-800">Training Assignments Delivered</h3>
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
            Add Assignment
          </Button>
        )}
      </div>

      {(adding || editing) && (
        <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50 mb-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Client Organization"
              value={form.client_organization}
              onChange={(e) => setForm((p) => ({ ...p, client_organization: e.target.value }))}
              placeholder="Organization name"
            />
            <Input
              label="Program Title"
              value={form.program_title}
              onChange={(e) => setForm((p) => ({ ...p, program_title: e.target.value }))}
              placeholder="e.g., Leadership Development Program"
            />
            <Input
              label="Topic / Domain"
              value={form.topic_domain}
              onChange={(e) => setForm((p) => ({ ...p, topic_domain: e.target.value }))}
              placeholder="e.g., Leadership, Communication"
            />
            <Input
              label="Duration"
              value={form.duration}
              onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))}
              placeholder="e.g., 3 days"
            />
            <Input
              label="Year (optional)"
              value={form.year || ''}
              onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))}
              placeholder="e.g., 2024"
            />
          </div>
          <Textarea
            label="Feedback / Outcome (optional)"
            value={form.feedback_outcome}
            onChange={(e) => setForm((p) => ({ ...p, feedback_outcome: e.target.value }))}
            placeholder="Describe the feedback received or key outcomes..."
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
          No training assignments added yet. Click "Add Assignment" to get started.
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
                  <div className="w-10 h-10 rounded-lg bg-accent-50 flex items-center justify-center shrink-0 mt-0.5">
                    <GraduationCap className="w-5 h-5 text-accent-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-semibold text-neutral-800">
                        {entry.client_organization}
                      </h4>
                      {entry.year && (
                        <span className="text-xs text-neutral-400">{entry.year}</span>
                      )}
                    </div>
                    {entry.program_title && (
                      <p className="text-sm text-neutral-700 mt-0.5">{entry.program_title}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      {entry.topic_domain && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-accent-50 text-accent-700">
                          {entry.topic_domain}
                        </span>
                      )}
                      {entry.duration && (
                        <span className="text-xs text-neutral-400">{entry.duration}</span>
                      )}
                    </div>
                    {entry.feedback_outcome && (
                      <p className="text-sm text-neutral-500 mt-2 italic">
                        "{entry.feedback_outcome}"
                      </p>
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
