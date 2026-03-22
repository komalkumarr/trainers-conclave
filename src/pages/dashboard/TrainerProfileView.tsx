import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Clock, Star, Mail, Loader2, IndianRupee, Shield, Lock, Crown, Building2, Store, User, CircleUser as UserCircle, CalendarDays } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../hooks/useSubscription';
import { useMessages } from '../../hooks/useMessages';
import Card from '../../components/ui/Card';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import {
  RichTextSection,
  ExpertiseSection,
  CertificationsSection,
  ClientsSection,
  WorkExperienceSection,
  DeliveredAssignmentsSection,
  SocialLinksRow,
  DeliveryBadges,
  ResumeDownloadButton,
} from '../../components/profile/TrainerProfileSections';
import AwardsCard from '../../components/profile/AwardsCard';
import type {
  Profile,
  TrainerClient,
  TrainerWorkExperience,
  TrainerAssignmentDelivered,
} from '../../types';

interface TrainerData {
  user_id: string;
  headline: string;
  bio: string;
  training_philosophy: string;
  experience_summary: string;
  expertise: string[];
  years_experience: number;
  certifications: string[];
  linkedin_url: string;
  personal_website: string;
  twitter_url: string;
  youtube_url: string;
  instagram_url: string;
  hourly_rate: number | null;
  location: string;
  residing_city: string;
  residing_state: string;
  residing_country: string;
  delivery_preferences: string[];
  resume_url: string | null;
  is_verified: boolean;
  verification_status: string;
  profiles: {
    full_name: string;
    avatar_url: string | null;
    email: string;
    created_at: string;
  };
}

const roleConfig: Record<string, { label: string; icon: typeof User; gradient: string }> = {
  trainer: { label: 'Trainer', icon: User, gradient: 'from-primary-500 via-primary-600 to-primary-700' },
  corporate: { label: 'Corporate', icon: Building2, gradient: 'from-secondary-500 via-secondary-600 to-secondary-700' },
  vendor: { label: 'Vendor', icon: Store, gradient: 'from-accent-500 via-accent-600 to-accent-700' },
};

function hasRichContent(html: string): boolean {
  return Boolean(html && html !== '<p></p>' && html.trim() !== '');
}

function hasProfileContent(
  trainer: TrainerData,
  clients: TrainerClient[],
  workExperience: TrainerWorkExperience[],
  deliveredAssignments: TrainerAssignmentDelivered[],
): boolean {
  return (
    hasRichContent(trainer.bio) ||
    hasRichContent(trainer.training_philosophy) ||
    hasRichContent(trainer.experience_summary) ||
    trainer.expertise.length > 0 ||
    trainer.certifications.length > 0 ||
    clients.length > 0 ||
    workExperience.length > 0 ||
    deliveredAssignments.length > 0
  );
}

