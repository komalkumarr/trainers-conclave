import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { SubscriptionPlan, Profile } from '../types';

interface UseSubscriptionReturn {
  plan: SubscriptionPlan | null;
  allPlans: SubscriptionPlan[];
  loading: boolean;
  assignmentCount: number;
  canMessage: () => boolean;
  canPostAssignment: () => boolean;
  hasMarketplaceAccess: () => boolean;
  canHostEvents: () => boolean;
  isFreePlan: () => boolean;
  refreshPlan: () => Promise<void>;
}

const tierToPlanName: Record<string, string> = {
  free: 'Free',
  premium_trainer: 'Premium Trainer',
  corporate_premium: 'Corporate Premium',
  vendor_premium: 'Vendor Premium',
};

export function useSubscription(profile: Profile | null): UseSubscriptionReturn {
  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [allPlans, setAllPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignmentCount, setAssignmentCount] = useState(0);

  const fetchPlans = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data: plans } = await supabase
      .from('subscription_plans')
      .select('*')
      .order('price', { ascending: true });

    if (plans) {
      setAllPlans(plans as SubscriptionPlan[]);

      const planName = tierToPlanName[profile.subscription_tier] || 'Free';
      const currentPlan = plans.find((p) => p.name === planName) || plans[0];
      setPlan(currentPlan as SubscriptionPlan);
    }

    if (profile.role === 'corporate') {
      const { count } = await supabase
        .from('assignments')
        .select('id', { count: 'exact', head: true })
        .eq('created_by', profile.id)
        .in('status', ['open', 'in_review', 'shortlisted']);

      setAssignmentCount(count ?? 0);
    }

    setLoading(false);
  }, [profile?.id, profile?.subscription_tier, profile?.role]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const canMessage = useCallback(() => {
    return plan?.messaging_allowed ?? false;
  }, [plan]);

  const canPostAssignment = useCallback(() => {
    if (!plan) return false;
    if (plan.assignment_limit === -1) return true;
    return assignmentCount < plan.assignment_limit;
  }, [plan, assignmentCount]);

  const hasMarketplaceAccess = useCallback(() => {
    return plan?.marketplace_access ?? false;
  }, [plan]);

  const canHostEvents = useCallback(() => {
    return plan?.event_hosting ?? false;
  }, [plan]);

  const isFreePlan = useCallback(() => {
    return profile?.subscription_tier === 'free';
  }, [profile]);

  return {
    plan,
    allPlans,
    loading,
    assignmentCount,
    canMessage,
    canPostAssignment,
    hasMarketplaceAccess,
    canHostEvents,
    isFreePlan,
    refreshPlan: fetchPlans,
  };
}
