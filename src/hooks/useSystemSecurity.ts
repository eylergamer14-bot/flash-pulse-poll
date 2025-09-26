import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface SecurityMetrics {
  activeAlerts: number;
  securityScore: number;
  uptime: number;
  threatLevel: 'low' | 'medium' | 'high';
  recentEvents: any[];
  suspiciousActivity: number;
}

interface UseSystemSecurityReturn {
  metrics: SecurityMetrics;
  loading: boolean;
  exportSecurityLogs: () => Promise<void>;
  runSecurityScan: () => Promise<void>;
  refreshMetrics: () => Promise<void>;
}

export const useSystemSecurity = (): UseSystemSecurityReturn => {
  const [metrics, setMetrics] = useState<SecurityMetrics>({
    activeAlerts: 0,
    securityScore: 95,
    uptime: 99.9,
    threatLevel: 'low',
    recentEvents: [],
    suspiciousActivity: 0
  });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchSecurityMetrics = async () => {
    try {
      setLoading(true);

      // Get recent security events from admin_access_log
      const { data: recentEvents, error: eventsError } = await supabase
        .from('admin_access_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (eventsError) throw eventsError;

      // Count suspicious activity (failed logins, ban actions, etc.)
      const { count: suspiciousCount, error: suspiciousError } = await supabase
        .from('admin_access_log')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        .in('action', ['user_banned', 'failed_login_attempt', 'suspicious_activity']);

      if (suspiciousError) throw suspiciousError;

      // Count active alerts (reports with high severity)
      const { count: alertsCount, error: alertsError } = await supabase
        .from('content_reports')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending')
        .in('report_reason', ['spam', 'harassment', 'hate_speech']);

      if (alertsError) throw alertsError;

      // Calculate threat level based on metrics
      const getThreatLevel = (alerts: number, suspicious: number): 'low' | 'medium' | 'high' => {
        if (alerts > 10 || suspicious > 20) return 'high';
        if (alerts > 5 || suspicious > 10) return 'medium';
        return 'low';
      };

      // Calculate security score (higher is better)
      const calculateSecurityScore = (alerts: number, suspicious: number): number => {
        let score = 100;
        score -= Math.min(alerts * 2, 30); // Max 30 points deduction for alerts
        score -= Math.min(suspicious * 1, 20); // Max 20 points deduction for suspicious activity
        return Math.max(score, 0);
      };

      const alertsTotal = alertsCount || 0;
      const suspiciousTotal = suspiciousCount || 0;

      setMetrics({
        activeAlerts: alertsTotal,
        securityScore: calculateSecurityScore(alertsTotal, suspiciousTotal),
        uptime: 99.9, // This would come from system monitoring
        threatLevel: getThreatLevel(alertsTotal, suspiciousTotal),
        recentEvents: recentEvents || [],
        suspiciousActivity: suspiciousTotal
      });

    } catch (error) {
      console.error('Error fetching security metrics:', error);
      toast({
        title: "Error",
        description: "Failed to load security metrics",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const exportSecurityLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('admin_access_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (error) throw error;

      // Convert to CSV
      const csvContent = [
        ['Timestamp', 'User ID', 'Action', 'Resource', 'Details'].join(','),
        ...data.map(log => [
          log.created_at,
          log.user_id,
          log.action,
          log.resource,
          JSON.stringify(log.details || {})
        ].join(','))
      ].join('\n');

      // Download CSV
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `security-logs-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Success",
        description: "Security logs exported successfully",
      });
    } catch (error) {
      console.error('Error exporting logs:', error);
      toast({
        title: "Error",
        description: "Failed to export security logs",
        variant: "destructive",
      });
    }
  };

  const runSecurityScan = async () => {
    try {
      toast({
        title: "Security Scan Started",
        description: "Running comprehensive security scan...",
      });

      // Call the security scan function if it exists
      const { data, error } = await supabase.rpc('run_security_scan');

      if (error) throw error;

      // Refresh metrics after scan
      await fetchSecurityMetrics();

      toast({
        title: "Security Scan Complete",
        description: `Scan completed. Risk level: ${typeof data === 'object' && data && 'risk_level' in data ? data.risk_level : 'unknown'}`,
      });
    } catch (error) {
      console.error('Error running security scan:', error);
      toast({
        title: "Error",
        description: "Failed to run security scan",
        variant: "destructive",
      });
    }
  };

  const refreshMetrics = async () => {
    await fetchSecurityMetrics();
  };

  useEffect(() => {
    fetchSecurityMetrics();
  }, []);

  return {
    metrics,
    loading,
    exportSecurityLogs,
    runSecurityScan,
    refreshMetrics
  };
};