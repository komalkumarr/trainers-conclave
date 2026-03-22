import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Badge from '../ui/Badge';
import ImageUpload from '../ui/ImageUpload';

interface GeneralInfoCardProps {
  profile: {
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
    avatar_url: string | null;
    role: string;
    subscription_tier: string;
  } | null;
  refreshProfile: () => Promise<void>;
}

export default function GeneralInfoCard({ profile, refreshProfile }: GeneralInfoCardProps) {
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setPhone(profile?.phone || '');
    setAvatarUrl(profile?.avatar_url || null);
  }, [profile]);

  const handleAvatarUpload = async (url: string) => {
    if (!profile?.id) return;
    setAvatarUrl(url);
    await supabase.from('profiles').update({ avatar_url: url }).eq('id', profile.id);
    await refreshProfile();
  };

  const handleSave = async () => {
    if (!profile?.id) return;
    setSaving(true);
    await supabase.from('profiles').update({ full_name: fullName, phone }).eq('id', profile.id);
    await refreshProfile();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <Card padding="lg">
      <div className="flex flex-col sm:flex-row items-start gap-6 mb-6">
        <ImageUpload
          currentUrl={avatarUrl}
          userId={profile?.id || ''}
          onUpload={handleAvatarUpload}
          size="xl"
        />
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-neutral-800">
            {profile?.full_name || 'Your Name'}
          </h3>
          <p className="text-sm text-neutral-500">{profile?.email}</p>
          <div className="flex items-center gap-2 mt-2">
            <Badge
              variant={
                profile?.role === 'trainer'
                  ? 'primary'
                  : profile?.role === 'corporate'
                  ? 'secondary'
                  : 'accent'
              }
            >
              {profile?.role?.charAt(0).toUpperCase() + (profile?.role?.slice(1) || '')}
            </Badge>
            <Badge variant="neutral">
              {profile?.subscription_tier === 'free' ? 'Free Plan' : 'Premium'}
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Full Name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
        <Input label="Email" value={profile?.email || ''} disabled />
        <Input
          label="Phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+91 98765 43210"
        />
      </div>

      <div className="flex items-center gap-3 mt-6">
        <Button
          onClick={handleSave}
          loading={saving}
          icon={<Save className="w-4 h-4" />}
        >
          Save Changes
        </Button>
        {saved && (
          <span className="text-sm text-success-600 font-medium">Saved successfully</span>
        )}
      </div>
    </Card>
  );
}
