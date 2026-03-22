import { useState, useEffect } from 'react';
import { Save, MapPin, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';

interface LocationDeliveryCardProps {
  userId?: string;
}

const DELIVERY_OPTIONS = [
  { value: 'anywhere', label: 'Anywhere' },
  { value: 'within_city', label: 'Within City' },
  { value: 'within_state', label: 'Within State' },
  { value: 'within_country', label: 'Within Country' },
  { value: 'international', label: 'International' },
];

export default function LocationDeliveryCard({ userId }: LocationDeliveryCardProps) {
  const [data, setData] = useState({
    location: '',
    residing_city: '',
    residing_state: '',
    residing_country: '',
    delivery_preferences: [] as string[],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!userId) return;
    supabase
      .from('trainer_profiles')
      .select('location, residing_city, residing_state, residing_country, delivery_preferences')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data: tp }) => {
        if (tp) {
          setData({
            location: tp.location || '',
            residing_city: tp.residing_city || '',
            residing_state: tp.residing_state || '',
            residing_country: tp.residing_country || '',
            delivery_preferences: tp.delivery_preferences || [],
          });
        }
        setLoading(false);
      });
  }, [userId]);

  const togglePreference = (value: string) => {
    setData((prev) => ({
      ...prev,
      delivery_preferences: prev.delivery_preferences.includes(value)
        ? prev.delivery_preferences.filter((p) => p !== value)
        : [...prev.delivery_preferences, value],
    }));
  };

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    await supabase
      .from('trainer_profiles')
      .update({
        location: data.location,
        residing_city: data.residing_city,
        residing_state: data.residing_state,
        residing_country: data.residing_country,
        delivery_preferences: data.delivery_preferences,
      })
      .eq('user_id', userId);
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
      <div className="flex items-center gap-2 mb-6">
        <MapPin className="w-5 h-5 text-primary-600" />
        <h3 className="text-lg font-semibold text-neutral-800">Location & Delivery Preferences</h3>
      </div>

      <div className="space-y-5">
        <Input
          label="Display Location"
          value={data.location}
          onChange={(e) => setData((p) => ({ ...p, location: e.target.value }))}
          placeholder="e.g., Mumbai, India"
          helperText="Shown on your public profile"
        />

        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-3">Residing Location</label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="City"
              value={data.residing_city}
              onChange={(e) => setData((p) => ({ ...p, residing_city: e.target.value }))}
              placeholder="City"
            />
            <Input
              label="State"
              value={data.residing_state}
              onChange={(e) => setData((p) => ({ ...p, residing_state: e.target.value }))}
              placeholder="State"
            />
            <Input
              label="Country"
              value={data.residing_country}
              onChange={(e) => setData((p) => ({ ...p, residing_country: e.target.value }))}
              placeholder="Country"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-3">
            Preferred Delivery Locations
          </label>
          <div className="flex flex-wrap gap-3">
            {DELIVERY_OPTIONS.map((option) => {
              const isSelected = data.delivery_preferences.includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => togglePreference(option.value)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all ${
                    isSelected
                      ? 'bg-primary-50 border-primary-300 text-primary-700'
                      : 'bg-white border-neutral-300 text-neutral-600 hover:border-neutral-400'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                        isSelected
                          ? 'bg-primary-600 border-primary-600'
                          : 'border-neutral-300'
                      }`}
                    >
                      {isSelected && (
                        <svg
                          className="w-2.5 h-2.5 text-white"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={3}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </span>
                    {option.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 mt-6">
        <Button
          onClick={handleSave}
          loading={saving}
          icon={<Save className="w-4 h-4" />}
        >
          Save Location
        </Button>
        {saved && (
          <span className="text-sm text-success-600 font-medium">Saved successfully</span>
        )}
      </div>
    </Card>
  );
}
