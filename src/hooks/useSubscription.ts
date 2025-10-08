import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string | null;
  price_monthly: number;
  price_yearly: number;
  features: string[];
  is_active: boolean;
}

export interface UserSubscription {
  id: string;
  plan_id: string;
  status: 'active' | 'cancelled' | 'expired' | 'pending';
  starts_at: string;
  expires_at: string | null;
  plan: SubscriptionPlan;
}

export function useSubscription() {
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Transform database features to string array
  const transformFeatures = (features: any): string[] => {
    if (Array.isArray(features)) {
      return features.map(f => String(f));
    }
    return [];
  };

  // Format price in USD
  const formatPrice = (price: number): string => {
    return `$${price.toFixed(2)} USD`;
  };

  // Fetch user's subscription
  const fetchSubscription = async () => {
    if (!user) {
      setSubscription(null);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_subscription_view')
        .select(`
          *,
          plan:subscription_plans(*)
        `)
        .eq('user_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      // Transform the data to match our interface
      if (data) {
        const transformedData: UserSubscription = {
          id: data.id,
          plan_id: data.plan_id,
          status: data.status as 'active' | 'cancelled' | 'expired' | 'pending',
          starts_at: data.starts_at,
          expires_at: data.expires_at,
          plan: {
            id: data.plan.id,
            name: data.plan.name,
            description: data.plan.description,
            price_monthly: data.plan.price_monthly_usd || data.plan.price_monthly || 0,
            price_yearly: data.plan.price_yearly_usd || data.plan.price_yearly || 0,
            features: transformFeatures(data.plan.features),
            is_active: data.plan.is_active
          }
        };
        setSubscription(transformedData);
      }
    } catch (error) {
      console.error('Error fetching subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch available plans
  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('is_active', true)
        .order('price_monthly');

      if (error) throw error;
      
      // Transform the data to match our interface
      const transformedPlans: SubscriptionPlan[] = (data || []).map(plan => ({
        id: plan.id,
        name: plan.name,
        description: plan.description,
        price_monthly: plan.price_monthly_usd || plan.price_monthly || 0,
        price_yearly: plan.price_yearly_usd || plan.price_yearly || 0,
        features: transformFeatures(plan.features),
        is_active: plan.is_active
      }));
      
      setPlans(transformedPlans);
    } catch (error) {
      console.error('Error fetching plans:', error);
    }
  };

  useEffect(() => {
    fetchSubscription();
    fetchPlans();
  }, [user]);

  // Check if user has Pro subscription
  const isPro = subscription?.plan?.name === 'Pro' && subscription?.status === 'active';
  
  // Check if user has access to specific features
  const hasFeature = (feature: string): boolean => {
    if (!subscription || subscription.status !== 'active') {
      // Free plan features
      const freeFeatures = [
        'Votar en encuestas',
        'Crear encuestas básicas', 
        'Ver estadísticas básicas'
      ];
      return freeFeatures.includes(feature);
    }
    
    return subscription.plan.features.includes(feature);
  };

  // Get current plan (Free if no subscription)
  const currentPlan: SubscriptionPlan = subscription?.plan || {
    id: 'free',
    name: 'Free',
    description: 'Plan gratuito con funciones básicas',
    price_monthly: 0,
    price_yearly: 0,
    features: ['Votar en encuestas', 'Crear encuestas básicas', 'Ver estadísticas básicas'],
    is_active: true
  };

  const subscribe = async (planId: string) => {
    if (!user) throw new Error('User must be logged in');

    const { data, error } = await supabase
      .from('user_subscriptions')
      .insert({
        user_id: user.id,
        plan_id: planId,
        status: 'active'
      });

    if (error) throw error;
    
    // Refresh subscription data
    await fetchSubscription();
    return data;
  };

  return {
    subscription,
    plans,
    currentPlan,
    isPro,
    loading,
    hasFeature,
    subscribe,
    refetch: fetchSubscription
  };
}