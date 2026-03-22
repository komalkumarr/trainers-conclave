import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, UserPlus, UserCheck, UserX, Clock, Search,
  Loader2, ArrowUpRight, X
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useConnections } from '../../hooks/useConnections';
import { useToast } from '../../components/ui/Toast';
import { supabase } from '../../lib/supabase';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import type { Profile } from '../../types';

type Tab = 'connections' | 'pending' | 'discover';

export default function NetworkPage() {
  const { profile } = useAuth();
  const {
    connections, pendingReceived, pendingSent, loading,
    sendRequest, acceptRequest, declineRequest, removeConnection, cancelRequest,
  } = useConnections(profile);

  const [activeTab, setActiveTab] = useState<Tab>('connections');
  const [discoverProfiles, setDiscoverProfiles] = useState<Profile[]>([]);
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { showToast } = useToast();

  const pendingTotal = pendingReceived.length + pendingSent.length;

  useEffect(() => {
    if (activeTab === 'discover') {
      fetchDiscoverProfiles();
    }
  }, [activeTab, profile?.id]);

  const fetchDiscoverProfiles = async () => {
    if (!profile) return;
    setDiscoverLoading(true);

    const { data } = await supabase
      .from('profiles')
      .select('*')
      .neq('id', profile.id)
      .neq('role', 'admin')
      .eq('is_active', true)
      .limit(50);

    if (data) {
      const allConns = [...connections, ...pendingReceived, ...pendingSent];
      const connectedIds = new Set(allConns.map((c) => c.profile.id));
      setDiscoverProfiles(
        (data as Profile[]).filter((p) => !connectedIds.has(p.id))
      );
    }
    setDiscoverLoading(false);
  };

  const handleAction = async (action: () => Promise<{ error: string | null }>, id: string) => {
    setActionLoading(id);
    const result = await action();
    if (result?.error) showToast(result.error, 'error');
    setActionLoading(null);
  };

  const filteredConnections = connections.filter((c) =>
    c.profile.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDiscover = discoverProfiles.filter((p) =>
    p.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const tabs = [
    { key: 'connections' as Tab, label: 'Connections', count: connections.length, icon: UserCheck },
    { key: 'pending' as Tab, label: 'Pending', count: pendingTotal, icon: Clock },
    { key: 'discover' as Tab, label: 'Discover', count: null, icon: UserPlus },
  ];

  const roleColors: Record<string, string> = {
    trainer: 'bg-primary-100 text-primary-700',
    corporate: 'bg-secondary-100 text-secondary-700',
    vendor: 'bg-accent-100 text-accent-700',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">My Network</h1>
          <p className="text-neutral-500 mt-1">Manage your professional connections.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search people..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 w-64 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
            />
          </div>
        </div>
      </div>

      <div className="flex gap-1 bg-neutral-100 p-1 rounded-xl w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === tab.key
                ? 'bg-white text-neutral-800 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-700'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
            {tab.count !== null && tab.count > 0 && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                activeTab === tab.key ? 'bg-primary-100 text-primary-700' : 'bg-neutral-200 text-neutral-600'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
        </div>
      ) : (
        <>
          {activeTab === 'connections' && (
            <div>
              {filteredConnections.length === 0 ? (
                <Card padding="lg">
                  <div className="text-center py-8">
                    <div className="w-14 h-14 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto mb-4">
                      <Users className="w-7 h-7 text-neutral-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-neutral-800 mb-1">No connections yet</h3>
                    <p className="text-sm text-neutral-500 mb-4">
                      Start building your professional network by discovering people.
                    </p>
                    <Button size="sm" onClick={() => setActiveTab('discover')}>
                      Discover People
                    </Button>
                  </div>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredConnections.map((conn) => (
                    <ConnectionCard
                      key={conn.id}
                      profile={conn.profile}
                      roleColors={roleColors}
                      actions={
                        <div className="flex gap-2">
                          <Link to={`/dashboard/profile/${conn.profile.id}`}>
                            <Button variant="ghost" size="sm" icon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                              View
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={actionLoading === conn.id}
                            onClick={() => handleAction(() => removeConnection(conn.id), conn.id)}
                            icon={<X className="w-3.5 h-3.5" />}
                          >
                            Remove
                          </Button>
                        </div>
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'pending' && (
            <div className="space-y-6">
              {pendingReceived.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider mb-3">
                    Received ({pendingReceived.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {pendingReceived.map((conn) => (
                      <ConnectionCard
                        key={conn.id}
                        profile={conn.profile}
                        roleColors={roleColors}
                        actions={
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              loading={actionLoading === `accept-${conn.id}`}
                              onClick={() => handleAction(() => acceptRequest(conn.id), `accept-${conn.id}`)}
                              icon={<UserCheck className="w-3.5 h-3.5" />}
                            >
                              Accept
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              loading={actionLoading === `decline-${conn.id}`}
                              onClick={() => handleAction(() => declineRequest(conn.id), `decline-${conn.id}`)}
                              icon={<UserX className="w-3.5 h-3.5" />}
                            >
                              Decline
                            </Button>
                          </div>
                        }
                      />
                    ))}
                  </div>
                </div>
              )}

              {pendingSent.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider mb-3">
                    Sent ({pendingSent.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {pendingSent.map((conn) => (
                      <ConnectionCard
                        key={conn.id}
                        profile={conn.profile}
                        roleColors={roleColors}
                        actions={
                          <Button
                            variant="outline"
                            size="sm"
                            loading={actionLoading === `cancel-${conn.id}`}
                            onClick={() => handleAction(() => cancelRequest(conn.id), `cancel-${conn.id}`)}
                            icon={<X className="w-3.5 h-3.5" />}
                          >
                            Cancel
                          </Button>
                        }
                      />
                    ))}
                  </div>
                </div>
              )}

              {pendingReceived.length === 0 && pendingSent.length === 0 && (
                <Card padding="lg">
                  <div className="text-center py-8">
                    <div className="w-14 h-14 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto mb-4">
                      <Clock className="w-7 h-7 text-neutral-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-neutral-800 mb-1">No pending requests</h3>
                    <p className="text-sm text-neutral-500">All caught up! Discover new people to connect with.</p>
                  </div>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'discover' && (
            <div>
              {discoverLoading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
                </div>
              ) : filteredDiscover.length === 0 ? (
                <Card padding="lg">
                  <div className="text-center py-8">
                    <div className="w-14 h-14 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto mb-4">
                      <Search className="w-7 h-7 text-neutral-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-neutral-800 mb-1">No one to discover</h3>
                    <p className="text-sm text-neutral-500">You're connected with everyone! Check back later.</p>
                  </div>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredDiscover.map((p) => (
                    <ConnectionCard
                      key={p.id}
                      profile={p}
                      roleColors={roleColors}
                      actions={
                        <Button
                          size="sm"
                          loading={actionLoading === `send-${p.id}`}
                          onClick={() => handleAction(() => sendRequest(p.id), `send-${p.id}`)}
                          icon={<UserPlus className="w-3.5 h-3.5" />}
                        >
                          Connect
                        </Button>
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ConnectionCard({
  profile: p,
  roleColors,
  actions,
}: {
  profile: Profile;
  roleColors: Record<string, string>;
  actions: React.ReactNode;
}) {
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="h-16 bg-gradient-to-r from-primary-500 to-primary-600 relative">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djZoNnYtNmgtNnptMC0xMHY2aDZ2LTZoLTZ6bTEwIDB2Nmg2di02aC02em0tMjAgMHY2aDZ2LTZoLTZ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
      </div>
      <div className="px-5 pb-5 -mt-6 relative">
        <Avatar src={p.avatar_url} size="lg" className="ring-4 ring-white" />
        <div className="mt-2">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-neutral-800 text-sm">{p.full_name}</h3>
            <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${roleColors[p.role] || 'bg-neutral-100 text-neutral-600'}`}>
              {p.role}
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-0.5">{p.email}</p>
        </div>
        <div className="mt-3 flex items-center justify-between">
          {actions}
        </div>
      </div>
    </Card>
  );
}
