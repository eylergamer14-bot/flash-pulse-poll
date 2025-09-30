import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface ModerationStats {
  pendingReports: number;
  bannedUsers: number;
  suspiciousActivity: number;
}

interface SuspiciousActivity {
  id: string;
  user_id?: string;
  event_type: string;
  description: string;
  created_at: string;
  severity: 'info' | 'warning' | 'high' | 'critical';
}

export const useModerationData = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<ModerationStats>({
    pendingReports: 0,
    bannedUsers: 0,
    suspiciousActivity: 0
  });
  const [activities, setActivities] = useState<SuspiciousActivity[]>([]);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchModerationStats = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Obtener reportes pendientes
      const { count: reportsCount } = await supabase
        .from('content_reports')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      // Obtener usuarios baneados
      const { count: bannedCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('is_banned', true);

      // Obtener actividades sospechosas recientes de security_events
      const { data: suspiciousData, count: suspiciousCount } = await supabase
        .from('security_events')
        .select('*', { count: 'exact' })
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(10);

      setStats({
        pendingReports: reportsCount || 0,
        bannedUsers: bannedCount || 0,
        suspiciousActivity: suspiciousCount || 0
      });

      // Transformar los datos para que coincidan con la interfaz
      const transformedActivities = suspiciousData?.map(log => ({
        id: log.id,
        user_id: log.user_id,
        event_type: log.event_type,
        description: log.description,
        created_at: log.created_at,
        severity: log.severity as 'info' | 'warning' | 'high' | 'critical'
      })) || [];

      setActivities(transformedActivities);
    } catch (error) {
      console.error('Error fetching moderation stats:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar las estadísticas de moderación",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleModerationAction = async (action: string, payload?: any) => {
    if (!user) return false;

    try {
      switch (action) {
        case 'review_reports':
          // Navegar a la pestaña de reportes
          return true;

        case 'export_logs':
          // Exportar logs de moderación
          const { data } = await supabase
            .from('admin_access_log')
            .select('*')
            .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
            .order('created_at', { ascending: false });

          if (data) {
            const csv = generateCSVFromLogs(data);
            downloadCSV(csv, 'moderation_logs.csv');
            toast({
              title: "Éxito",
              description: "Logs exportados exitosamente"
            });
          }
          return true;

        case 'ban_bulk_temporary':
          // Ban temporal en masa (implementar según necesidades)
          if (payload?.userIds) {
            for (const userId of payload.userIds) {
              await supabase.rpc('ban_user', {
                target_user_id: userId,
                ban_duration: 'temporary'
              });
            }
            toast({
              title: "Éxito",
              description: `${payload.userIds.length} usuarios baneados temporalmente`
            });
          }
          return true;

        default:
          return false;
      }
    } catch (error) {
      console.error('Error performing moderation action:', error);
      toast({
        title: "Error",
        description: "No se pudo ejecutar la acción de moderación",
        variant: "destructive"
      });
      return false;
    }
  };

  const generateCSVFromLogs = (logs: any[]) => {
    const headers = ['Fecha', 'Usuario', 'Acción', 'Recurso', 'Detalles'];
    const rows = logs.map(log => [
      new Date(log.created_at).toLocaleString(),
      log.user_id || 'Sistema',
      log.action || '',
      log.resource || '',
      JSON.stringify(log.details || {})
    ]);

    return [headers, ...rows].map(row => 
      row.map(cell => `"${cell}"`).join(',')
    ).join('\n');
  };

  const downloadCSV = (csv: string, filename: string) => {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    fetchModerationStats();
  }, [user]);

  return {
    stats,
    activities,
    loading,
    fetchModerationStats,
    handleModerationAction
  };
};