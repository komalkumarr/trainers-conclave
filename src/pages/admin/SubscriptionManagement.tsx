import { useState, useEffect } from 'react';
import {
  Crown, CreditCard as Edit3, Loader2, Save, Search,
  ArrowLeft, ArrowRight, IndianRupee, Plus, Trash2, AlertTriangle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { logAdminAction } from '../../lib/auditLog';
import Card from '../../components/ui/Card';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import type { SubscriptionPlan, SubscriptionTier, BillingCycle } from '../../types';

interface UserSubRow {
  id: string;
  full_name: string;
  email: string;
  role: string;
  subscription_tier: SubscriptionTier;
  avatar_url: string | null;
}

const TIER_OPTIONS: { value: SubscriptionTier; label: string }[] = [
  { value: 'free', label: 'Free' },
  { value: 'premium_trainer', label: 'Premium Trainer' },
  { value: 'corporate_premium', label: 'Corporate Premium' },
  { value: 'vendor_premium', label: 'Vendor Premium' },
];

const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
  monthly: '/mo',
  half_yearly: '/6 mo',
  annual: '/yr',
};

const BILLING_CYCLE_BADGE: Record<BillingCycle, string> = {
  monthly: 'Monthly',
  half_yearly: 'Half-Yearly',
  annual: 'Annual',
};

const PAGE_SIZE = 10;

