import { Link } from 'react-router-dom';
import {
  Crown, Check, X as XIcon,
  Loader2, Sparkles, ArrowRight, Lock
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../hooks/useSubscription';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import type { SubscriptionPlan, BillingCycle } from '../../types';

const BILLING_CYCLE_SUFFIX: Record<BillingCycle, string> = {
  monthly: '/month',
  half_yearly: '/6 months',
  annual: '/year',
};

const PLAN_COLORS: Record<string, { gradient: string; badge: string; border: string }> = {
  Free: {
    gradient: 'from-neutral-400 to-neutral-500',
    badge: 'bg-neutral-100 text-neutral-700',
    border: 'border-neutral-200',
  },
  'Premium Trainer': {
    gradient: 'from-primary-500 to-primary-600',
    badge: 'bg-primary-100 text-primary-700',
    border: 'border-primary-200',
  },
  'Corporate Premium': {
    gradient: 'from-secondary-500 to-secondary-600',
    badge: 'bg-secondary-100 text-secondary-700',
    border: 'border-secondary-200',
  },
  'Vendor Premium': {
    gradient: 'from-accent-500 to-accent-600',
    badge: 'bg-accent-100 text-accent-700',
    border: 'border-accent-200',
  },
};

const FEATURE_DETAIL_LABELS: Record<string, string> = {
  profile_visibility: 'Profile Visibility',
  basic_search: 'Basic Search',
  apply_to_assignments: 'Apply to Assignments',
  limited_posting: 'Limited Posting (2 max)',
  priority_applications: 'Priority Applications',
  verified_badge: 'Verified Badge',
  advanced_analytics: 'Advanced Analytics',
  unlimited_messaging: 'Unlimited Messaging',
  unlimited_posting: 'Unlimited Posting',
  advanced_search: 'Advanced Search',
  priority_support: 'Priority Support',
  analytics_dashboard: 'Analytics Dashboard',
  bulk_invitations: 'Bulk Invitations',
  marketplace_listings: 'Marketplace Listings',
  featured_placement: 'Featured Placement',
  event_sponsorship: 'Event Sponsorship',
};

function PlanCard({
  plan,
  isCurrent,
  isRelevant,
}: {
  plan: SubscriptionPlan;
  isCurrent: boolean;
  isRelevant: boolean;
}) {
  const colors = PLAN_COLORS[plan.name] || PLAN_COLORS.Free;
  const featureEntries = Object.entries(plan.features as Record<string, boolean>).filter(
    ([, val]) => val === true
  );

  return (
    <div
      className={`relative rounded-2xl border-2 transition-all duration-300 ${
        isCurrent
          ? `${colors.border} shadow-lg ring-2 ring-offset-2 ring-primary-200`
          : isRelevant
          ? `${colors.border} hover:shadow-md`
          : 'border-neutral-200 opacity-60'
      }`}
    >
      {isCurrent && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
          <Badge variant="success" size="sm" icon={<Sparkles className="w-3 h-3" />}>
            Current Plan
          </Badge>
        </div>
      )}

      <div className="p-6">
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colors.gradient} flex items-center justify-center mb-4`}>
          <Crown className="w-6 h-6 text-white" />
        </div>

        <h3 className="text-xl font-bold text-neutral-800">{plan.name}</h3>
        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-3xl font-bold text-neutral-800">
            {'\u20B9'}{plan.price}
          </span>
          {plan.price > 0 && (
            <span className="text-sm text-neutral-500">
              {BILLING_CYCLE_SUFFIX[plan.billing_cycle || 'monthly']}
            </span>
          )}
        </div>

        <div className="mt-6 space-y-3">
          <div className="flex items-center gap-3">
            {plan.messaging_allowed ? (
              <div className="w-5 h-5 rounded-full bg-success-100 flex items-center justify-center shrink-0">
                <Check className="w-3 h-3 text-success-600" />
              </div>
            ) : (
              <div className="w-5 h-5 rounded-full bg-neutral-100 flex items-center justify-center shrink-0">
                <XIcon className="w-3 h-3 text-neutral-400" />
              </div>
            )}
            <span className={`text-sm ${plan.messaging_allowed ? 'text-neutral-700' : 'text-neutral-400'}`}>
              Direct Messaging
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded-full bg-success-100 flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 text-success-600" />
            </div>
            <span className="text-sm text-neutral-700">
              {plan.assignment_limit === -1
                ? 'Unlimited Assignments'
                : plan.assignment_limit === 0
                ? 'No Assignment Posting'
                : `${plan.assignment_limit} Assignment${plan.assignment_limit !== 1 ? 's' : ''}`}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {plan.marketplace_access ? (
              <div className="w-5 h-5 rounded-full bg-success-100 flex items-center justify-center shrink-0">
                <Check className="w-3 h-3 text-success-600" />
              </div>
            ) : (
              <div className="w-5 h-5 rounded-full bg-neutral-100 flex items-center justify-center shrink-0">
                <XIcon className="w-3 h-3 text-neutral-400" />
              </div>
            )}
            <span className={`text-sm ${plan.marketplace_access ? 'text-neutral-700' : 'text-neutral-400'}`}>
              Marketplace Access
            </span>
          </div>

          <div className="flex items-center gap-3">
            {plan.event_hosting ? (
              <div className="w-5 h-5 rounded-full bg-success-100 flex items-center justify-center shrink-0">
                <Check className="w-3 h-3 text-success-600" />
              </div>
            ) : (
              <div className="w-5 h-5 rounded-full bg-neutral-100 flex items-center justify-center shrink-0">
                <XIcon className="w-3 h-3 text-neutral-400" />
              </div>
            )}
            <span className={`text-sm ${plan.event_hosting ? 'text-neutral-700' : 'text-neutral-400'}`}>
              Event Hosting
            </span>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-neutral-100">
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">
            All Features
          </p>
          <div className="space-y-2">
            {featureEntries.map(([key]) => (
              <div key={key} className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-success-500 shrink-0" />
                <span className="text-xs text-neutral-600">
                  {FEATURE_DETAIL_LABELS[key] || key}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6">
          {isCurrent ? (
            <Button variant="outline" className="w-full" disabled>
              Current Plan
            </Button>
          ) : isRelevant && plan.price > 0 ? (
            <Button className="w-full" icon={<ArrowRight className="w-4 h-4" />}>
              Upgrade Now
            </Button>
          ) : plan.price === 0 ? (
            <Button variant="ghost" className="w-full" disabled>
              Free Tier
            </Button>
          ) : (
            <Button variant="ghost" className="w-full" disabled icon={<Lock className="w-4 h-4" />}>
              Not Available
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SubscriptionPage() {
  const { profile } = useAuth();
  const { plan: currentPlan, allPlans, loading, assignmentCount } = useSubscription(profile);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    );
  }

  const relevantPlans = allPlans.filter(
    (p) => p.role_type === 'all' || p.role_type === profile?.role
  );

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
      <div className="text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 text-primary-700 text-sm font-medium mb-4">
          <Crown className="w-4 h-4" />
          Subscription Plans
        </div>
        <h1 className="text-3xl font-bold text-neutral-800">
          Choose the Right Plan for You
        </h1>
        <p className="text-neutral-500 mt-2 max-w-xl mx-auto">
          Unlock premium features to grow your business and connect with the right people.
        </p>
      </div>

      {currentPlan && (
        <Card padding="lg" className="bg-gradient-to-r from-primary-50 to-secondary-50 border-primary-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-primary-600">Your Current Plan</p>
              <p className="text-xl font-bold text-neutral-800 mt-0.5">{currentPlan.name}</p>
              {profile?.role === 'corporate' && (
                <p className="text-sm text-neutral-500 mt-1">
                  {currentPlan.assignment_limit === -1
                    ? 'Unlimited assignments'
                    : `${assignmentCount} of ${currentPlan.assignment_limit} assignments used`}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              {!currentPlan.messaging_allowed && (
                <div className="flex items-center gap-1.5 text-sm text-neutral-500">
                  <Lock className="w-4 h-4" />
                  <span>Messaging locked</span>
                </div>
              )}
              {currentPlan.price === 0 && (
                <Badge variant="warning" size="sm">Free Tier</Badge>
              )}
            </div>
          </div>
        </Card>
      )}

      <div className={`grid grid-cols-1 md:grid-cols-2 ${relevantPlans.length > 2 ? 'lg:grid-cols-3' : ''} gap-6`}>
        {relevantPlans.map((p) => (
          <PlanCard
            key={p.id}
            plan={p}
            isCurrent={currentPlan?.id === p.id}
            isRelevant={p.role_type === 'all' || p.role_type === profile?.role}
          />
        ))}
      </div>

      <Card padding="lg" className="text-center">
        <h3 className="text-lg font-semibold text-neutral-800 mb-2">
          Need a custom plan for your organization?
        </h3>
        <p className="text-sm text-neutral-500 mb-4">
          Contact us for enterprise pricing and tailored solutions.
        </p>
        <Link to="/dashboard/messages">
          <Button variant="outline">Contact Sales</Button>
        </Link>
      </Card>
    </div>
  );
}
