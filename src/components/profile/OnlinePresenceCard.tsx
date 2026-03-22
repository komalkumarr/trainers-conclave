import { useState, useEffect } from 'react';
import { Save, Globe, Linkedin, Twitter, Youtube, Instagram, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';

interface OnlinePresenceCardProps {
  userId?: string;
}

export default function OnlinePresenceCard({ userId }: OnlinePresenceCardProps) {
  const [data, setData] = useState({
    personal_website: '',
    linkedin_url: '',
    twitter_url: '',
    youtube_url: '',
    instagram_url: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!userId) return;
    supabase
      .from('trainer_profiles')
      .select('personal_website, linkedin_url, twitter_url, youtube_url, instagram_url')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data: tp }) => {
        if (tp) {
          setData({
            personal_website: tp.personal_website || '',
            linkedin_url: tp.linkedin_url || '',
            twitter_url: tp.twitter_url || '',
            youtube_url: tp.youtube_url || '',
            instagram_url: tp.instagram_url || '',
          });
        }
        setLoading(false);
      });
  }, [userId]);

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    await supabase.from('trainer_profiles').update(data).eq('user_id', userId);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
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
      <h3 className="text-lg font-semibold text-neutral-800 mb-6">Online Presence</h3>

      <div className="space-y-4">
        <Input
          label="Personal Website"
          value={data.personal_website}
          onChange={(e) => setData((p) => ({ ...p, personal_website: e.target.value }))}
          placeholder="https://yourwebsite.com"
          icon={<Globe className="w-4 h-4" />}
        />
        <Input
          label="LinkedIn"
          value={data.linkedin_url}
          onChange={(e) => setData((p) => ({ ...p, linkedin_url: e.target.value }))}
          placeholder="https://linkedin.com/in/yourprofile"
          icon={<Linkedin className="w-4 h-4" />}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Twitter / X"
            value={data.twitter_url}
            onChange={(e) => setData((p) => ({ ...p, twitter_url: e.target.value }))}
            placeholder="https://x.com/yourhandle"
            icon={<Twitter className="w-4 h-4" />}
          />
          <Input
            label="YouTube"
            value={data.youtube_url}
            onChange={(e) => setData((p) => ({ ...p, youtube_url: e.target.value }))}
            placeholder="https://youtube.com/@yourchannel"
            icon={<Youtube className="w-4 h-4" />}
          />
        </div>
        <Input
          label="Instagram"
          value={data.instagram_url}
          onChange={(e) => setData((p) => ({ ...p, instagram_url: e.target.value }))}
          placeholder="https://instagram.com/yourhandle"
          icon={<Instagram className="w-4 h-4" />}
        />
      </div>

      <div className="flex items-center gap-3 mt-6">
        <Button
          onClick={handleSave}
          loading={saving}
          icon={<Save className="w-4 h-4" />}
        >
          Save Online Presence
        </Button>
        {saved && (
          <span className="text-sm text-success-600 font-medium">Saved successfully</span>
        )}
      </div>
    </Card>
  );
}
