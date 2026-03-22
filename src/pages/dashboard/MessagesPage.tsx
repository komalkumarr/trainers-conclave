import { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, ArrowLeft, Loader2, Lock, Crown, Search, SquarePen as PenSquare, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useMessages } from '../../hooks/useMessages';
import { useSubscription } from '../../hooks/useSubscription';
import { useConnections } from '../../hooks/useConnections';
import { useToast } from '../../components/ui/Toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import type { ConversationWithProfile } from '../../types';

export default function MessagesPage() {
  const { profile } = useAuth();
  const location = useLocation();
  const {
    conversations, activeConversation, messages, loading, messagesLoading,
    openConversation, sendMessage, setActiveConversation, startConversation, refresh,
  } = useMessages(profile);
  const { canMessage } = useSubscription(profile);
  const { connections } = useConnections(profile);
  const { showToast } = useToast();

  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeSearch, setComposeSearch] = useState('');
  const [composeLoading, setComposeLoading] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const messagingAllowed = canMessage();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const state = location.state as { conversationId?: string } | null;
    if (!state?.conversationId || loading) return;

    const target = conversations.find((c) => c.id === state.conversationId);
    if (target) {
      openConversation(target);
      window.history.replaceState({}, '');
    }
  }, [location.state, conversations, loading]);

  const handleSend = async () => {
    if (!messageText.trim() || sending) return;
    setSending(true);
    const result = await sendMessage(messageText.trim());
    if (result?.error) {
      showToast(result.error, 'error');
    } else {
      setMessageText('');
    }
    setSending(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleStartConversation = async (userId: string) => {
    setComposeLoading(userId);
    const { conversationId, error } = await startConversation(userId);
    setComposeLoading(null);
    if (error) {
      showToast(error, 'error');
      return;
    }
    if (conversationId) {
      setComposeOpen(false);
      setComposeSearch('');
      setPendingOpenId(conversationId);
      await refresh();
    }
  };

  const [pendingOpenId, setPendingOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!pendingOpenId) return;
    const target = conversations.find((c) => c.id === pendingOpenId);
    if (target) {
      openConversation(target);
      setPendingOpenId(null);
    }
  }, [conversations, pendingOpenId]);

  const filteredConversations = conversations.filter((c) =>
    c.other_user.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const composeContacts = connections.filter((c) =>
    c.profile.full_name.toLowerCase().includes(composeSearch.toLowerCase()) &&
    c.profile.id !== profile?.id
  );

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-neutral-300 animate-spin" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800">Messages</h1>
          <p className="text-neutral-500 mt-1">Chat with your connections.</p>
        </div>
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="flex h-[calc(100vh-16rem)] min-h-[500px]">
          <div className={`w-full md:w-80 lg:w-96 border-r border-neutral-200 flex flex-col shrink-0 ${
            activeConversation ? 'hidden md:flex' : 'flex'
          }`}>
            <div className="p-3 border-b border-neutral-100 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-neutral-50"
                />
              </div>
              {messagingAllowed && (
                <button
                  onClick={() => setComposeOpen(true)}
                  title="New message"
                  className="p-2 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-neutral-500 hover:text-primary-600 transition-colors shrink-0"
                >
                  <PenSquare className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto">
              {filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div className="w-12 h-12 rounded-xl bg-neutral-100 flex items-center justify-center mb-3">
                    <MessageSquare className="w-6 h-6 text-neutral-400" />
                  </div>
                  <p className="text-sm text-neutral-500">No conversations yet.</p>
                  {messagingAllowed ? (
                    <button
                      onClick={() => setComposeOpen(true)}
                      className="text-xs text-primary-600 hover:text-primary-700 font-medium mt-1"
                    >
                      Start a new conversation
                    </button>
                  ) : (
                    <p className="text-xs text-neutral-400 mt-1">Start a conversation from a profile page.</p>
                  )}
                </div>
              ) : (
                filteredConversations.map((conv) => (
                  <ConversationItem
                    key={conv.id}
                    conversation={conv}
                    isActive={activeConversation?.id === conv.id}
                    onClick={() => openConversation(conv)}
                    formatTime={formatTime}
                  />
                ))
              )}
            </div>
          </div>

          <div className={`flex-1 flex flex-col ${
            activeConversation ? 'flex' : 'hidden md:flex'
          }`}>
            {activeConversation ? (
              <>
                <div className="flex items-center gap-3 px-4 py-3 border-b border-neutral-200 bg-white">
                  <button
                    onClick={() => setActiveConversation(null)}
                    className="md:hidden p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-500"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <Avatar src={activeConversation.other_user.avatar_url} size="sm" />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-neutral-800 truncate">
                      {activeConversation.other_user.full_name}
                    </h3>
                    <p className="text-xs text-neutral-400 capitalize">{activeConversation.other_user.role}</p>
                  </div>
                  <Link
                    to={`/dashboard/trainers/${activeConversation.other_user.id}`}
                    className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                  >
                    View Profile
                  </Link>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-neutral-50">
                  {messagesLoading ? (
                    <div className="flex items-center justify-center py-20">
                      <Loader2 className="w-5 h-5 text-neutral-300 animate-spin" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex items-center justify-center py-20">
                      <p className="text-sm text-neutral-400">Start the conversation...</p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.sender_id === profile?.id;
                      return (
                        <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                            isMine
                              ? 'bg-primary-600 text-white rounded-br-md'
                              : 'bg-white text-neutral-800 border border-neutral-200 rounded-bl-md'
                          }`}>
                            <p>{msg.content}</p>
                            <p className={`text-xs mt-1 ${isMine ? 'text-primary-200' : 'text-neutral-400'}`}>
                              {formatTime(msg.created_at)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {messagingAllowed ? (
                  <div className="p-3 border-t border-neutral-200 bg-white">
                    <div className="flex items-end gap-2">
                      <textarea
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Type a message..."
                        rows={1}
                        className="flex-1 px-4 py-2.5 text-sm border border-neutral-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-neutral-50"
                        style={{ minHeight: '42px', maxHeight: '120px' }}
                      />
                      <Button
                        size="sm"
                        onClick={handleSend}
                        disabled={!messageText.trim()}
                        loading={sending}
                        icon={<Send className="w-4 h-4" />}
                        className="shrink-0"
                      >
                        Send
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 border-t border-neutral-200 bg-warning-50">
                    <div className="flex items-center gap-3">
                      <Lock className="w-5 h-5 text-warning-600 shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-warning-800">Messaging requires a premium plan</p>
                        <p className="text-xs text-warning-600 mt-0.5">Upgrade to send and receive messages.</p>
                      </div>
                      <Link to="/dashboard/subscription">
                        <Button size="sm" icon={<Crown className="w-3.5 h-3.5" />}>Upgrade</Button>
                      </Link>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center bg-neutral-50">
                <div className="text-center px-6">
                  <div className="w-16 h-16 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto mb-4">
                    <MessageSquare className="w-8 h-8 text-neutral-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-800 mb-1">Select a conversation</h3>
                  <p className="text-sm text-neutral-500">Choose a conversation from the sidebar to start chatting.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {composeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in">
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
              <h2 className="text-base font-semibold text-neutral-800">New Message</h2>
              <button
                onClick={() => { setComposeOpen(false); setComposeSearch(''); }}
                className="p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-400 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-neutral-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <input
                  autoFocus
                  type="text"
                  placeholder="Search your connections..."
                  value={composeSearch}
                  onChange={(e) => setComposeSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto">
              {composeContacts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 px-6 text-center">
                  <p className="text-sm text-neutral-500">
                    {composeSearch ? 'No connections match your search.' : 'No connections yet.'}
                  </p>
                  {!composeSearch && (
                    <Link
                      to="/dashboard/network"
                      onClick={() => setComposeOpen(false)}
                      className="text-xs text-primary-600 hover:text-primary-700 font-medium mt-1"
                    >
                      Find people to connect with
                    </Link>
                  )}
                </div>
              ) : (
                composeContacts.map((contact) => (
                  <button
                    key={contact.profile.id}
                    onClick={() => handleStartConversation(contact.profile.id)}
                    disabled={composeLoading === contact.profile.id}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-neutral-50 transition-colors text-left"
                  >
                    <Avatar src={contact.profile.avatar_url} size="md" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-neutral-800 truncate">{contact.profile.full_name}</p>
                      <p className="text-xs text-neutral-400 capitalize">{contact.profile.role}</p>
                    </div>
                    {composeLoading === contact.profile.id ? (
                      <Loader2 className="w-4 h-4 text-neutral-400 animate-spin shrink-0" />
                    ) : (
                      <MessageSquare className="w-4 h-4 text-neutral-300 shrink-0" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ConversationItem({
  conversation,
  isActive,
  onClick,
  formatTime,
}: {
  conversation: ConversationWithProfile;
  isActive: boolean;
  onClick: () => void;
  formatTime: (d: string) => string;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
        isActive ? 'bg-primary-50 border-l-2 border-primary-500' : 'hover:bg-neutral-50 border-l-2 border-transparent'
      }`}
    >
      <div className="relative">
        <Avatar src={conversation.other_user.avatar_url} size="md" />
        {conversation.unread_count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
            {conversation.unread_count > 9 ? '9+' : conversation.unread_count}
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <h4 className={`text-sm truncate ${
            conversation.unread_count > 0 ? 'font-bold text-neutral-900' : 'font-medium text-neutral-800'
          }`}>
            {conversation.other_user.full_name}
          </h4>
          <span className="text-xs text-neutral-400 shrink-0 ml-2">
            {formatTime(conversation.last_message_at)}
          </span>
        </div>
        <p className={`text-xs truncate mt-0.5 ${
          conversation.unread_count > 0 ? 'text-neutral-700 font-medium' : 'text-neutral-500'
        }`}>
          {conversation.last_message_text || 'No messages yet'}
        </p>
      </div>
    </button>
  );
}
