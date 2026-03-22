import { useState, useEffect } from 'react';
import { Save, Plus, X as XIcon, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Badge from '../../components/ui/Badge';
import InterestsCard from '../../components/profile/InterestsCard';
import GeneralInfoCard from '../../components/profile/GeneralInfoCard';
import TrainerProfessionalCard from '../../components/profile/TrainerProfessionalCard';
import OnlinePresenceCard from '../../components/profile/OnlinePresenceCard';
import LocationDeliveryCard from '../../components/profile/LocationDeliveryCard';
import ResumeUploadCard from '../../components/profile/ResumeUploadCard';
import ClientPortfolioCard from '../../components/profile/ClientPortfolioCard';
import WorkExperienceCard from '../../components/profile/WorkExperienceCard';
import TrainingAssignmentsCard from '../../components/profile/TrainingAssignmentsCard';
import type { UserRole } from '../../types';

export default function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const role = (profile?.role || 'trainer') as UserRole;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">
            {role === 'trainer' ? 'My Profile' : 'Company Profile'}
          </h1>
          <p className="text-neutral-500 mt-1">Manage your profile information.</p>
        </div>
      </div>

      <GeneralInfoCard profile={profile} refreshProfile={refreshProfile} />

      {role === 'trainer' && (
        <>
          <TrainerProfessionalCard userId={profile?.id} />
          <OnlinePresenceCard userId={profile?.id} />
          <LocationDeliveryCard userId={profile?.id} />
          <ResumeUploadCard userId={profile?.id} />
          <ClientPortfolioCard userId={profile?.id} />
          <WorkExperienceCard userId={profile?.id} />
          <TrainingAssignmentsCard userId={profile?.id} />
        </>
      )}
      {role === 'corporate' && <CorporateProfileCard userId={profile?.id} />}
      {role === 'vendor' && <VendorProfileCard userId={profile?.id} />}

      <InterestsCard userId={profile?.id} />
    </div>
  );
}

function CorporateProfileCard({ userId }: { userId?: string }) {
  const [data, setData] = useState({
    company_name: '',
    industry: '',
    company_size: '',
    website: '',
    description: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!userId) return;
    supabase.from('corporate_profiles').select('*').eq('user_id', userId).maybeSingle().then(({ data: cp }) => {
      if (cp) {
        setData({
          company_name: cp.company_name || '',
          industry: cp.industry || '',
          company_size: cp.company_size || '',
          website: cp.website || '',
          description: cp.description || '',
        });
      }
      setLoading(false);
    });
  }, [userId]);

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    await supabase.from('corporate_profiles').update(data).eq('user_id', userId);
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
      <h3 className="text-lg font-semibold text-neutral-800 mb-6">Company Details</h3>

      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Company Name"
            value={data.company_name}
            onChange={(e) => setData((p) => ({ ...p, company_name: e.target.value }))}
            placeholder="Acme Corporation"
          />
          <Input
            label="Industry"
            value={data.industry}
            onChange={(e) => setData((p) => ({ ...p, industry: e.target.value }))}
            placeholder="e.g., Technology, Finance"
          />
          <Input
            label="Company Size"
            value={data.company_size}
            onChange={(e) => setData((p) => ({ ...p, company_size: e.target.value }))}
            placeholder="e.g., 50-200 employees"
          />
          <Input
            label="Website"
            value={data.website}
            onChange={(e) => setData((p) => ({ ...p, website: e.target.value }))}
            placeholder="https://yourcompany.com"
          />
        </div>

        <Textarea
          label="Company Description"
          value={data.description}
          onChange={(e) => setData((p) => ({ ...p, description: e.target.value }))}
          placeholder="Tell trainers about your company and training needs..."
        />
      </div>

      <div className="flex items-center gap-3 mt-6">
        <Button onClick={handleSave} loading={saving} icon={<Save className="w-4 h-4" />}>
          Save Company Details
        </Button>
        {saved && <span className="text-sm text-success-600 font-medium">Saved successfully</span>}
      </div>
    </Card>
  );
}

function VendorProfileCard({ userId }: { userId?: string }) {
  const [data, setData] = useState({
    company_name: '',
    services: [] as string[],
    website: '',
    description: '',
  });
  const [newService, setNewService] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!userId) return;
    supabase.from('vendor_profiles').select('*').eq('user_id', userId).maybeSingle().then(({ data: vp }) => {
      if (vp) {
        setData({
          company_name: vp.company_name || '',
          services: vp.services || [],
          website: vp.website || '',
          description: vp.description || '',
        });
      }
      setLoading(false);
    });
  }, [userId]);

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    await supabase.from('vendor_profiles').update(data).eq('user_id', userId);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const addService = () => {
    if (newService.trim() && !data.services.includes(newService.trim())) {
      setData((prev) => ({ ...prev, services: [...prev.services, newService.trim()] }));
      setNewService('');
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
      <h3 className="text-lg font-semibold text-neutral-800 mb-6">Vendor Details</h3>

      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Company Name"
            value={data.company_name}
            onChange={(e) => setData((p) => ({ ...p, company_name: e.target.value }))}
            placeholder="Your Company Name"
          />
          <Input
            label="Website"
            value={data.website}
            onChange={(e) => setData((p) => ({ ...p, website: e.target.value }))}
            placeholder="https://yourcompany.com"
          />
        </div>

        <Textarea
          label="Company Description"
          value={data.description}
          onChange={(e) => setData((p) => ({ ...p, description: e.target.value }))}
          placeholder="Describe your products and services for the training industry..."
        />

        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-2">Services Offered</label>
          <div className="flex flex-wrap gap-2 mb-3">
            {data.services.map((item) => (
              <Badge key={item} variant="accent" size="md">
                {item}
                <button onClick={() => setData((p) => ({ ...p, services: p.services.filter((s) => s !== item) }))}>
                  <XIcon className="w-3 h-3 ml-1" />
                </button>
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={newService}
              onChange={(e) => setNewService(e.target.value)}
              placeholder="Add a service (e.g., LMS Platforms)"
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addService())}
            />
            <Button variant="outline" size="md" onClick={addService} icon={<Plus className="w-4 h-4" />}>
              Add
            </Button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 mt-6">
        <Button onClick={handleSave} loading={saving} icon={<Save className="w-4 h-4" />}>
          Save Vendor Details
        </Button>
        {saved && <span className="text-sm text-success-600 font-medium">Saved successfully</span>}
      </div>
    </Card>
  );
}
