import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface PerformanceMetrics {
  cpu_usage: number;
  memory_usage: number;
  disk_usage: number;
  response_time_ms: number;
  active_users_1h: number;
  db_connections: number;
  uptime_hours: number;
  last_updated: string;
}

interface SystemAlert {
  id: string;
  alert_type: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  description: string;
  is_resolved: boolean;
  created_at: string;
}

interface SystemLog {
  id: string;
  log_level: 'debug' | 'info' | 'warn' | 'error' | 'critical';
  source: string;
  message: string;
  details: any;
  user_id?: string;
  created_at: string;
}

interface MetricHistory {
  id: string;
  metric_name: string;
  metric_value: number;
  unit?: string;
  created_at: string;
}

interface UsePerformanceMonitoringReturn {
  metrics: PerformanceMetrics | null;
  alerts: SystemAlert[];
  logs: SystemLog[];
  metricHistory: MetricHistory[];
  loading: boolean;
  refreshMetrics: () => Promise<void>;
  resolveAlert: (alertId: string) => Promise<void>;
  getLogs: (level?: string, source?: string) => Promise<void>;
  getMetricHistory: (metricName: string, hours?: number) => Promise<void>;
}

export function usePerformanceMonitoring(): UsePerformanceMonitoringReturn {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [alerts, setAlerts] = useState<SystemAlert[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [metricHistory, setMetricHistory] = useState<MetricHistory[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshMetrics = useCallback(async () => {
    try {
      setLoading(true);
      
      // Get performance metrics
      const { data: metricsData, error: metricsError } = await supabase
        .rpc('get_system_performance_metrics');
      
      if (metricsError) {
        console.error('Error fetching metrics:', metricsError);
        toast.error('Error fetching performance metrics');
        return;
      }
      
      setMetrics(metricsData as unknown as PerformanceMetrics);
      
      // Get active alerts
      const { data: alertsData, error: alertsError } = await supabase
        .from('system_alerts')
        .select('*')
        .eq('is_resolved', false)
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (alertsError) {
        console.error('Error fetching alerts:', alertsError);
      } else {
        setAlerts((alertsData || []) as SystemAlert[]);
      }
      
    } catch (error) {
      console.error('Error in refreshMetrics:', error);
      toast.error('Error refreshing performance data');
    } finally {
      setLoading(false);
    }
  }, []);

  const resolveAlert = useCallback(async (alertId: string) => {
    try {
      const { error } = await supabase
        .from('system_alerts')
        .update({
          is_resolved: true,
          resolved_at: new Date().toISOString(),
          resolved_by: (await supabase.auth.getUser()).data.user?.id
        })
        .eq('id', alertId);
      
      if (error) {
        console.error('Error resolving alert:', error);
        toast.error('Error resolving alert');
        return;
      }
      
      setAlerts(prev => prev.filter(alert => alert.id !== alertId));
      toast.success('Alert resolved successfully');
      
    } catch (error) {
      console.error('Error in resolveAlert:', error);
      toast.error('Error resolving alert');
    }
  }, []);

  const getLogs = useCallback(async (level?: string, source?: string) => {
    try {
      let query = supabase
        .from('system_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      
      if (level) {
        query = query.eq('log_level', level);
      }
      
      if (source) {
        query = query.eq('source', source);
      }
      
      const { data, error } = await query;
      
      if (error) {
        console.error('Error fetching logs:', error);
        toast.error('Error fetching system logs');
        return;
      }
      
      setLogs((data || []) as SystemLog[]);
      
    } catch (error) {
      console.error('Error in getLogs:', error);
      toast.error('Error fetching logs');
    }
  }, []);

  const getMetricHistory = useCallback(async (metricName: string, hours: number = 24) => {
    try {
      const { data, error } = await supabase
        .from('system_metrics')
        .select('id, metric_name, metric_value, unit, created_at')
        .eq('metric_name', metricName)
        .gte('created_at', new Date(Date.now() - hours * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: true });
      
      if (error) {
        console.error('Error fetching metric history:', error);
        toast.error('Error fetching metric history');
        return;
      }
      
      setMetricHistory(data || []);
      
    } catch (error) {
      console.error('Error in getMetricHistory:', error);
      toast.error('Error fetching metric history');
    }
  }, []);

  useEffect(() => {
    refreshMetrics();
    getLogs();
    
    // Set up real-time subscriptions
    const alertsSubscription = supabase
      .channel('system_alerts_changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'system_alerts'
      }, () => {
        refreshMetrics(); // Refresh to get updated alerts
      })
      .subscribe();

    const logsSubscription = supabase
      .channel('system_logs_changes')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'system_logs'
      }, (payload) => {
        setLogs(prev => [payload.new as SystemLog, ...prev.slice(0, 99)]);
      })
      .subscribe();

    // Refresh metrics every 30 seconds
    const interval = setInterval(refreshMetrics, 30000);
    
    return () => {
      clearInterval(interval);
      supabase.removeChannel(alertsSubscription);
      supabase.removeChannel(logsSubscription);
    };
  }, [refreshMetrics, getLogs]);

  return {
    metrics,
    alerts,
    logs,
    metricHistory,
    loading,
    refreshMetrics,
    resolveAlert,
    getLogs,
    getMetricHistory
  };
}