import { useState, useEffect } from 'react';
import { Settings, Save, Loader2, Percent, Mail, Globe, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePlatformSettings } from '../../hooks/usePlatformSettings';
import { logAdminAction } from '../../lib/auditLog';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

export default function PlatformSettingsPage() {
  const { profile } = useAuth();
  const { settings, loading, updateSetting } = usePlatformSettings(profile);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const [commissionRate, setCommissionRate] = useState('');
  const [platformName, setPlatformName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  useEffect(() => {
    if (Object.keys(settings).length > 0) {
      setCommissionRate(settings.marketplace_commission_rate || '10');
      setPlatformName(settings.platform_name || '');
      setContactEmail(settings.contact_email || '');
      setMaintenanceMode(settings.maintenance_mode === 'true');
    }
  }, [settings]);

  const saveSetting = async (key: string, value: string, label: string) => {
    if (!profile) return;
    setSaving(key);
    const { error } = await updateSetting(key, value);
    if (!error) {
      await logAdminAction(profile.id, 'platform_setting_updated', 'plan', null, { key, value, label });
      setSaved(key);
      setTimeout(() => setSaved(null), 2000);
    }
    setSaving(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-800">Platform Settings</h1>
        <p className="text-neutral-500 mt-1">Configure global platform parameters. Changes take effect immediately.</p>
      </div>

      <Card padding="lg">
        <h2 className="text-base font-semibold text-neutral-800 mb-4 flex items-center gap-2">
          <Percent className="w-4 h-4 text-primary-600" /> Marketplace Commission
        </h2>
        <p className="text-sm text-neutral-500 mb-4">
          The percentage deducted from each marketplace sale as a platform fee. Seller receives the remainder.
        </p>
        <div className="flex gap-3 items-end">
          <div className="flex-1">
            <Input
              label="Commission Rate (%)"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={commissionRate}
              onChange={(e) => setCommissionRate(e.target.value)}
              placeholder="10"
            />
          </div>
          <Button
            variant="primary"
            size="sm"
            icon={saved === 'marketplace_commission_rate' ? undefined : <Save className="w-4 h-4" />}
            loading={saving === 'marketplace_commission_rate'}
            onClick={() => saveSetting('marketplace_commission_rate', commissionRate, 'Marketplace Commission Rate')}
          >
            {saved === 'marketplace_commission_rate' ? 'Saved!' : 'Save'}
          </Button>
        </div>
      </Card>

      <Card padding="lg">
        <h2 className="text-base font-semibold text-neutral-800 mb-4 flex items-center gap-2">
          <Globe className="w-4 h-4 text-primary-600" /> General Settings
        </h2>
        <div className="space-y-4">
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <Input
                label="Platform Name"
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                placeholder="Trainers Conclave"
              />
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={saved === 'platform_name' ? undefined : <Save className="w-4 h-4" />}
              loading={saving === 'platform_name'}
              onClick={() => saveSetting('platform_name', platformName, 'Platform Name')}
            >
              {saved === 'platform_name' ? 'Saved!' : 'Save'}
            </Button>
          </div>

          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <Input
                label="Contact Email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="admin@trainersconclave.com"
                icon={<Mail className="w-4 h-4" />}
              />
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={saved === 'contact_email' ? undefined : <Save className="w-4 h-4" />}
              loading={saving === 'contact_email'}
              onClick={() => saveSetting('contact_email', contactEmail, 'Contact Email')}
            >
              {saved === 'contact_email' ? 'Saved!' : 'Save'}
            </Button>
          </div>
        </div>
      </Card>

      <Card padding="lg">
        <div className="flex items-start gap-4">
          <div className="flex-1">
            <h2 className="text-base font-semibold text-neutral-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Maintenance Mode
            </h2>
            <p className="text-sm text-neutral-500 mt-1">
              When enabled, new sessions will see a maintenance message. Existing admin sessions remain active.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => {
                const newVal = !maintenanceMode;
                setMaintenanceMode(newVal);
                saveSetting('maintenance_mode', String(newVal), 'Maintenance Mode');
              }}
              className={`relative w-12 h-6 rounded-full transition-colors ${maintenanceMode ? 'bg-amber-500' : 'bg-neutral-300'}`}
            >
              <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${maintenanceMode ? 'translate-x-6' : ''}`} />
            </button>
            <span className={`text-sm font-medium ${maintenanceMode ? 'text-amber-600' : 'text-neutral-500'}`}>
              {maintenanceMode ? 'Enabled' : 'Disabled'}
            </span>
          </div>
        </div>
      </Card>

      <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-neutral-700 mb-2 flex items-center gap-2">
          <Settings className="w-4 h-4" /> Current Configuration
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(settings).map(([key, value]) => (
            <div key={key} className="flex items-center gap-2 text-xs">
              <span className="text-neutral-400 font-mono">{key}:</span>
              <span className="text-neutral-700 font-medium">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
