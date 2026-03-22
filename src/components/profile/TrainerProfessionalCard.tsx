import { useState, useEffect } from 'react';
import { Save, Plus, X as XIcon, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Badge from '../ui/Badge';
import RichTextEditor from '../ui/RichTextEditor';

interface TrainerProfessionalCardProps {
  userId?: string;
}

export default function TrainerProfessionalCard({ userId }: TrainerProfessionalCardProps) {
  const [data, setData] = useState({
    headline: '',
    bio: '',
    training_philosophy: '',
    experience_summary: '',
    expertise: [] as string[],
    years_experience: 0,
    certifications: [] as string[],
    hourly_rate: '' as string | number,
  });
  const [newExpertise, setNewExpertise] = useState('');
  const [newCert, setNewCert] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!userId) return;
    supabase
      .from('trainer_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data: tp }) => {
        if (tp) {
          setData({
            headline: tp.headline || '',
            bio: tp.bio || '',
            training_philosophy: tp.training_philosophy || '',
            experience_summary: tp.experience_summary || '',
            expertise: tp.expertise || [],
            years_experience: tp.years_experience || 0,
            certifications: tp.certifications || [],
            hourly_rate: tp.hourly_rate || '',
          });
        }
        setLoading(false);
      });
  }, [userId]);

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    await supabase
      .from('trainer_profiles')
      .update({
        headline: data.headline,
        bio: data.bio,
        training_philosophy: data.training_philosophy,
        experience_summary: data.experience_summary,
        expertise: data.expertise,
        years_experience: data.years_experience,
        certifications: data.certifications,
        hourly_rate: data.hourly_rate ? Number(data.hourly_rate) : null,
      })
      .eq('user_id', userId);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const addExpertise = () => {
    if (newExpertise.trim() && !data.expertise.includes(newExpertise.trim())) {
      setData((prev) => ({ ...prev, expertise: [...prev.expertise, newExpertise.trim()] }));
      setNewExpertise('');
    }
  };

  const addCert = () => {
    if (newCert.trim() && !data.certifications.includes(newCert.trim())) {
      setData((prev) => ({
        ...prev,
        certifications: [...prev.certifications, newCert.trim()],
      }));
      setNewCert('');
    }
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
      <h3 className="text-lg font-semibold text-neutral-800 mb-6">Professional Details</h3>

      <div className="space-y-5">
        <Input
          label="Professional Headline"
          value={data.headline}
          onChange={(e) => setData((p) => ({ ...p, headline: e.target.value }))}
          placeholder="e.g., Senior Leadership Trainer | 15+ Years Experience"
        />

        <RichTextEditor
          label="Bio"
          value={data.bio}
          onChange={(html) => setData((p) => ({ ...p, bio: html }))}
          placeholder="Tell potential clients about yourself..."
        />

        <RichTextEditor
          label="Training Philosophy"
          value={data.training_philosophy}
          onChange={(html) => setData((p) => ({ ...p, training_philosophy: html }))}
          placeholder="Describe your approach to training and development..."
        />

        <RichTextEditor
          label="Experience Summary"
          value={data.experience_summary}
          onChange={(html) => setData((p) => ({ ...p, experience_summary: html }))}
          placeholder="Summarize your professional experience..."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Years of Experience"
            type="number"
            value={String(data.years_experience)}
            onChange={(e) =>
              setData((p) => ({ ...p, years_experience: parseInt(e.target.value) || 0 }))
            }
          />
          <Input
            label="Hourly Rate (INR)"
            type="number"
            value={String(data.hourly_rate)}
            onChange={(e) => setData((p) => ({ ...p, hourly_rate: e.target.value }))}
            placeholder="e.g., 5000"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-2">
            Areas of Expertise
          </label>
          <div className="flex flex-wrap gap-2 mb-3">
            {data.expertise.map((item) => (
              <Badge key={item} variant="primary" size="md">
                {item}
                <button
                  onClick={() =>
                    setData((p) => ({
                      ...p,
                      expertise: p.expertise.filter((e) => e !== item),
                    }))
                  }
                >
                  <XIcon className="w-3 h-3 ml-1" />
                </button>
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={newExpertise}
              onChange={(e) => setNewExpertise(e.target.value)}
              placeholder="Add expertise (e.g., Leadership)"
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addExpertise())}
            />
            <Button
              variant="outline"
              size="md"
              onClick={addExpertise}
              icon={<Plus className="w-4 h-4" />}
            >
              Add
            </Button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-2">
            Certifications
          </label>
          <div className="flex flex-wrap gap-2 mb-3">
            {data.certifications.map((item) => (
              <Badge key={item} variant="accent" size="md">
                {item}
                <button
                  onClick={() =>
                    setData((p) => ({
                      ...p,
                      certifications: p.certifications.filter((c) => c !== item),
                    }))
                  }
                >
                  <XIcon className="w-3 h-3 ml-1" />
                </button>
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={newCert}
              onChange={(e) => setNewCert(e.target.value)}
              placeholder="Add certification (e.g., PMP)"
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCert())}
            />
            <Button
              variant="outline"
              size="md"
              onClick={addCert}
              icon={<Plus className="w-4 h-4" />}
            >
              Add
            </Button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 mt-6">
        <Button
          onClick={handleSave}
          loading={saving}
          icon={<Save className="w-4 h-4" />}
        >
          Save Professional Details
        </Button>
        {saved && (
          <span className="text-sm text-success-600 font-medium">Saved successfully</span>
        )}
      </div>
    </Card>
  );
}