export default function SubscriptionManagement() {
  const { profile: adminProfile } = useAuth();
  const [tab, setTab] = useState<'plans' | 'users'>('plans');

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);

  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editBillingCycle, setEditBillingCycle] = useState<BillingCycle>('monthly');
  const [editMessaging, setEditMessaging] = useState(false);
  const [editAssignmentLimit, setEditAssignmentLimit] = useState('');
  const [editMarketplace, setEditMarketplace] = useState(false);
  const [editEventHosting, setEditEventHosting] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);

  const [creatingPlan, setCreatingPlan] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRoleType, setNewRoleType] = useState<'all' | 'trainer' | 'corporate' | 'vendor'>('all');
  const [newPrice, setNewPrice] = useState('');
  const [newBillingCycle, setNewBillingCycle] = useState<BillingCycle>('monthly');
  const [newAssignmentLimit, setNewAssignmentLimit] = useState('0');
  const [newMessaging, setNewMessaging] = useState(false);
  const [newMarketplace, setNewMarketplace] = useState(false);
  const [newEventHosting, setNewEventHosting] = useState(false);
  const [savingNew, setSavingNew] = useState(false);
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});

  const [deletingPlan, setDeletingPlan] = useState<SubscriptionPlan | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  const [users, setUsers] = useState<UserSubRow[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [totalUsers, setTotalUsers] = useState(0);
  const [userPage, setUserPage] = useState(0);
  const [userSearch, setUserSearch] = useState('');

  const [changingUser, setChangingUser] = useState<UserSubRow | null>(null);
  const [newTier, setNewTier] = useState<SubscriptionTier>('free');
  const [savingTier, setSavingTier] = useState(false);

  const fetchPlans = async () => {
    setLoadingPlans(true);
    const { data } = await supabase
      .from('subscription_plans')
      .select('*')
      .order('price', { ascending: true });
    setPlans((data || []) as SubscriptionPlan[]);
    setLoadingPlans(false);
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    let query = supabase
      .from('profiles')
      .select('id, full_name, email, role, subscription_tier, avatar_url', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(userPage * PAGE_SIZE, (userPage + 1) * PAGE_SIZE - 1);

    if (userSearch) {
      query = query.or(`full_name.ilike.%${userSearch}%,email.ilike.%${userSearch}%`);
    }

    const { data, count } = await query;
    setUsers((data || []) as UserSubRow[]);
    setTotalUsers(count ?? 0);
    setLoadingUsers(false);
  };

  useEffect(() => {
    if (tab === 'users') fetchUsers();
  }, [tab, userPage]);

  useEffect(() => {
    if (tab !== 'users') return;
    const timeout = setTimeout(fetchUsers, 300);
    return () => clearTimeout(timeout);
  }, [userSearch]);

  const openEditPlan = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setEditName(plan.name);
    setEditPrice(String(plan.price));
    setEditBillingCycle(plan.billing_cycle || 'monthly');
    setEditMessaging(plan.messaging_allowed);
    setEditAssignmentLimit(String(plan.assignment_limit));
    setEditMarketplace(plan.marketplace_access);
    setEditEventHosting(plan.event_hosting);
  };

  const savePlan = async () => {
    if (!editingPlan || !adminProfile) return;
    setSavingPlan(true);

    const updates = {
      name: editName,
      price: parseFloat(editPrice),
      billing_cycle: editBillingCycle,
      messaging_allowed: editMessaging,
      assignment_limit: parseInt(editAssignmentLimit),
      marketplace_access: editMarketplace,
      event_hosting: editEventHosting,
    };

    await supabase.from('subscription_plans').update(updates).eq('id', editingPlan.id);
    await logAdminAction(
      adminProfile.id,
      'plan_updated',
      'plan',
      editingPlan.id,
      { plan_name: editName, changes: updates }
    );

    setPlans((prev) =>
      prev.map((p) => p.id === editingPlan.id ? { ...p, ...updates } : p)
    );
    setSavingPlan(false);
    setEditingPlan(null);
  };

  const openCreatePlan = () => {
    setNewName('');
    setNewRoleType('all');
    setNewPrice('0');
    setNewBillingCycle('monthly');
    setNewAssignmentLimit('0');
    setNewMessaging(false);
    setNewMarketplace(false);
    setNewEventHosting(false);
    setCreateErrors({});
    setCreatingPlan(true);
  };

  const handleCreatePlan = async () => {
    if (!adminProfile) return;
    const errors: Record<string, string> = {};
    if (!newName.trim()) errors.name = 'Plan name is required';
    if (isNaN(parseFloat(newPrice)) || parseFloat(newPrice) < 0) errors.price = 'Price must be 0 or more';
    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      return;
    }

    setSavingNew(true);
    const payload = {
      name: newName.trim(),
      role_type: newRoleType,
      price: parseFloat(newPrice),
      billing_cycle: newBillingCycle,
      messaging_allowed: newMessaging,
      assignment_limit: parseInt(newAssignmentLimit) || 0,
      marketplace_access: newMarketplace,
      event_hosting: newEventHosting,
      features: {},
    };

    const { data } = await supabase.from('subscription_plans').insert(payload).select().maybeSingle();
    if (data) {
      await logAdminAction(
        adminProfile.id,
        'plan_created',
        'plan',
        data.id,
        { plan_name: newName.trim() }
      );
      setPlans((prev) => [...prev, data as SubscriptionPlan].sort((a, b) => a.price - b.price));
    }
    setSavingNew(false);
    setCreatingPlan(false);
  };

  const handleDeletePlan = async () => {
    if (!deletingPlan || !adminProfile) return;
    setDeletingLoading(true);

    await supabase.from('subscription_plans').delete().eq('id', deletingPlan.id);
    await logAdminAction(
      adminProfile.id,
      'plan_deleted',
      'plan',
      deletingPlan.id,
      { plan_name: deletingPlan.name }
    );

    setPlans((prev) => prev.filter((p) => p.id !== deletingPlan.id));
    setDeletingLoading(false);
    setDeletingPlan(null);
  };

  const handleTierChange = async () => {
    if (!changingUser || !adminProfile) return;
    setSavingTier(true);

    await supabase.from('profiles').update({ subscription_tier: newTier }).eq('id', changingUser.id);
    await logAdminAction(
      adminProfile.id,
      'subscription_change',
      'subscription',
      changingUser.id,
      { email: changingUser.email, previous_tier: changingUser.subscription_tier, new_tier: newTier }
    );

    setUsers((prev) =>
      prev.map((u) => u.id === changingUser.id ? { ...u, subscription_tier: newTier } : u)
    );
    setSavingTier(false);
    setChangingUser(null);
  };

  const totalPages = Math.ceil(totalUsers / PAGE_SIZE);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-800">Subscription Management</h1>
        <p className="text-neutral-500 mt-1">Configure plans and manage user subscriptions.</p>
      </div>

      <div className="flex gap-1.5 bg-neutral-100 p-1 rounded-xl w-fit">
        <button
          onClick={() => setTab('plans')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'plans' ? 'bg-white text-neutral-800 shadow-sm' : 'text-neutral-500 hover:text-neutral-700'
          }`}
        >
          Plan Configuration
        </button>
        <button
          onClick={() => setTab('users')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'users' ? 'bg-white text-neutral-800 shadow-sm' : 'text-neutral-500 hover:text-neutral-700'
          }`}
        >
          User Subscriptions
        </button>
      </div>

      {tab === 'plans' && (
        <>
          <div className="flex justify-end">
            <Button
              onClick={openCreatePlan}
              icon={<Plus className="w-4 h-4" />}
            >
              Create New Plan
            </Button>
          </div>

          {loadingPlans ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plans.map((plan) => (
                <Card key={plan.id} padding="lg">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
                        <Crown className="w-5 h-5 text-primary-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-neutral-800">{plan.name}</h3>
                        <p className="text-xs text-neutral-400">For: {plan.role_type}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Edit3 className="w-4 h-4" />}
                        onClick={() => openEditPlan(plan)}
                      >
                        Edit
                      </Button>
                      <button
                        onClick={() => setDeletingPlan(plan)}
                        disabled={plan.price === 0}
                        className="p-1.5 rounded-lg text-neutral-400 hover:bg-error-50 hover:text-error-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-neutral-400"
                        title={plan.price === 0 ? 'Cannot delete the Free plan' : 'Delete plan'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="text-2xl font-bold text-neutral-800">{'\u20B9'}{plan.price}</span>
                    <span className="text-sm text-neutral-500">
                      {BILLING_CYCLE_LABELS[plan.billing_cycle || 'monthly']}
                    </span>
                  </div>
                  <Badge variant="neutral" size="sm">
                    {BILLING_CYCLE_BADGE[plan.billing_cycle || 'monthly']}
                  </Badge>

                  <div className="space-y-2 text-sm mt-4">
                    <div className="flex items-center justify-between py-1.5 border-b border-neutral-100">
                      <span className="text-neutral-500">Messaging</span>
                      <Badge variant={plan.messaging_allowed ? 'success' : 'neutral'} size="sm">
                        {plan.messaging_allowed ? 'Yes' : 'No'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-neutral-100">
                      <span className="text-neutral-500">Assignment Limit</span>
                      <span className="font-medium text-neutral-700">
                        {plan.assignment_limit === -1 ? 'Unlimited' : plan.assignment_limit}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-neutral-100">
                      <span className="text-neutral-500">Marketplace</span>
                      <Badge variant={plan.marketplace_access ? 'success' : 'neutral'} size="sm">
                        {plan.marketplace_access ? 'Yes' : 'No'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-neutral-500">Event Hosting</span>
                      <Badge variant={plan.event_hosting ? 'success' : 'neutral'} size="sm">
                        {plan.event_hosting ? 'Yes' : 'No'}
                      </Badge>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'users' && (
        <>
          <Card padding="md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={userSearch}
                onChange={(e) => { setUserSearch(e.target.value); setUserPage(0); }}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </Card>

          <Card padding="none">
            {loadingUsers ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50">
                      <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">User</th>
                      <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Role</th>
                      <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Current Plan</th>
                      <th className="text-right text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {users.map((user) => (
                      <tr key={user.id} className="hover:bg-neutral-50 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <Avatar src={user.avatar_url} size="sm" />
                            <div>
                              <p className="text-sm font-medium text-neutral-800">{user.full_name}</p>
                              <p className="text-xs text-neutral-400">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="text-sm text-neutral-600 capitalize">{user.role}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge
                            variant={user.subscription_tier === 'free' ? 'neutral' : 'primary'}
                            size="sm"
                          >
                            {TIER_OPTIONS.find((t) => t.value === user.subscription_tier)?.label || user.subscription_tier}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => { setChangingUser(user); setNewTier(user.subscription_tier); }}
                            className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors"
                            title="Change plan"
                          >
                            <IndianRupee className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-neutral-200">
                <p className="text-sm text-neutral-500">
                  {userPage * PAGE_SIZE + 1}-{Math.min((userPage + 1) * PAGE_SIZE, totalUsers)} of {totalUsers}
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setUserPage((p) => Math.max(0, p - 1))} disabled={userPage === 0} icon={<ArrowLeft className="w-4 h-4" />}>
                    Prev
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setUserPage((p) => Math.min(totalPages - 1, p + 1))} disabled={userPage >= totalPages - 1} icon={<ArrowRight className="w-4 h-4" />}>
                    Next
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </>
      )}

      <Modal
        isOpen={!!editingPlan}
        onClose={() => setEditingPlan(null)}
        title="Edit Subscription Plan"
      >
        {editingPlan && (
          <div className="space-y-4">
            <Input
              label="Plan Name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
            <Input
              label="Price (INR)"
              type="number"
              value={editPrice}
              onChange={(e) => setEditPrice(e.target.value)}
            />
            <Select
              label="Billing Cycle"
              value={editBillingCycle}
              onChange={(e) => setEditBillingCycle(e.target.value as BillingCycle)}
            >
              <option value="monthly">Monthly</option>
              <option value="half_yearly">Half-Yearly</option>
              <option value="annual">Annual</option>
            </Select>
            <Input
              label="Assignment Limit (-1 for unlimited)"
              type="number"
              value={editAssignmentLimit}
              onChange={(e) => setEditAssignmentLimit(e.target.value)}
            />
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editMessaging}
                  onChange={(e) => setEditMessaging(e.target.checked)}
                  className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-neutral-700">Messaging Allowed</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editMarketplace}
                  onChange={(e) => setEditMarketplace(e.target.checked)}
                  className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-neutral-700">Marketplace Access</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editEventHosting}
                  onChange={(e) => setEditEventHosting(e.target.checked)}
                  className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-neutral-700">Event Hosting</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setEditingPlan(null)}>Cancel</Button>
              <Button onClick={savePlan} loading={savingPlan} icon={<Save className="w-4 h-4" />}>
                Save Changes
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={creatingPlan}
        onClose={() => setCreatingPlan(false)}
        title="Create Subscription Plan"
      >
        <div className="space-y-4">
          <Input
            label="Plan Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            error={createErrors.name}
          />
          <Select
            label="Role Type"
            value={newRoleType}
            onChange={(e) => setNewRoleType(e.target.value as typeof newRoleType)}
          >
            <option value="all">All</option>
            <option value="trainer">Trainer</option>
            <option value="corporate">Corporate</option>
            <option value="vendor">Vendor</option>
          </Select>
          <Input
            label="Price (INR)"
            type="number"
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            error={createErrors.price}
          />
          <Select
            label="Billing Cycle"
            value={newBillingCycle}
            onChange={(e) => setNewBillingCycle(e.target.value as BillingCycle)}
          >
            <option value="monthly">Monthly</option>
            <option value="half_yearly">Half-Yearly</option>
            <option value="annual">Annual</option>
          </Select>
          <Input
            label="Assignment Limit (-1 for unlimited)"
            type="number"
            value={newAssignmentLimit}
            onChange={(e) => setNewAssignmentLimit(e.target.value)}
          />
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={newMessaging}
                onChange={(e) => setNewMessaging(e.target.checked)}
                className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-neutral-700">Messaging Allowed</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={newMarketplace}
                onChange={(e) => setNewMarketplace(e.target.checked)}
                className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-neutral-700">Marketplace Access</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={newEventHosting}
                onChange={(e) => setNewEventHosting(e.target.checked)}
                className="w-4 h-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-neutral-700">Event Hosting</span>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setCreatingPlan(false)}>Cancel</Button>
            <Button onClick={handleCreatePlan} loading={savingNew} icon={<Plus className="w-4 h-4" />}>
              Create Plan
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!deletingPlan}
        onClose={() => setDeletingPlan(null)}
        title="Delete Subscription Plan"
        size="sm"
      >
        {deletingPlan && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-error-50">
              <AlertTriangle className="w-5 h-5 text-error-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-error-800">
                  Are you sure you want to delete "{deletingPlan.name}"?
                </p>
                <p className="text-xs text-error-600 mt-1">
                  This action cannot be undone. Users on this plan will need to be reassigned.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setDeletingPlan(null)}>Cancel</Button>
              <Button
                onClick={handleDeletePlan}
                loading={deletingLoading}
                icon={<Trash2 className="w-4 h-4" />}
                className="bg-error-600 hover:bg-error-700 text-white"
              >
                Delete Plan
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={!!changingUser}
        onClose={() => setChangingUser(null)}
        title="Change User Subscription"
        size="sm"
      >
        {changingUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-neutral-50">
              <Avatar src={changingUser.avatar_url} size="sm" />
              <div>
                <p className="text-sm font-medium text-neutral-800">{changingUser.full_name}</p>
                <p className="text-xs text-neutral-400">{changingUser.email}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Subscription Plan</label>
              <select
                value={newTier}
                onChange={(e) => setNewTier(e.target.value as SubscriptionTier)}
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
              >
                {TIER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setChangingUser(null)}>Cancel</Button>
              <Button onClick={handleTierChange} loading={savingTier} disabled={newTier === changingUser.subscription_tier}>
                Update Plan
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
