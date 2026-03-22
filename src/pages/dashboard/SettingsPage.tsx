import { useState, useEffect } from 'react';
import { Lock, Bell, Eye, AlertTriangle, Save, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useUserPreferences } from '../../hooks/useUserPreferences';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium text-neutral-800">{label}</p>
        <p className="text-xs text-neutral-500 mt-0.5">{description}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${checked ? 'bg-primary-500' : 'bg-neutral-300'}`}
      >
        <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-4' : ''}`} />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const { profile, signOut } = useAuth();
  const { preferences, savePreferences } = useUserPreferences(profile);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);

  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const [localPrefs, setLocalPrefs] = useState({
    email_notifications: true,
    connection_notifications: true,
    message_notifications: true,
    assignment_notifications: true,
    event_notifications: true,
  });

  useEffect(() => {
    if (preferences) {
      setLocalPrefs({
        email_notifications: preferences.email_notifications,
        connection_notifications: preferences.connection_notifications,
        message_notifications: preferences.message_notifications,
        assignment_notifications: preferences.assignment_notifications,
        event_notifications: preferences.event_notifications,
      });
    }
  }, [preferences]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters.');
      return;
    }
    setPasswordSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setPasswordError(error.message);
    } else {
      setPasswordSuccess(true);
      setNewPassword('');
      setConfirmPassword('');
    }
    setPasswordSaving(false);
  };

  const handleSavePrefs = async () => {
    setPrefsSaving(true);
    await savePreferences(localPrefs);
    setPrefsSaving(false);
    setPrefsSaved(true);
    setTimeout(() => setPrefsSaved(false), 2000);
  };

  const handleDeactivate = async () => {
    if (!profile) return;
    setDeactivating(true);
    await supabase.from('profiles').update({ is_active: false }).eq('id', profile.id);
    setDeactivating(false);
    setShowDeactivateModal(false);
    await signOut();
  };

  return (
    <div className="max-w-2xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-800">Account Settings</h1>
        <p className="text-neutral-500 mt-1">Manage your password, notifications, and account preferences.</p>
      </div>

      <Card padding="lg">
        <h2 className="text-base font-semibold text-neutral-800 mb-4 flex items-center gap-2">
          <Lock className="w-4 h-4 text-primary-600" /> Change Password
        </h2>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <Input
            label="New Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 characters"
          />
          <Input
            label="Confirm New Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat new password"
          />
          {passwordError && (
            <p className="text-sm text-error-600 bg-error-50 px-3 py-2 rounded-lg">{passwordError}</p>
          )}
          {passwordSuccess && (
            <div className="flex items-center gap-2 text-sm text-success-700 bg-success-50 px-3 py-2 rounded-lg">
              <CheckCircle className="w-4 h-4" /> Password updated successfully.
            </div>
          )}
          <Button type="submit" variant="primary" size="sm" loading={passwordSaving} icon={<Save className="w-4 h-4" />}>
            Update Password
          </Button>
        </form>
      </Card>

      <Card padding="lg">
        <h2 className="text-base font-semibold text-neutral-800 mb-1 flex items-center gap-2">
          <Bell className="w-4 h-4 text-primary-600" /> Notification Preferences
        </h2>
        <p className="text-xs text-neutral-500 mb-3">Control which in-platform notifications you receive.</p>
        <div className="divide-y divide-neutral-100">
          <ToggleRow
            label="Email Notifications"
            description="Receive email updates for important activity."
            checked={localPrefs.email_notifications}
            onChange={(v) => setLocalPrefs((p) => ({ ...p, email_notifications: v }))}
          />
          <ToggleRow
            label="Connection Requests"
            description="Get notified when someone sends you a connection request."
            checked={localPrefs.connection_notifications}
            onChange={(v) => setLocalPrefs((p) => ({ ...p, connection_notifications: v }))}
          />
          <ToggleRow
            label="Messages"
            description="Get notified when you receive a new message."
            checked={localPrefs.message_notifications}
            onChange={(v) => setLocalPrefs((p) => ({ ...p, message_notifications: v }))}
          />
          <ToggleRow
            label="Assignment Updates"
            description="Get notified about applications and assignment status changes."
            checked={localPrefs.assignment_notifications}
            onChange={(v) => setLocalPrefs((p) => ({ ...p, assignment_notifications: v }))}
          />
          <ToggleRow
            label="Event Reminders"
            description="Get reminded about upcoming events you've registered for."
            checked={localPrefs.event_notifications}
            onChange={(v) => setLocalPrefs((p) => ({ ...p, event_notifications: v }))}
          />
        </div>
        <div className="mt-4">
          <Button
            variant="primary"
            size="sm"
            icon={prefsSaved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            loading={prefsSaving}
            onClick={handleSavePrefs}
          >
            {prefsSaved ? 'Saved!' : 'Save Preferences'}
          </Button>
        </div>
      </Card>

      {profile?.role === 'trainer' && (
        <Card padding="lg">
          <h2 className="text-base font-semibold text-neutral-800 mb-1 flex items-center gap-2">
            <Eye className="w-4 h-4 text-primary-600" /> Profile Visibility
          </h2>
          <p className="text-sm text-neutral-500">
            You can manage your profile visibility from your{' '}
            <a href="/dashboard/profile" className="text-primary-600 hover:underline">Profile page</a>{' '}
            under the Professional Settings section.
          </p>
        </Card>
      )}

      <Card padding="lg" className="border-error-200 bg-error-50/30">
        <h2 className="text-base font-semibold text-neutral-800 mb-1 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-error-500" /> Danger Zone
        </h2>
        <p className="text-sm text-neutral-600 mb-4">
          Deactivating your account will immediately sign you out and hide your profile from the platform. Contact support to reactivate.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowDeactivateModal(true)}
          className="border-error-300 text-error-600 hover:bg-error-50"
        >
          Deactivate Account
        </Button>
      </Card>

      <Modal
        isOpen={showDeactivateModal}
        onClose={() => setShowDeactivateModal(false)}
        title="Deactivate Account"
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 bg-error-50 border border-error-200 rounded-xl p-4">
            <AlertTriangle className="w-5 h-5 text-error-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-error-800">This action will deactivate your account.</p>
              <p className="text-sm text-error-700 mt-1">
                You will be immediately signed out. Your data will be preserved but your profile will be hidden. Contact support to reactivate.
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button
              variant="primary"
              onClick={handleDeactivate}
              loading={deactivating}
              className="flex-1 bg-error-600 hover:bg-error-700"
            >
              Yes, Deactivate
            </Button>
            <Button variant="outline" onClick={() => setShowDeactivateModal(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
