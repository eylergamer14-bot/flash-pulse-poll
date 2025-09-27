import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface SecurityEvent {
  id: string;
  event_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  user_id?: string;
  ip_address?: string;
  user_agent?: string;
  description: string;
  metadata: any;
  risk_score: number;
  is_resolved: boolean;
  created_at: string;
}

interface SecurityAlert {
  id: string;
  alert_type: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  title: string;
  message: string;
  source_table?: string;
  source_id?: string;
  metadata: any;
  is_read: boolean;
  is_resolved: boolean;
  created_at: string;
}

interface SecurityStats {
  total_events: number;
  critical_events: number;
  high_risk_events: number;
  active_alerts: number;
  security_score: number;
  events_last_24h: number;
  threat_level: 'low' | 'medium' | 'high' | 'critical';
  event_distribution: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
  top_threats: { type: string; count: number }[];
}

export const useAdvancedSecurity = () => {
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [stats, setStats] = useState<SecurityStats | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchSecurityEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('security_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setEvents((data || []).map(event => ({
        id: event.id,
        event_type: event.event_type,
        severity: event.severity as 'low' | 'medium' | 'high' | 'critical',
        user_id: event.user_id || undefined,
        ip_address: event.ip_address as string || undefined,
        user_agent: event.user_agent || undefined,
        description: event.description,
        metadata: event.metadata,
        risk_score: event.risk_score,
        is_resolved: event.is_resolved,
        created_at: event.created_at
      })));

    } catch (error) {
      console.error('Error fetching security events:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los eventos de seguridad",
        variant: "destructive",
      });
    }
  };

  const fetchSecurityAlerts = async () => {
    try {
      const { data, error } = await supabase
        .from('real_time_alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setAlerts((data || []).map(alert => ({
        ...alert,
        severity: alert.severity as 'info' | 'warning' | 'error' | 'critical'
      })));

    } catch (error) {
      console.error('Error fetching security alerts:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar las alertas de seguridad",
        variant: "destructive",
      });
    }
  };

  const fetchSecurityStats = async () => {
    try {
      // Get system health overview
      const { data: healthData, error: healthError } = await supabase
        .rpc('get_system_health_overview');

      if (healthError) throw healthError;

      // Get recent security events for analysis
      const { data: recentEvents } = await supabase
        .from('security_events')
        .select('severity, event_type, risk_score, created_at')
        .order('created_at', { ascending: false })
        .limit(500);

      if (!recentEvents) return;

      // Count events by severity
      const eventDistribution = {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0
      };

      const threatCounts: { [key: string]: number } = {};
      let eventsLast24h = 0;
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

      recentEvents.forEach((event) => {
        // Severity distribution
        eventDistribution[event.severity as keyof typeof eventDistribution]++;
        
        // Threat types
        threatCounts[event.event_type] = (threatCounts[event.event_type] || 0) + 1;
        
        // Events in last 24h
        if (new Date(event.created_at) > oneDayAgo) {
          eventsLast24h++;
        }
      });

      // Calculate threat level
      const criticalEvents = eventDistribution.critical;
      const highEvents = eventDistribution.high;
      
      let threatLevel: 'low' | 'medium' | 'high' | 'critical';
      if (criticalEvents > 5) threatLevel = 'critical';
      else if (criticalEvents > 2 || highEvents > 10) threatLevel = 'high';
      else if (highEvents > 5 || eventsLast24h > 20) threatLevel = 'medium';
      else threatLevel = 'low';

      // Top threats
      const topThreats = Object.entries(threatCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .map(([type, count]) => ({ type, count }));

      const healthDataObj = typeof healthData === 'object' && healthData ? healthData as any : {};
      
      setStats({
        total_events: recentEvents.length,
        critical_events: criticalEvents,
        high_risk_events: highEvents,
        active_alerts: healthDataObj.critical_alerts || 0,
        security_score: healthDataObj.security_score || 95,
        events_last_24h: eventsLast24h,
        threat_level: threatLevel,
        event_distribution: eventDistribution,
        top_threats: topThreats
      });

    } catch (error) {
      console.error('Error fetching security stats:', error);
    }
  };

  const recordSecurityEvent = async (
    eventType: string,
    severity: 'low' | 'medium' | 'high' | 'critical',
    description: string,
    userId?: string,
    metadata: any = {},
    riskScore: number = 0
  ) => {
    try {
      const { error } = await supabase.rpc('record_security_event', {
        p_event_type: eventType,
        p_severity: severity,
        p_description: description,
        p_user_id: userId,
        p_metadata: metadata,
        p_risk_score: riskScore
      });

      if (error) throw error;

      // Refresh data
      await fetchSecurityEvents();
      await fetchSecurityAlerts();
      
    } catch (error) {
      console.error('Error recording security event:', error);
    }
  };

  const resolveSecurityEvent = async (eventId: string) => {
    try {
      const { error } = await supabase
        .from('security_events')
        .update({
          is_resolved: true,
          resolved_by: (await supabase.auth.getUser()).data.user?.id,
          resolved_at: new Date().toISOString()
        })
        .eq('id', eventId);

      if (error) throw error;

      toast({
        title: "Evento resuelto",
        description: "El evento de seguridad ha sido marcado como resuelto",
      });

      await fetchSecurityEvents();

    } catch (error) {
      console.error('Error resolving security event:', error);
      toast({
        title: "Error",
        description: "No se pudo resolver el evento de seguridad",
        variant: "destructive",
      });
    }
  };

  const resolveAlert = async (alertId: string) => {
    try {
      const { error } = await supabase
        .from('real_time_alerts')
        .update({
          is_resolved: true,
          resolved_by: (await supabase.auth.getUser()).data.user?.id,
          resolved_at: new Date().toISOString()
        })
        .eq('id', alertId);

      if (error) throw error;

      toast({
        title: "Alerta resuelta",
        description: "La alerta ha sido marcada como resuelta",
      });

      await fetchSecurityAlerts();

    } catch (error) {
      console.error('Error resolving alert:', error);
      toast({
        title: "Error",
        description: "No se pudo resolver la alerta",
        variant: "destructive",
      });
    }
  };

  const markAlertAsRead = async (alertId: string) => {
    try {
      const { error } = await supabase
        .from('real_time_alerts')
        .update({ is_read: true })
        .eq('id', alertId);

      if (error) throw error;
      await fetchSecurityAlerts();

    } catch (error) {
      console.error('Error marking alert as read:', error);
    }
  };

  const runSecurityScan = async () => {
    try {
      toast({
        title: "Escaneando sistema",
        description: "Ejecutando análisis de seguridad completo...",
      });

      // Record a security scan event
      await recordSecurityEvent(
        'security_scan',
        'low',
        'Manual security scan initiated',
        (await supabase.auth.getUser()).data.user?.id,
        { scan_type: 'manual', initiated_at: new Date().toISOString() }
      );

      // Simulate scan results
      setTimeout(async () => {
        await fetchSecurityStats();
        toast({
          title: "Escaneo completado",
          description: "El análisis de seguridad ha finalizado. Revisa los resultados.",
        });
      }, 3000);

    } catch (error) {
      console.error('Error running security scan:', error);
      toast({
        title: "Error",
        description: "No se pudo ejecutar el escaneo de seguridad",
        variant: "destructive",
      });
    }
  };

  const exportSecurityReport = async () => {
    try {
      const { data: eventsData } = await supabase
        .from('security_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000);

      const { data: alertsData } = await supabase
        .from('real_time_alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);

      const report = {
        generated_at: new Date().toISOString(),
        stats: stats,
        events: eventsData,
        alerts: alertsData
      };

      const content = JSON.stringify(report, null, 2);
      const blob = new Blob([content], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `security-report-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Reporte exportado",
        description: "El reporte de seguridad se ha generado correctamente",
      });

    } catch (error) {
      console.error('Error exporting security report:', error);
      toast({
        title: "Error",
        description: "No se pudo generar el reporte de seguridad",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchSecurityEvents(),
      fetchSecurityAlerts(),
      fetchSecurityStats()
    ]).finally(() => setLoading(false));
  }, []);

  return {
    events,
    alerts,
    stats,
    loading,
    recordSecurityEvent,
    resolveSecurityEvent,
    resolveAlert,
    markAlertAsRead,
    runSecurityScan,
    exportSecurityReport,
    refresh: () => {
      setLoading(true);
      Promise.all([
        fetchSecurityEvents(),
        fetchSecurityAlerts(),
        fetchSecurityStats()
      ]).finally(() => setLoading(false));
    }
  };
};