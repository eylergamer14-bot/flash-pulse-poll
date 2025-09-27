import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface LogEntry {
  id: string;
  log_level: 'debug' | 'info' | 'warn' | 'error' | 'critical';
  source: string;
  message: string;
  details: any;
  user_id?: string;
  session_id?: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

interface LogFilters {
  log_level?: string;
  source?: string;
  user_id?: string;
  date_from?: string;
  date_to?: string;
  search_term?: string;
}

interface LogStats {
  total_logs: number;
  error_count: number;
  warning_count: number;
  critical_count: number;
  unique_sources: number;
  logs_last_hour: number;
  error_rate: number;
  level_distribution: {
    debug: number;
    info: number;
    warn: number;
    error: number;
    critical: number;
  };
  source_distribution: { [key: string]: number };
}

export const useAdvancedLogs = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [stats, setStats] = useState<LogStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<LogFilters>({});
  const { toast } = useToast();

  const fetchLogs = async (currentFilters?: LogFilters) => {
    try {
      setLoading(true);
      let query = supabase
        .from('system_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      // Apply filters
      const filtersToUse = currentFilters || filters;
      if (filtersToUse.log_level && filtersToUse.log_level !== 'all') {
        query = query.eq('log_level', filtersToUse.log_level);
      }
      if (filtersToUse.source && filtersToUse.source !== 'all') {
        query = query.eq('source', filtersToUse.source);
      }
      if (filtersToUse.user_id) {
        query = query.eq('user_id', filtersToUse.user_id);
      }
      if (filtersToUse.date_from) {
        query = query.gte('created_at', filtersToUse.date_from);
      }
      if (filtersToUse.date_to) {
        query = query.lte('created_at', filtersToUse.date_to);
      }
      if (filtersToUse.search_term) {
        query = query.ilike('message', `%${filtersToUse.search_term}%`);
      }

      const { data, error } = await query;

      if (error) throw error;
      setLogs((data || []).map(log => ({
        id: log.id,
        log_level: log.log_level as 'debug' | 'info' | 'warn' | 'error' | 'critical',
        source: log.source,
        message: log.message,
        details: log.details,
        user_id: log.user_id || undefined,
        session_id: log.session_id || undefined,
        ip_address: log.ip_address as string || undefined,
        user_agent: log.user_agent || undefined,
        created_at: log.created_at
      })));

    } catch (error) {
      console.error('Error fetching logs:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los logs del sistema",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchLogStats = async () => {
    try {
      // Get recent logs for analysis (last 1000 entries)
      const { data: recentLogs } = await supabase
        .from('system_logs')
        .select('log_level, source, created_at')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (!recentLogs) return;

      // Count by level
      const levelDistribution = {
        debug: 0,
        info: 0,
        warn: 0,
        error: 0,
        critical: 0
      };

      const sourceDistribution: { [key: string]: number } = {};
      let errorCount = 0;
      let warningCount = 0;
      let criticalCount = 0;
      let logsLastHour = 0;

      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

      recentLogs.forEach((log) => {
        // Level distribution
        levelDistribution[log.log_level as keyof typeof levelDistribution]++;
        
        // Source distribution
        sourceDistribution[log.source] = (sourceDistribution[log.source] || 0) + 1;
        
        // Error counts
        if (log.log_level === 'error') errorCount++;
        if (log.log_level === 'warn') warningCount++;
        if (log.log_level === 'critical') criticalCount++;
        
        // Logs in last hour
        if (new Date(log.created_at) > oneHourAgo) {
          logsLastHour++;
        }
      });

      const totalLogs = recentLogs.length;
      const errorRate = totalLogs > 0 ? (errorCount + criticalCount) / totalLogs * 100 : 0;
      const uniqueSources = Object.keys(sourceDistribution).length;

      setStats({
        total_logs: totalLogs,
        error_count: errorCount,
        warning_count: warningCount,
        critical_count: criticalCount,
        unique_sources: uniqueSources,
        logs_last_hour: logsLastHour,
        error_rate: Number(errorRate.toFixed(2)),
        level_distribution: levelDistribution,
        source_distribution: sourceDistribution
      });

    } catch (error) {
      console.error('Error fetching log stats:', error);
    }
  };

  const logSystemEvent = async (
    level: 'debug' | 'info' | 'warn' | 'error' | 'critical',
    source: string,
    message: string,
    details?: any,
    userId?: string
  ) => {
    try {
      const { error } = await supabase.rpc('log_system_event', {
        p_log_level: level,
        p_source: source,
        p_message: message,
        p_details: details || {},
        p_user_id: userId
      });

      if (error) throw error;

      // Refresh logs after logging
      await fetchLogs();
      
    } catch (error) {
      console.error('Error logging system event:', error);
    }
  };

  const exportLogs = async (format: 'csv' | 'json' = 'csv') => {
    try {
      const { data, error } = await supabase
        .from('system_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10000);

      if (error) throw error;

      let content: string;
      let filename: string;
      let mimeType: string;

      if (format === 'json') {
        content = JSON.stringify(data, null, 2);
        filename = `system-logs-${new Date().toISOString().split('T')[0]}.json`;
        mimeType = 'application/json';
      } else {
        content = [
          ['Timestamp', 'Level', 'Source', 'Message', 'User ID', 'IP Address', 'Details'].join(','),
          ...(data || []).map(log => [
            log.created_at,
            log.log_level,
            log.source,
            `"${log.message.replace(/"/g, '""')}"`,
            log.user_id || '',
            log.ip_address || '',
            `"${JSON.stringify(log.details || {}).replace(/"/g, '""')}"`
          ].join(','))
        ].join('\n');
        filename = `system-logs-${new Date().toISOString().split('T')[0]}.csv`;
        mimeType = 'text/csv';
      }

      const blob = new Blob([content], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Exportación completada",
        description: `Los logs se han exportado en formato ${format.toUpperCase()}`,
      });

    } catch (error) {
      console.error('Error exporting logs:', error);
      toast({
        title: "Error",
        description: "No se pudieron exportar los logs",
        variant: "destructive",
      });
    }
  };

  const clearOldLogs = async (daysOld: number = 30) => {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      const { error } = await supabase
        .from('system_logs')
        .delete()
        .lt('created_at', cutoffDate.toISOString());

      if (error) throw error;

      toast({
        title: "Logs eliminados",
        description: `Se eliminaron los logs anteriores a ${daysOld} días`,
      });

      await fetchLogs();
      await fetchLogStats();

    } catch (error) {
      console.error('Error clearing old logs:', error);
      toast({
        title: "Error",
        description: "No se pudieron eliminar los logs antiguos",
        variant: "destructive",
      });
    }
  };

  const applyFilters = async (newFilters: LogFilters) => {
    setFilters(newFilters);
    await fetchLogs(newFilters);
  };

  useEffect(() => {
    fetchLogs();
    fetchLogStats();
  }, []);

  return {
    logs,
    stats,
    loading,
    filters,
    fetchLogs,
    logSystemEvent,
    exportLogs,
    clearOldLogs,
    applyFilters,
    refreshStats: fetchLogStats
  };
};