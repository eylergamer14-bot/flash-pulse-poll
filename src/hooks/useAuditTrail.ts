import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface AuditEntry {
  id: string;
  admin_user_id: string;
  action_type: string;
  target_resource: string;
  target_id?: string;
  old_values: any;
  new_values: any;
  risk_assessment: 'low' | 'medium' | 'high' | 'critical';
  additional_context: any;
  created_at: string;
}

interface AuditFilters {
  action_type?: string;
  target_resource?: string;
  risk_assessment?: string;
  date_from?: string;
  date_to?: string;
  admin_user_id?: string;
}

interface AuditStats {
  total_actions: number;
  high_risk_actions: number;
  unique_admins: number;
  actions_last_24h: number;
  most_common_action: string;
  risk_distribution: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
}

export const useAuditTrail = () => {
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [stats, setStats] = useState<AuditStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AuditFilters>({});
  const { toast } = useToast();

  const fetchAuditEntries = async (currentFilters?: AuditFilters) => {
    try {
      setLoading(true);
      let query = supabase
        .from('audit_trail')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      // Apply filters
      const filtersToUse = currentFilters || filters;
      if (filtersToUse.action_type && filtersToUse.action_type !== 'all') {
        query = query.eq('action_type', filtersToUse.action_type);
      }
      if (filtersToUse.target_resource && filtersToUse.target_resource !== 'all') {
        query = query.eq('target_resource', filtersToUse.target_resource);
      }
      if (filtersToUse.risk_assessment && filtersToUse.risk_assessment !== 'all') {
        query = query.eq('risk_assessment', filtersToUse.risk_assessment);
      }
      if (filtersToUse.date_from) {
        query = query.gte('created_at', filtersToUse.date_from);
      }
      if (filtersToUse.date_to) {
        query = query.lte('created_at', filtersToUse.date_to);
      }

      const { data, error } = await query;

      if (error) throw error;
      setAuditEntries((data || []).map(entry => ({
        ...entry,
        risk_assessment: entry.risk_assessment as 'low' | 'medium' | 'high' | 'critical'
      })));

    } catch (error) {
      console.error('Error fetching audit entries:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los registros de auditoría",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditStats = async () => {
    try {
      // Get total counts
      const { count: totalCount } = await supabase
        .from('audit_trail')
        .select('*', { count: 'exact', head: true });

      // Get high risk count
      const { count: highRiskCount } = await supabase
        .from('audit_trail')
        .select('*', { count: 'exact', head: true })
        .in('risk_assessment', ['high', 'critical']);

      // Get actions last 24h
      const { count: last24hCount } = await supabase
        .from('audit_trail')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

      // Get risk distribution
      const { data: riskData } = await supabase
        .from('audit_trail')
        .select('risk_assessment')
        .order('created_at', { ascending: false })
        .limit(500);

      const riskDistribution = {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0
      };

      riskData?.forEach((entry) => {
        riskDistribution[entry.risk_assessment as keyof typeof riskDistribution]++;
      });

      // Get most common action
      const { data: actionData } = await supabase
        .from('audit_trail')
        .select('action_type')
        .limit(100);

      const actionCounts: { [key: string]: number } = {};
      actionData?.forEach((entry) => {
        actionCounts[entry.action_type] = (actionCounts[entry.action_type] || 0) + 1;
      });

      const mostCommonAction = Object.entries(actionCounts)
        .sort(([,a], [,b]) => b - a)[0]?.[0] || 'N/A';

      // Get unique admins
      const { data: adminData } = await supabase
        .from('audit_trail')
        .select('admin_user_id')
        .limit(1000);

      const uniqueAdmins = new Set(adminData?.map(entry => entry.admin_user_id)).size;

      setStats({
        total_actions: totalCount || 0,
        high_risk_actions: highRiskCount || 0,
        unique_admins: uniqueAdmins,
        actions_last_24h: last24hCount || 0,
        most_common_action: mostCommonAction,
        risk_distribution: riskDistribution
      });

    } catch (error) {
      console.error('Error fetching audit stats:', error);
    }
  };

  const logAdminAction = async (
    actionType: string,
    targetResource: string,
    targetId?: string,
    oldValues?: any,
    newValues?: any,
    additionalContext?: any,
    riskAssessment: 'low' | 'medium' | 'high' | 'critical' = 'low'
  ) => {
    try {
      const { error } = await supabase.rpc('log_audit_action', {
        p_admin_user_id: (await supabase.auth.getUser()).data.user?.id,
        p_action_type: actionType,
        p_target_resource: targetResource,
        p_target_id: targetId,
        p_old_values: oldValues || {},
        p_new_values: newValues || {},
        p_additional_context: additionalContext || {}
      });

      if (error) throw error;

      // Refresh audit entries after logging
      await fetchAuditEntries();
      
    } catch (error) {
      console.error('Error logging admin action:', error);
    }
  };

  const exportAuditData = async () => {
    try {
      const { data, error } = await supabase
        .from('audit_trail')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5000);

      if (error) throw error;

      const csvContent = [
        ['Timestamp', 'Admin User', 'Action', 'Resource', 'Target ID', 'Risk Level', 'Context'].join(','),
        ...(data || []).map(entry => [
          entry.created_at,
          entry.admin_user_id,
          entry.action_type,
          entry.target_resource,
          entry.target_id || '',
          entry.risk_assessment,
          JSON.stringify(entry.additional_context || {})
        ].join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-trail-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Exportación completada",
        description: "Los datos de auditoría se han exportado correctamente",
      });

    } catch (error) {
      console.error('Error exporting audit data:', error);
      toast({
        title: "Error",
        description: "No se pudo exportar los datos de auditoría",
        variant: "destructive",
      });
    }
  };

  const applyFilters = async (newFilters: AuditFilters) => {
    setFilters(newFilters);
    await fetchAuditEntries(newFilters);
  };

  useEffect(() => {
    fetchAuditEntries();
    fetchAuditStats();
  }, []);

  return {
    auditEntries,
    stats,
    loading,
    filters,
    fetchAuditEntries,
    logAdminAction,
    exportAuditData,
    applyFilters,
    refreshStats: fetchAuditStats
  };
};