export default function TrainerProfileView() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const { canMessage } = useSubscription(profile);
  const { startConversation } = useMessages(profile);
  const navigate = useNavigate();
  const [trainer, setTrainer] = useState<TrainerData | null>(null);
  const [contactLoading, setContactLoading] = useState(false);
  const [genericProfile, setGenericProfile] = useState<Profile | null>(null);
  const [clients, setClients] = useState<TrainerClient[]>([]);
  const [workExperience, setWorkExperience] = useState<TrainerWorkExperience[]>([]);
  const [deliveredAssignments, setDeliveredAssignments] = useState<TrainerAssignmentDelivered[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      const { data, error } = await supabase
        .from('trainer_profiles')
        .select('*, profiles(full_name, avatar_url, email, created_at)')
        .eq('user_id', id)
        .maybeSingle();

      if (!error && data) {
        setTrainer(data as unknown as TrainerData);

        const [clientsRes, workRes, assignRes] = await Promise.all([
          supabase.from('trainer_clients').select('*').eq('user_id', id).order('created_at', { ascending: false }),
          supabase.from('trainer_work_experience').select('*').eq('user_id', id).order('created_at', { ascending: false }),
          supabase.from('trainer_assignments_delivered').select('*').eq('user_id', id).order('created_at', { ascending: false }),
        ]);

        setClients(clientsRes.data || []);
        setWorkExperience(workRes.data || []);
        setDeliveredAssignments(assignRes.data || []);
      } else {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (profileData) setGenericProfile(profileData as Profile);
      }
      setLoading(false);
    };

    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  if (!trainer && !genericProfile) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <h2 className="text-xl font-semibold text-neutral-800 mb-2">Profile Not Found</h2>
        <p className="text-neutral-500 mb-6">This profile may be private or doesn't exist.</p>
        <Link to="/dashboard/network">
          <Button variant="outline" icon={<ArrowLeft className="w-4 h-4" />}>
            Back to Network
          </Button>
        </Link>
      </div>
    );
  }

  if (!trainer && genericProfile) {
    const handleGenericContact = async () => {
      if (!genericProfile) return;
      setContactLoading(true);
      const { conversationId, error } = await startConversation(genericProfile.id);
      setContactLoading(false);
      if (!error && conversationId) {
        navigate('/dashboard/messages', { state: { conversationId } });
      }
    };
    return <GenericProfileView profile={genericProfile} canMessage={canMessage} onMessage={handleGenericContact} contactLoading={contactLoading} />;
  }

  if (!trainer) return null;

  const memberSince = new Date(trainer.profiles.created_at).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const locationDisplay = [trainer.residing_city, trainer.residing_state, trainer.residing_country]
    .filter(Boolean)
    .join(', ') || trainer.location;

  const showContent = hasProfileContent(trainer, clients, workExperience, deliveredAssignments);

  const handleContact = async () => {
    if (!trainer) return;
    setContactLoading(true);
    const { conversationId, error } = await startConversation(trainer.user_id);
    setContactLoading(false);
    if (!error && conversationId) {
      navigate('/dashboard/messages', { state: { conversationId } });
    }
  };


  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <Link
        to="/dashboard/trainers"
        className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Directory
      </Link>

      <Card padding="none" className="overflow-hidden">
        <div className="relative h-36 sm:h-44 bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djZoNnYtNmgtNnptMC0xMHY2aDZ2LTZoLTZ6bTEwIDB2Nmg2di02aC02em0tMjAgMHY2aDZ2LTZoLTZ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
        </div>

        <div className="px-6 sm:px-8 pb-6 -mt-12 relative">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <Avatar src={trainer.profiles.avatar_url} size="xl" className="ring-4 ring-white" />
            <div className="flex-1 sm:pb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-neutral-800">{trainer.profiles.full_name}</h1>
                {trainer.is_verified && (
                  <Badge variant="success" size="sm" icon={<Star className="w-3 h-3" />}>Verified</Badge>
                )}
              </div>
              <p className="text-neutral-500 mt-0.5">{trainer.headline || 'Corporate Trainer'}</p>
              {locationDisplay && (
                <p className="text-neutral-400 text-sm mt-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {locationDisplay}
                </p>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:pb-1 sm:items-center">
              <SocialLinksRow
                personalWebsite={trainer.personal_website}
                linkedinUrl={trainer.linkedin_url}
                twitterUrl={trainer.twitter_url}
                youtubeUrl={trainer.youtube_url}
                instagramUrl={trainer.instagram_url}
              />
              {canMessage() ? (
                <Button size="sm" icon={<Mail className="w-4 h-4" />} onClick={handleContact} loading={contactLoading}>
                  Contact
                </Button>
              ) : (
                <Link to="/dashboard/subscription">
                  <Button size="sm" variant="outline" icon={<Lock className="w-4 h-4" />} className="border-warning-300 text-warning-700 hover:bg-warning-50 whitespace-nowrap">
                    <span className="flex items-center gap-1.5">
                      Upgrade to Contact
                      <Crown className="w-3.5 h-3.5" />
                    </span>
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </Card>

      <div className={`grid grid-cols-1 ${showContent ? 'lg:grid-cols-3' : ''} gap-6`}>
        {showContent ? (
          <div className="lg:col-span-2 space-y-6">
            <RichTextSection title="About" html={trainer.bio} />
            <RichTextSection title="Training Philosophy" html={trainer.training_philosophy} />
            <RichTextSection title="Experience Summary" html={trainer.experience_summary} />
            <ExpertiseSection expertise={trainer.expertise} />
            <CertificationsSection certifications={trainer.certifications} />
            <ClientsSection clients={clients} />
            <WorkExperienceSection entries={workExperience} />
            <DeliveredAssignmentsSection entries={deliveredAssignments} />
            <AwardsCard userId={trainer.user_id} />
          </div>
        ) : (
          <div className={showContent ? 'lg:col-span-2' : ''}>
            <Card padding="lg">
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="w-16 h-16 rounded-2xl bg-neutral-100 flex items-center justify-center mb-4">
                  <UserCircle className="w-8 h-8 text-neutral-400" />
                </div>
                <h3 className="text-lg font-semibold text-neutral-700 mb-1">
                  Profile Not Yet Completed
                </h3>
                <p className="text-sm text-neutral-500 max-w-sm">
                  This trainer hasn't added their professional details yet.
                  Check back later for their full profile.
                </p>
              </div>
            </Card>
          </div>
        )}

        <div className="space-y-6">
          <Card padding="lg">
            <h2 className="text-lg font-semibold text-neutral-800 mb-4">Details</h2>
            <div className="space-y-4">
              <DetailRow
                icon={<MapPin className="w-4 h-4 text-primary-600" />}
                bg="bg-primary-50"
                label="Location"
                value={locationDisplay || 'Not specified'}
                muted={!locationDisplay}
              />

              <DetailRow
                icon={<Clock className="w-4 h-4 text-secondary-600" />}
                bg="bg-secondary-50"
                label="Experience"
                value={
                  trainer.years_experience > 0
                    ? `${trainer.years_experience} year${trainer.years_experience !== 1 ? 's' : ''}`
                    : 'Not specified'
                }
                muted={trainer.years_experience <= 0}
              />

              <DetailRow
                icon={<IndianRupee className="w-4 h-4 text-accent-600" />}
                bg="bg-accent-50"
                label="Hourly Rate"
                value={trainer.hourly_rate ? `\u20B9${trainer.hourly_rate}/hr` : 'Not specified'}
                muted={!trainer.hourly_rate}
              />

              <DetailRow
                icon={<Shield className="w-4 h-4 text-success-600" />}
                bg="bg-success-50"
                label="Verification"
                value={trainer.verification_status}
                capitalize
              />

              <DetailRow
                icon={<CalendarDays className="w-4 h-4 text-warning-600" />}
                bg="bg-warning-50"
                label="Member Since"
                value={memberSince}
              />

              <DeliveryBadges preferences={trainer.delivery_preferences} />
              <ResumeDownloadButton resumeUrl={trainer.resume_url} bucket="resumes" />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  icon,
  bg,
  label,
  value,
  muted,
  capitalize,
}: {
  icon: React.ReactNode;
  bg: string;
  label: string;
  value: string;
  muted?: boolean;
  capitalize?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
        {icon}
      </div>
      <div>
        <div className="text-xs text-neutral-400">{label}</div>
        <div
          className={`text-sm font-medium ${
            muted ? 'text-neutral-400 italic' : 'text-neutral-700'
          } ${capitalize ? 'capitalize' : ''}`}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

function GenericProfileView({
  profile: p,
  canMessage,
  onMessage,
  contactLoading,
}: {
  profile: Profile;
  canMessage: () => boolean;
  onMessage: () => void;
  contactLoading: boolean;
}) {
  const config = roleConfig[p.role] || roleConfig.trainer;
  const RoleIcon = config.icon;

  const memberSince = new Date(p.created_at).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <Link
        to="/dashboard/network"
        className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Network
      </Link>

      <Card padding="none" className="overflow-hidden">
        <div className={`relative h-36 sm:h-44 bg-gradient-to-br ${config.gradient}`}>
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djZoNnYtNmgtNnptMC0xMHY2aDZ2LTZoLTZ6bTEwIDB2Nmg2di02aC02em0tMjAgMHY2aDZ2LTZoLTZ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-50" />
        </div>

        <div className="px-6 sm:px-8 pb-6 -mt-12 relative">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <Avatar src={p.avatar_url} size="xl" className="ring-4 ring-white" />
            <div className="flex-1 sm:pb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-neutral-800">{p.full_name}</h1>
                <Badge variant="secondary" size="sm" icon={<RoleIcon className="w-3 h-3" />}>
                  {config.label}
                </Badge>
              </div>
              <p className="text-neutral-500 mt-0.5">{p.email}</p>
            </div>
            <div className="flex gap-2 sm:pb-1 sm:items-center">
              {canMessage() ? (
                <Button size="sm" icon={<Mail className="w-4 h-4" />} onClick={onMessage} loading={contactLoading}>
                  Message
                </Button>
              ) : (
                <Link to="/dashboard/subscription">
                  <Button size="sm" variant="outline" icon={<Lock className="w-4 h-4" />} className="border-warning-300 text-warning-700 hover:bg-warning-50 whitespace-nowrap">
                    <span className="flex items-center gap-1.5">
                      Upgrade to Message
                      <Crown className="w-3.5 h-3.5" />
                    </span>
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Card padding="lg">
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-neutral-100 flex items-center justify-center mb-4">
              <UserCircle className="w-8 h-8 text-neutral-400" />
            </div>
            <h3 className="text-lg font-semibold text-neutral-700 mb-1">
              Profile Not Yet Completed
            </h3>
            <p className="text-sm text-neutral-500 max-w-sm">
              This user hasn't added their professional details yet.
              Check back later for their full profile.
            </p>
          </div>
        </Card>

        <Card padding="lg">
          <h2 className="text-lg font-semibold text-neutral-800 mb-4">Details</h2>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary-50 flex items-center justify-center shrink-0">
                <RoleIcon className="w-4 h-4 text-primary-600" />
              </div>
              <div>
                <div className="text-xs text-neutral-400">Role</div>
                <div className="text-sm font-medium text-neutral-700 capitalize">{p.role}</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-success-50 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 text-success-600" />
              </div>
              <div>
                <div className="text-xs text-neutral-400">Status</div>
                <div className="text-sm font-medium text-neutral-700 capitalize">
                  {p.is_active ? 'Active' : 'Inactive'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-warning-50 flex items-center justify-center shrink-0">
                <CalendarDays className="w-4 h-4 text-warning-600" />
              </div>
              <div>
                <div className="text-xs text-neutral-400">Member Since</div>
                <div className="text-sm font-medium text-neutral-700">{memberSince}</div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
