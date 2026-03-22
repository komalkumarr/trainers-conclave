export type UserRole = 'trainer' | 'corporate' | 'vendor' | 'admin';

export type SubscriptionTier = 'free' | 'premium_trainer' | 'corporate_premium' | 'vendor_premium';

export type BillingCycle = 'monthly' | 'half_yearly' | 'annual';

export type AssignmentStatus = 'open' | 'in_review' | 'shortlisted' | 'closed' | 'paused';

export type ApplicationStatus = 'pending' | 'reviewed' | 'shortlisted' | 'accepted' | 'rejected';

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  phone: string | null;
  is_active: boolean;
  subscription_tier: SubscriptionTier;
  created_at: string;
  updated_at: string;
}

export interface TrainerProfile {
  user_id: string;
  headline: string;
  bio: string;
  expertise: string[];
  years_experience: number;
  certifications: string[];
  linkedin_url: string;
  hourly_rate: number | null;
  location: string;
  is_verified: boolean;
  verification_status: VerificationStatus;
  profile_visibility: 'public' | 'private' | 'connections_only';
  training_philosophy: string;
  experience_summary: string;
  resume_url: string | null;
  personal_website: string;
  twitter_url: string;
  youtube_url: string;
  instagram_url: string;
  residing_city: string;
  residing_state: string;
  residing_country: string;
  delivery_preferences: string[];
}

export interface TrainerClient {
  id: string;
  user_id: string;
  client_name: string;
  website: string;
  engagement_type: string;
  year: string | null;
  created_at: string;
}

export interface TrainerWorkExperience {
  id: string;
  user_id: string;
  company_name: string;
  role: string;
  duration: string;
  description: string;
  created_at: string;
}

export interface TrainerAssignmentDelivered {
  id: string;
  user_id: string;
  client_organization: string;
  program_title: string;
  topic_domain: string;
  duration: string;
  year: string | null;
  feedback_outcome: string;
  created_at: string;
}

export interface CorporateProfile {
  user_id: string;
  company_name: string;
  industry: string;
  company_size: string;
  website: string;
  logo_url: string | null;
  description: string;
}

export type DeliveryMode = 'onsite' | 'offsite' | 'hybrid' | 'virtual';
export type AudienceLevel = 'beginner' | 'intermediate' | 'advanced';

export interface Assignment {
  id: string;
  created_by: string;
  title: string;
  description: string;
  training_objectives: string;
  remarks: string;
  location: string;
  budget_min: number;
  budget_max: number;
  timeline_start: string;
  timeline_end: string;
  required_expertise: string[];
  delivery_mode: string;
  required_experience_years: number;
  estimated_training_hours: number;
  audience_type: string;
  audience_level: string;
  number_of_participants: number;
  status: AssignmentStatus;
  auto_pause_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  assignment_id: string;
  trainer_id: string;
  proposal_text: string;
  proposal_document_url: string;
  status: ApplicationStatus;
  applied_at: string;
  updated_at: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  role_type: 'all' | UserRole;
  price: number;
  features: Record<string, boolean | number | string>;
  messaging_allowed: boolean;
  assignment_limit: number;
  marketplace_access: boolean;
  event_hosting: boolean;
  billing_cycle: BillingCycle;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  admin_id: string;
  action: string;
  target_type: 'user' | 'assignment' | 'subscription' | 'verification' | 'plan';
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export type ConnectionStatus = 'pending' | 'accepted' | 'declined' | 'blocked';

export interface Connection {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: ConnectionStatus;
  created_at: string;
  updated_at: string;
}

export interface ConnectionWithProfile extends Connection {
  profile: Profile;
}

export interface Conversation {
  id: string;
  participant_one: string;
  participant_two: string;
  last_message_text: string;
  last_message_at: string;
  created_at: string;
}

export interface ConversationWithProfile extends Conversation {
  other_user: Profile;
  unread_count: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  read_at: string | null;
  created_at: string;
}

export type EventType = 'webinar' | 'workshop' | 'conference' | 'meetup';
export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed';
export type RegistrationStatus = 'registered' | 'cancelled' | 'waitlisted';

export interface TrainingEvent {
  id: string;
  organizer_id: string;
  title: string;
  description: string;
  event_type: EventType;
  start_at: string;
  end_at: string;
  location: string;
  max_attendees: number | null;
  price: number;
  tags: string[];
  cover_url: string | null;
  status: EventStatus;
  created_at: string;
  updated_at: string;
}

export interface EventWithOrganizer extends TrainingEvent {
  organizer: Profile;
  registration_count: number;
  is_registered: boolean;
  is_paid?: boolean;
  ticket_price?: number;
}

export interface EventRegistration {
  id: string;
  event_id: string;
  user_id: string;
  status: RegistrationStatus;
  registered_at: string;
}

export type NotificationType = 'connection_request' | 'connection_accepted' | 'new_message' | 'application_update' | 'event_reminder' | 'system';

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string;
  read: boolean;
  created_at: string;
}

