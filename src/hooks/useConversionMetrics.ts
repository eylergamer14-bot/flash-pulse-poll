import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface ConversionMetrics {
  guestToRegistered: {
    totalGuests: number;
    newRegistrations: number;
    conversionRate: number;
  };
  freeToPro: {
    totalUsers: number;
    proUsers: number;
    conversionRate: number;
    monthlyRevenue: number;
  };
  onboardingFunnel: {
    step1_visitors: number;
    step2_voted: number;
    step3_registered: number;
    step4_created_poll: number;
    step5_subscribed: number;
  };
  retention: {
    dau: number;
    wau: number;
    mau: number;
    retention7d: number;
    retention30d: number;
  };
}

export const useConversionMetrics = () => {
  const [metrics, setMetrics] = useState<ConversionMetrics | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchMetrics = async () => {
    try {
      setLoading(true);

      // Guest to Registered conversion
      const { data: guestData } = await supabase
        .from('guest_devices')
        .select('device_id')
        .gte('last_vote_date', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

      const { count: newRegistrations } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

      const totalGuests = guestData?.length || 0;
      const guestConversionRate = totalGuests > 0 
        ? Math.round(((newRegistrations || 0) / totalGuests) * 100) 
        : 0;

      // Free to Pro conversion
      const { count: totalUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      const { count: proUsers } = await supabase
        .from('user_subscriptions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active');

      const { data: subscriptions } = await supabase
        .from('user_subscriptions')
        .select('amount_usd')
        .eq('status', 'active')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      const monthlyRevenue = subscriptions?.reduce((sum, sub) => sum + (sub.amount_usd || 0), 0) || 0;
      const proConversionRate = totalUsers && totalUsers > 0
        ? Math.round(((proUsers || 0) / totalUsers) * 100)
        : 0;

      // Onboarding funnel
      const { count: totalVoted } = await supabase
        .from('votes')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      const { count: registered } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      const { count: createdPoll } = await supabase
        .from('polls')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      const { count: subscribed } = await supabase
        .from('user_subscriptions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      // Retention metrics
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      const { data: dauData } = await supabase
        .from('votes')
        .select('user_id')
        .gte('created_at', oneDayAgo.toISOString())
        .not('user_id', 'is', null);

      const { data: wauData } = await supabase
        .from('votes')
        .select('user_id')
        .gte('created_at', sevenDaysAgo.toISOString())
        .not('user_id', 'is', null);

      const { data: mauData } = await supabase
        .from('votes')
        .select('user_id')
        .gte('created_at', thirtyDaysAgo.toISOString())
        .not('user_id', 'is', null);

      const dau = new Set(dauData?.map(v => v.user_id)).size;
      const wau = new Set(wauData?.map(v => v.user_id)).size;
      const mau = new Set(mauData?.map(v => v.user_id)).size;

      const { count: usersCreated7d } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', sevenDaysAgo.toISOString());

      const { data: activeUsers7d } = await supabase
        .from('votes')
        .select('user_id')
        .gte('created_at', sevenDaysAgo.toISOString())
        .not('user_id', 'is', null);

      const retention7d = usersCreated7d && usersCreated7d > 0
        ? Math.round((new Set(activeUsers7d?.map(v => v.user_id)).size / usersCreated7d) * 100)
        : 0;

      const { count: usersCreated30d } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', thirtyDaysAgo.toISOString());

      const retention30d = usersCreated30d && usersCreated30d > 0
        ? Math.round((mau / usersCreated30d) * 100)
        : 0;

      setMetrics({
        guestToRegistered: {
          totalGuests,
          newRegistrations: newRegistrations || 0,
          conversionRate: guestConversionRate
        },
        freeToPro: {
          totalUsers: totalUsers || 0,
          proUsers: proUsers || 0,
          conversionRate: proConversionRate,
          monthlyRevenue
        },
        onboardingFunnel: {
          step1_visitors: totalGuests + (registered || 0),
          step2_voted: totalVoted || 0,
          step3_registered: registered || 0,
          step4_created_poll: createdPoll || 0,
          step5_subscribed: subscribed || 0
        },
        retention: {
          dau,
          wau,
          mau,
          retention7d,
          retention30d
        }
      });
    } catch (error) {
      console.error('Error fetching conversion metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  return { metrics, loading, refetch: fetchMetrics };
};
