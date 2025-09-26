import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface SystemBackup {
  id: string;
  backup_type: 'manual' | 'automatic' | 'scheduled';
  backup_scope: 'full' | 'users' | 'polls' | 'analytics' | 'configuration';
  file_size_bytes?: number;
  records_count?: number;
  backup_path?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'expired';
  error_message?: string;
  initiated_by?: string;
  scheduled_for?: string;
  started_at?: string;
  completed_at?: string;
  expires_at?: string;
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

interface BackupSchedule {
  id: string;
  name: string;
  description?: string;
  backup_scope: 'full' | 'users' | 'polls' | 'analytics' | 'configuration';
  cron_expression: string;
  is_active: boolean;
  retention_days: number;
  last_run_at?: string;
  next_run_at?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface BackupStatistics {
  total_backups: number;
  successful_backups: number;
  failed_backups: number;
  pending_backups: number;
  success_rate: number;
  last_successful_backup?: string;
  total_backup_size_mb: number;
  generated_at: string;
}

interface UseBackupsReturn {
  backups: SystemBackup[];
  schedules: BackupSchedule[];
  statistics: BackupStatistics | null;
  loading: boolean;
  refreshBackups: () => Promise<void>;
  initiateBackup: (type: string, scope: string, scheduledFor?: string) => Promise<void>;
  createSchedule: (schedule: Partial<BackupSchedule>) => Promise<void>;
  updateSchedule: (id: string, updates: Partial<BackupSchedule>) => Promise<void>;
  deleteSchedule: (id: string) => Promise<void>;
  exportComplianceData: (type: string, dateFrom?: string, dateTo?: string) => Promise<void>;
}

export const useBackups = (): UseBackupsReturn => {
  const [backups, setBackups] = useState<SystemBackup[]>([]);
  const [schedules, setSchedules] = useState<BackupSchedule[]>([]);
  const [statistics, setStatistics] = useState<BackupStatistics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchBackups = async () => {
    try {
      const { data, error } = await supabase
        .from('system_backups')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBackups((data as SystemBackup[]) || []);
    } catch (error) {
      console.error('Error fetching backups:', error);
      toast.error('Error al cargar los backups');
    }
  };

  const fetchSchedules = async () => {
    try {
      const { data, error } = await supabase
        .from('backup_schedules')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSchedules((data as BackupSchedule[]) || []);
    } catch (error) {
      console.error('Error fetching backup schedules:', error);
      toast.error('Error al cargar las programaciones');
    }
  };

  const fetchStatistics = async () => {
    try {
      const { data, error } = await supabase
        .rpc('get_backup_statistics');

      if (error) throw error;
      setStatistics(data ? data as unknown as BackupStatistics : null);
    } catch (error) {
      console.error('Error fetching backup statistics:', error);
      toast.error('Error al cargar las estadísticas');
    }
  };

  const refreshBackups = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchBackups(),
        fetchSchedules(),
        fetchStatistics()
      ]);
    } finally {
      setLoading(false);
    }
  };

  const initiateBackup = async (type: string, scope: string, scheduledFor?: string) => {
    try {
      const { data, error } = await supabase
        .rpc('initiate_backup', {
          p_backup_type: type,
          p_backup_scope: scope,
          p_scheduled_for: scheduledFor
        });

      if (error) throw error;
      
      toast.success('Backup iniciado correctamente');
      await refreshBackups();
    } catch (error) {
      console.error('Error initiating backup:', error);
      toast.error('Error al iniciar el backup');
    }
  };

  const createSchedule = async (schedule: Partial<BackupSchedule>) => {
    try {
      const user = await supabase.auth.getUser();
      const { error } = await supabase
        .from('backup_schedules')
        .insert([{
          name: schedule.name || '',
          description: schedule.description,
          backup_scope: schedule.backup_scope || 'full',
          cron_expression: schedule.cron_expression || '0 2 * * *',
          is_active: schedule.is_active ?? true,
          retention_days: schedule.retention_days || 30,
          created_by: user.data.user?.id || ''
        }]);

      if (error) throw error;
      
      toast.success('Programación creada correctamente');
      await fetchSchedules();
    } catch (error) {
      console.error('Error creating backup schedule:', error);
      toast.error('Error al crear la programación');
    }
  };

  const updateSchedule = async (id: string, updates: Partial<BackupSchedule>) => {
    try {
      const { error } = await supabase
        .from('backup_schedules')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      
      toast.success('Programación actualizada correctamente');
      await fetchSchedules();
    } catch (error) {
      console.error('Error updating backup schedule:', error);
      toast.error('Error al actualizar la programación');
    }
  };

  const deleteSchedule = async (id: string) => {
    try {
      const { error } = await supabase
        .from('backup_schedules')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast.success('Programación eliminada correctamente');
      await fetchSchedules();
    } catch (error) {
      console.error('Error deleting backup schedule:', error);
      toast.error('Error al eliminar la programación');
    }
  };

  const exportComplianceData = async (type: string, dateFrom?: string, dateTo?: string) => {
    try {
      const { data, error } = await supabase
        .rpc('export_compliance_data', {
          p_export_type: type,
          p_date_from: dateFrom,
          p_date_to: dateTo
        });

      if (error) throw error;

      // Create and download file
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${type}_export_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success('Datos exportados correctamente');
    } catch (error) {
      console.error('Error exporting compliance data:', error);
      toast.error('Error al exportar los datos');
    }
  };

  useEffect(() => {
    refreshBackups();

    // Subscribe to real-time updates
    const backupsChannel = supabase
      .channel('backup-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'system_backups'
        },
        () => {
          fetchBackups();
          fetchStatistics();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'backup_schedules'
        },
        () => {
          fetchSchedules();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(backupsChannel);
    };
  }, []);

  return {
    backups,
    schedules,
    statistics,
    loading,
    refreshBackups,
    initiateBackup,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    exportComplianceData
  };
};