export interface PostCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface Post {
  id: string;
  author_id: string;
  category_id: string | null;
  content: string;
  image_url: string | null;
  likes_count: number;
  comments_count: number;
  created_at: string;
  updated_at: string;
}

export interface PostWithAuthor extends Post {
  author: Profile;
  category: PostCategory | null;
  liked_by_me: boolean;
}

export interface PostComment {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author?: Profile;
}

export interface GamificationPoint {
  id: string;
  user_id: string;
  action: string;
  points: number;
  reference_id: string | null;
  created_at: string;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_key: string;
  badge_label: string;
  earned_at: string;
}

export interface LeaderboardEntry {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  role: string;
  total_points: number;
  badge_count: number;
}

export type ContentType = 'whitepaper' | 'video' | 'article';
export type AccessLevel = 'public' | 'free' | 'premium';

export interface ContentItem {
  id: string;
  author_id: string;
  title: string;
  description: string;
  content_type: ContentType;
  url: string;
  thumbnail_url: string | null;
  category: string;
  tags: string[];
  access_level: AccessLevel;
  download_count: number;
  created_at: string;
  updated_at: string;
  author?: Profile;
}

export type MarketplaceProductType = 'course' | 'workshop' | 'digital' | 'material' | 'coaching';
export type MarketplaceProductStatus = 'draft' | 'active' | 'archived';
export type MarketplaceOrderStatus = 'pending' | 'completed' | 'refunded';

export interface MarketplaceCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  created_at: string;
}

export interface MarketplaceProduct {
  id: string;
  seller_id: string;
  category_id: string | null;
  title: string;
  description: string;
  product_type: MarketplaceProductType;
  price: number;
  thumbnail_url: string | null;
  file_url: string | null;
  tags: string[];
  status: MarketplaceProductStatus;
  download_count: number;
  created_at: string;
  updated_at: string;
  seller?: Profile;
  category?: MarketplaceCategory;
}

export interface MarketplaceOrder {
  id: string;
  buyer_id: string;
  product_id: string;
  amount: number;
  commission_rate: number;
  commission_amount: number;
  seller_payout: number;
  status: MarketplaceOrderStatus;
  payment_reference: string | null;
  created_at: string;
  product?: MarketplaceProduct;
  buyer?: Profile;
}

export interface Award {
  id: string;
  title: string;
  description: string;
  icon: string;
  awarded_to: string;
  awarded_by: string;
  is_public: boolean;
  awarded_at: string;
  recipient?: Profile;
  awarder?: Profile;
}

export interface PlatformSetting {
  key: string;
  value: string;
  updated_at: string;
}

export interface UserPreferences {
  user_id: string;
  email_notifications: boolean;
  connection_notifications: boolean;
  message_notifications: boolean;
  assignment_notifications: boolean;
  event_notifications: boolean;
  updated_at: string;
}

export interface PlatformAnalytics {
  total_users: number;
  trainers: number;
  corporates: number;
  vendors: number;
  total_assignments: number;
  open_assignments: number;
  closed_assignments: number;
  total_applications: number;
  total_events: number;
  total_connections: number;
  total_posts: number;
  total_marketplace_products: number;
  total_marketplace_orders: number;
  total_marketplace_revenue: number;
  total_commission: number;
  subscriptions_free: number;
  subscriptions_premium_trainer: number;
  subscriptions_corporate_premium: number;
  subscriptions_vendor_premium: number;
  new_users_this_week: number;
  new_users_last_week: number;
  registrations_by_week: Array<{ week_start: string; count: number }>;
  assignments_by_week: Array<{ week_start: string; count: number }>;
  top_trainers: Array<{ id: string; full_name: string; avatar_url: string | null; application_count: number }>;
}

export interface TrainingEventExtended extends TrainingEvent {
  is_paid: boolean;
  ticket_price: number;
}
