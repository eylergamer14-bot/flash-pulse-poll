import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface RayoAnalytics {
  totalRequests: number;
  successRate: number;
  avgResponseTime: number;
  activeUsers: number;
  dailyUsage: { date: string; requests: number; users: number }[];
  requestTypes: { type: string; count: number; percentage: number }[];
  topUsers: { username: string; requests: number; plan: string }[];
  errorLog: { time: string; error: string; user: string; type: string }[];
}

export const useRayoAnalytics = () => {
  const [analytics, setAnalytics] = useState<RayoAnalytics>({
    totalRequests: 0,
    successRate: 0,
    avgResponseTime: 0,
    activeUsers: 0,
    dailyUsage: [],
    requestTypes: [],
    topUsers: [],
    errorLog: []
  });
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      // Total requests
      const { count: totalRequests } = await supabase
        .from('rayo_ai_logs')
        .select('*', { count: 'exact', head: true });

      // Success rate
      const { count: successCount } = await supabase
        .from('rayo_ai_logs')
        .select('*', { count: 'exact', head: true })
        .eq('success', true);

      const successRate = totalRequests && successCount 
        ? ((successCount / totalRequests) * 100).toFixed(1)
        : '0';

      // Average response time
      const { data: avgData } = await supabase
        .from('rayo_ai_logs')
        .select('processing_time_ms');

      const avgResponseTime = avgData && avgData.length > 0
        ? (avgData.reduce((sum, log) => sum + (log.processing_time_ms || 0), 0) / avgData.length / 1000).toFixed(1)
        : '0';

      // Active users (last 7 days)
      const { count: activeUsers } = await supabase
        .from('rayo_ai_logs')
        .select('user_id', { count: 'exact', head: true })
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .not('user_id', 'is', null);

      // Daily usage (last 7 days)
      const { data: dailyData } = await supabase
        .from('rayo_ai_logs')
        .select('created_at, user_id')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: true });

      const dailyUsage = dailyData ? processDailyUsage(dailyData) : [];

      // Request types distribution
      const { data: typeData } = await supabase
        .from('rayo_ai_logs')
        .select('request_type');

      const requestTypes = typeData ? processRequestTypes(typeData, totalRequests || 0) : [];

      // Top users
      const { data: topUsersData } = await supabase
        .from('rayo_ai_logs')
        .select('user_id')
        .not('user_id', 'is', null);

      const topUsers = topUsersData ? await processTopUsers(topUsersData) : [];

      // Error log (last 10 errors)
      const { data: errorData } = await supabase
        .from('rayo_ai_logs')
        .select('created_at, error_message, user_id, request_type')
        .eq('success', false)
        .not('error_message', 'is', null)
        .order('created_at', { ascending: false })
        .limit(10);

      const errorLog = errorData ? await processErrors(errorData) : [];

      setAnalytics({
        totalRequests: totalRequests || 0,
        successRate: parseFloat(successRate),
        avgResponseTime: parseFloat(avgResponseTime),
        activeUsers: activeUsers || 0,
        dailyUsage,
        requestTypes,
        topUsers,
        errorLog
      });
    } catch (error) {
      console.error('Error fetching Rayo analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const processDailyUsage = (data: any[]) => {
    const dailyMap = new Map<string, { requests: number; users: Set<string> }>();
    
    data.forEach(log => {
      const date = new Date(log.created_at).toISOString().split('T')[0];
      if (!dailyMap.has(date)) {
        dailyMap.set(date, { requests: 0, users: new Set() });
      }
      const day = dailyMap.get(date)!;
      day.requests++;
      if (log.user_id) day.users.add(log.user_id);
    });

    return Array.from(dailyMap.entries())
      .map(([date, stats]) => ({
        date,
        requests: stats.requests,
        users: stats.users.size
      }))
      .slice(-7);
  };

  const processRequestTypes = (data: any[], total: number) => {
    const typeMap = new Map<string, number>();
    
    data.forEach(log => {
      const type = log.request_type || 'unknown';
      typeMap.set(type, (typeMap.get(type) || 0) + 1);
    });

    return Array.from(typeMap.entries())
      .map(([type, count]) => ({
        type,
        count,
        percentage: total > 0 ? parseFloat(((count / total) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  };

  const processTopUsers = async (data: any[]) => {
    const userMap = new Map<string, number>();
    
    data.forEach(log => {
      if (log.user_id) {
        userMap.set(log.user_id, (userMap.get(log.user_id) || 0) + 1);
      }
    });

    const topUserIds = Array.from(userMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const usersData = await Promise.all(
      topUserIds.map(async ([userId, count]) => {
        const { data: profile } = await supabase
          .from('profiles')
          .select('username')
          .eq('user_id', userId)
          .single();

        const { data: subscription } = await supabase
          .from('user_subscriptions')
          .select('plan_id')
          .eq('user_id', userId)
          .eq('status', 'active')
          .maybeSingle();

        return {
          username: profile?.username || 'Usuario',
          requests: count,
          plan: subscription ? 'Pro' : 'Free'
        };
      })
    );

    return usersData;
  };

  const processErrors = async (data: any[]) => {
    const errors = await Promise.all(
      data.map(async (log) => {
        const { data: profile } = await supabase
          .from('profiles')
          .select('username')
          .eq('user_id', log.user_id)
          .maybeSingle();

        return {
          time: new Date(log.created_at).toLocaleTimeString('es-ES', { 
            hour: '2-digit', 
            minute: '2-digit' 
          }),
          error: log.error_message || 'Error desconocido',
          user: profile?.username || 'Usuario',
          type: log.error_message?.toLowerCase().includes('timeout') ? 'error' : 'warning'
        };
      })
    );

    return errors;
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  return {
    analytics,
    loading,
    refetch: fetchAnalytics
  };
};
