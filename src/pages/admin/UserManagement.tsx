import { useState, useEffect } from 'react';
import {
  Search, Filter, Loader2, UserCheck, UserX, Shield,
  ArrowLeft, ArrowRight
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { logAdminAction } from '../../lib/auditLog';
import Card from '../../components/ui/Card';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Select from '../../components/ui/Select';
import type { UserRole, SubscriptionTier } from '../../types';

interface UserRow {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  subscription_tier: SubscriptionTier;
  created_at: string;
  avatar_url: string | null;
}

const ROLES: UserRole[] = ['trainer', 'corporate', 'vendor', 'admin'];
const PAGE_SIZE = 15;

const roleBadgeVariants: Record<UserRole, 'primary' | 'secondary' | 'accent' | 'error'> = {
  trainer: 'primary',
  corporate: 'secondary',
  vendor: 'accent',
  admin: 'error',
};

const tierLabels: Record<SubscriptionTier, string> = {
  free: 'Free',
  premium_trainer: 'Premium Trainer',
  corporate_premium: 'Corporate Premium',
  vendor_premium: 'Vendor Premium',
};

export default function UserManagement() {
  const { profile: adminProfile } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [filterActive, setFilterActive] = useState('');

  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [newRole, setNewRole] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    let query = supabase
      .from('profiles')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

    if (searchQuery) {
      query = query.or(`full_name.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%`);
    }
    if (filterRole) {
      query = query.eq('role', filterRole);
    }
    if (filterActive === 'active') {
      query = query.eq('is_active', true);
    } else if (filterActive === 'inactive') {
      query = query.eq('is_active', false);
    }

    const { data, count } = await query;
    setUsers((data || []) as UserRow[]);
    setTotalCount(count ?? 0);
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, [page, filterRole, filterActive]);

  useEffect(() => {
    const timeout = setTimeout(fetchUsers, 300);
    return () => clearTimeout(timeout);
  }, [searchQuery]);

  const toggleActive = async (user: UserRow) => {
    if (!adminProfile) return;
    const newActive = !user.is_active;
    await supabase.from('profiles').update({ is_active: newActive }).eq('id', user.id);
    await logAdminAction(
      adminProfile.id,
      newActive ? 'user_activated' : 'user_deactivated',
      'user',
      user.id,
      { email: user.email, previous_state: user.is_active }
    );
    setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, is_active: newActive } : u));
  };

  const handleRoleChange = async () => {
    if (!editingUser || !newRole || !adminProfile) return;
    setSaving(true);
    await supabase.from('profiles').update({ role: newRole }).eq('id', editingUser.id);
    await logAdminAction(
      adminProfile.id,
      'role_change',
      'user',
      editingUser.id,
      { email: editingUser.email, previous_role: editingUser.role, new_role: newRole }
    );
    setUsers((prev) =>
      prev.map((u) => u.id === editingUser.id ? { ...u, role: newRole as UserRole } : u)
    );
    setSaving(false);
    setEditingUser(null);
    setNewRole('');
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-neutral-800">User Management</h1>
        <p className="text-neutral-500 mt-1">View, search, and manage all platform users.</p>
      </div>

      <Card padding="md">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={filterRole}
              onChange={(e) => { setFilterRole(e.target.value); setPage(0); }}
              className="px-3 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
            >
              <option value="">All Roles</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
              ))}
            </select>
            <select
              value={filterActive}
              onChange={(e) => { setFilterActive(e.target.value); setPage(0); }}
              className="px-3 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </Card>

      <Card padding="none">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-16">
            <Filter className="w-8 h-8 text-neutral-300 mx-auto mb-3" />
            <p className="text-sm text-neutral-500">No users match your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50">
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">User</th>
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Role</th>
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Plan</th>
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Status</th>
                  <th className="text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider px-5 py-3">Joined</th>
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
                      <Badge variant={roleBadgeVariants[user.role]} size="sm">
                        {user.role}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-sm text-neutral-600">{tierLabels[user.subscription_tier]}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={user.is_active ? 'success' : 'error'} size="sm">
                        {user.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-sm text-neutral-500">
                        {new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => toggleActive(user)}
                          title={user.is_active ? 'Deactivate' : 'Activate'}
                          className={`p-1.5 rounded-lg transition-colors ${
                            user.is_active
                              ? 'text-error-500 hover:bg-error-50'
                              : 'text-success-500 hover:bg-success-50'
                          }`}
                        >
                          {user.is_active ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => { setEditingUser(user); setNewRole(user.role); }}
                          title="Change role"
                          className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors"
                        >
                          <Shield className="w-4 h-4" />
                        </button>
                      </div>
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
              Showing {page * PAGE_SIZE + 1}-{Math.min((page + 1) * PAGE_SIZE, totalCount)} of {totalCount}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                icon={<ArrowLeft className="w-4 h-4" />}
              >
                Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Modal
        isOpen={!!editingUser}
        onClose={() => { setEditingUser(null); setNewRole(''); }}
        title="Change User Role"
        size="sm"
      >
        {editingUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-neutral-50">
              <Avatar src={editingUser.avatar_url} size="sm" />
              <div>
                <p className="text-sm font-medium text-neutral-800">{editingUser.full_name}</p>
                <p className="text-xs text-neutral-400">{editingUser.email}</p>
              </div>
            </div>

            <Select
              label="New Role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
              ))}
            </Select>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => { setEditingUser(null); setNewRole(''); }}>
                Cancel
              </Button>
              <Button onClick={handleRoleChange} loading={saving} disabled={newRole === editingUser.role}>
                Save Role
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
