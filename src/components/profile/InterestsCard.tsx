import { useState, useEffect } from 'react';
import { Heart, Plus, X as XIcon, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';

const SUGGESTED_INTERESTS = [
  'Leadership', 'Communication', 'Project Management', 'Agile', 'Data Science',
  'Cloud Computing', 'Cybersecurity', 'Digital Marketing', 'Sales Training',
  'Change Management', 'Soft Skills', 'Team Building', 'Design Thinking',
  'AI & Machine Learning', 'DevOps', 'Finance', 'HR & People Ops',
  'Compliance', 'Diversity & Inclusion', 'Wellness',
];

interface InterestsCardProps {
  userId?: string;
}

export default function InterestsCard({ userId }: InterestsCardProps) {
  const [interests, setInterests] = useState<{ id: string; interest: string }[]>([]);
  const [newInterest, setNewInterest] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!userId) return;
    supabase
      .from('user_interests')
      .select('id, interest')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data) setInterests(data);
        setLoading(false);
      });
  }, [userId]);

  const addInterest = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || !userId) return;
    if (interests.some((i) => i.interest.toLowerCase() === trimmed.toLowerCase())) return;

    setSaving(true);
    const { data, error } = await supabase
      .from('user_interests')
      .insert({ user_id: userId, interest: trimmed })
      .select('id, interest')
      .maybeSingle();

    if (!error && data) {
      setInterests((prev) => [...prev, data]);
    }
    setNewInterest('');
    setSaving(false);
  };

  const removeInterest = async (id: string) => {
    await supabase.from('user_interests').delete().eq('id', id);
    setInterests((prev) => prev.filter((i) => i.id !== id));
  };

  const currentInterestNames = new Set(interests.map((i) => i.interest.toLowerCase()));
  const suggestions = SUGGESTED_INTERESTS.filter(
    (s) => !currentInterestNames.has(s.toLowerCase())
  );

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
      <div className="flex items-center gap-2 mb-6">
        <Heart className="w-5 h-5 text-primary-600" />
        <h3 className="text-lg font-semibold text-neutral-800">Interests</h3>
      </div>
      <p className="text-sm text-neutral-500 mb-5">
        Select topics you're interested in. These help personalize your feed and recommendations.
      </p>

      <div className="flex flex-wrap gap-2 mb-5">
        {interests.map((item) => (
          <span
            key={item.id}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-primary-50 text-primary-700 border border-primary-200"
          >
            {item.interest}
            <button
              onClick={() => removeInterest(item.id)}
              className="p-0.5 rounded-full hover:bg-primary-200 transition-colors"
            >
              <XIcon className="w-3 h-3" />
            </button>
          </span>
        ))}
        {interests.length === 0 && (
          <p className="text-sm text-neutral-400 italic">No interests added yet.</p>
        )}
      </div>

      <div className="flex gap-2 mb-5">
        <Input
          value={newInterest}
          onChange={(e) => setNewInterest(e.target.value)}
          placeholder="Type a custom interest..."
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addInterest(newInterest);
            }
          }}
        />
        <Button
          variant="outline"
          size="md"
          onClick={() => addInterest(newInterest)}
          loading={saving}
          icon={<Plus className="w-4 h-4" />}
        >
          Add
        </Button>
      </div>

      {suggestions.length > 0 && (
        <div>
          <p className="text-xs font-medium text-neutral-500 uppercase tracking-wide mb-2">Suggestions</p>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.slice(0, 12).map((s) => (
              <button
                key={s}
                onClick={() => addInterest(s)}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-neutral-100 text-neutral-600 hover:bg-primary-50 hover:text-primary-700 border border-neutral-200 hover:border-primary-200 transition-all duration-200"
              >
                + {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
