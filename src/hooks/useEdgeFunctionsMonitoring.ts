import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface EdgeFunctionMetrics {
  overview: {
    totalInvocations24h: number;
    totalInvocations7d: number;
    successRate: number;
    avgResponseTime: number;
    errorRate: number;
  };
  logs: Array<{
    id: string;
    timestamp: string;
    requestType: string;
    status: boolean;
    duration: number;
    error?: string;
  }>;
  performance: Array<{
    functionName: string;
    totalCalls: number;
    avgDuration: number;
    errorRate: number;
  }>;
  costs: {
    tokensUsed: number;
    estimatedCost: number;
    totalMonthly: number;
  };
}

export const useEdgeFunctionsMonitoring = () => {
  const [metrics, setMetrics] = useState<EdgeFunctionMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchMetrics = async () => {
    try {
      setLoading(true);

      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      // Fetch Rayo AI logs for metrics
      const { data: logs24h } = await supabase
        .from('rayo_ai_logs')
        .select('*')
        .gte('created_at', oneDayAgo.toISOString())
        .order('created_at', { ascending: false });

      const { data: logs7d } = await supabase
        .from('rayo_ai_logs')
        .select('*')
        .gte('created_at', sevenDaysAgo.toISOString());

      const { data: allLogs } = await supabase
        .from('rayo_ai_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      // Calculate overview metrics
      const totalInvocations24h = logs24h?.length || 0;
      const totalInvocations7d = logs7d?.length || 0;
      const successCount = logs24h?.filter(log => log.success).length || 0;
      const successRate = totalInvocations24h > 0 
        ? Math.round((successCount / totalInvocations24h) * 100) 
        : 100;
      
      const avgResponseTime = logs24h?.length 
        ? Math.round(logs24h.reduce((sum, log) => sum + (log.processing_time_ms || 0), 0) / logs24h.length)
        : 0;

      const errorRate = totalInvocations24h > 0
        ? Math.round(((totalInvocations24h - successCount) / totalInvocations24h) * 100)
        : 0;

      // Format logs
      const formattedLogs = (allLogs || []).map(log => ({
        id: log.id,
        timestamp: log.created_at,
        requestType: log.request_type,
        status: log.success,
        duration: log.processing_time_ms || 0,
        error: log.error_message || undefined
      }));

      // Calculate performance by request type
      const performanceByType = (logs7d || []).reduce((acc: any, log) => {
        const type = log.request_type;
        if (!acc[type]) {
          acc[type] = { totalCalls: 0, totalDuration: 0, errors: 0 };
        }
        acc[type].totalCalls++;
        acc[type].totalDuration += log.processing_time_ms || 0;
        if (!log.success) acc[type].errors++;
        return acc;
      }, {});

      const performance = Object.keys(performanceByType).map(type => ({
        functionName: type,
        totalCalls: performanceByType[type].totalCalls,
        avgDuration: Math.round(performanceByType[type].totalDuration / performanceByType[type].totalCalls),
        errorRate: Math.round((performanceByType[type].errors / performanceByType[type].totalCalls) * 100)
      }));

      // Calculate costs (Gemini tokens)
      const { data: monthlyLogs } = await supabase
        .from('rayo_ai_logs')
        .select('tokens_used')
        .gte('created_at', thirtyDaysAgo.toISOString());

      const tokensUsed = monthlyLogs?.reduce((sum, log) => sum + (log.tokens_used || 0), 0) || 0;
      
      // Estimate cost: ~$0.0002 per 1K tokens for Gemini 2.5 Flash (average)
      const estimatedCost = (tokensUsed / 1000) * 0.0002;

      setMetrics({
        overview: {
          totalInvocations24h,
          totalInvocations7d,
          successRate,
          avgResponseTime,
          errorRate
        },
        logs: formattedLogs,
        performance,
        costs: {
          tokensUsed,
          estimatedCost: Math.round(estimatedCost * 100) / 100,
          totalMonthly: Math.round(estimatedCost * 100) / 100
        }
      });
    } catch (error) {
      console.error('Error fetching edge functions metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();

    // Auto-refresh every 10 seconds if enabled
    if (autoRefresh) {
      const interval = setInterval(() => {
        fetchMetrics();
      }, 10000);

      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  return {
    metrics,
    loading,
    autoRefresh,
    setAutoRefresh,
    refetch: fetchMetrics
  };
};
