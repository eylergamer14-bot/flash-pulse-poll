import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface AdminNotification {
  id: string;
  admin_user_id: string;
  notification_type: string;
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  is_read: boolean;
  metadata: any;
  created_at: string;
  read_at?: string | null;
  expires_at?: string | null;
}

export interface AdminNotificationStats {
  total: number;
  unread: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  today: number;
  this_week: number;
}

export const useAdminNotifications = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [stats, setStats] = useState<AdminNotificationStats>({
    total: 0,
    unread: 0,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    today: 0,
    this_week: 0
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch notifications
  const fetchNotifications = useCallback(async (limit = 50) => {
    if (!profile?.is_admin) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const { data, error: fetchError } = await supabase
        .from('admin_notifications')
        .select('*')
        .eq('admin_user_id', profile.user_id)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (fetchError) throw fetchError;
      
      setNotifications((data || []).map(notification => ({
        ...notification,
        priority: notification.priority as AdminNotification['priority']
      })));
    } catch (err) {
      console.error('Error fetching admin notifications:', err);
      setError('No se pudieron cargar las notificaciones');
    } finally {
      setIsLoading(false);
    }
  }, [profile]);

  // Fetch notification stats
  const fetchStats = useCallback(async () => {
    if (!profile?.is_admin) return;
    
    try {
      const { data, error: statsError } = await supabase
        .rpc('get_admin_notification_stats');

      if (statsError) throw statsError;
      
      if (data && typeof data === 'object' && !('error' in data)) {
        setStats(data as unknown as AdminNotificationStats);
      }
    } catch (err) {
      console.error('Error fetching notification stats:', err);
    }
  }, [profile]);

  // Mark notification as read
  const markAsRead = useCallback(async (notificationId: string) => {
    if (!profile?.is_admin) return;

    try {
      const { data, error } = await supabase
        .rpc('mark_admin_notification_read', {
          p_notification_id: notificationId
        });

      if (error) throw error;

      if (data) {
        setNotifications(prev =>
          prev.map(n =>
            n.id === notificationId 
              ? { ...n, is_read: true, read_at: new Date().toISOString() } 
              : n
          )
        );
        
        // Update stats
        setStats(prev => ({
          ...prev,
          unread: Math.max(0, prev.unread - 1)
        }));

        toast({
          title: "Notificación marcada como leída",
          description: "La notificación ha sido marcada como leída exitosamente."
        });
      }
    } catch (err) {
      console.error('Error marking notification as read:', err);
      toast({
        title: "Error",
        description: "No se pudo marcar la notificación como leída",
        variant: "destructive"
      });
    }
  }, [profile, toast]);

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    if (!profile?.is_admin) return;

    try {
      const { data, error } = await supabase
        .rpc('mark_all_admin_notifications_read');

      if (error) throw error;

      const updatedCount = data || 0;
      
      setNotifications(prev =>
        prev.map(n => ({ ...n, is_read: true, read_at: new Date().toISOString() }))
      );
      
      setStats(prev => ({
        ...prev,
        unread: 0,
        critical: 0,
        high: 0,
        medium: 0,
        low: 0
      }));

      toast({
        title: "Todas las notificaciones marcadas como leídas",
        description: `Se marcaron ${updatedCount} notificaciones como leídas.`
      });
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
      toast({
        title: "Error",
        description: "No se pudieron marcar todas las notificaciones como leídas",
        variant: "destructive"
      });
    }
  }, [profile, toast]);

  // Delete notification
  const deleteNotification = useCallback(async (notificationId: string) => {
    if (!profile?.is_admin) return;

    try {
      const { error } = await supabase
        .from('admin_notifications')
        .delete()
        .eq('id', notificationId)
        .eq('admin_user_id', profile.user_id);

      if (error) throw error;

      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      
      toast({
        title: "Notificación eliminada",
        description: "La notificación ha sido eliminada exitosamente."
      });
    } catch (err) {
      console.error('Error deleting notification:', err);
      toast({
        title: "Error",
        description: "No se pudo eliminar la notificación",
        variant: "destructive"
      });
    }
  }, [profile, toast]);

  // Get notifications by priority
  const getNotificationsByPriority = useCallback((priority: AdminNotification['priority']) => {
    return notifications.filter(n => n.priority === priority);
  }, [notifications]);

  // Get unread notifications
  const getUnreadNotifications = useCallback(() => {
    return notifications.filter(n => !n.is_read);
  }, [notifications]);

  // Get recent notifications (last 24 hours)
  const getRecentNotifications = useCallback(() => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    return notifications.filter(n => new Date(n.created_at) > yesterday);
  }, [notifications]);

  // Real-time subscription
  useEffect(() => {
    if (!profile?.is_admin) {
      setNotifications([]);
      setStats({
        total: 0,
        unread: 0,
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        today: 0,
        this_week: 0
      });
      return;
    }

    fetchNotifications();
    fetchStats();

    const channel = supabase
      .channel('admin_notifications_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'admin_notifications',
          filter: `admin_user_id=eq.${profile.user_id}`,
        },
        (payload) => {
          const newNotification = payload.new as AdminNotification;
          setNotifications(prev => [newNotification, ...prev]);
          
          // Update stats
          setStats(prev => ({
            ...prev,
            total: prev.total + 1,
            unread: prev.unread + 1,
            [newNotification.priority]: prev[newNotification.priority] + 1
          }));

          // Show toast for critical/high priority notifications
          if (newNotification.priority === 'critical' || newNotification.priority === 'high') {
            toast({
              title: newNotification.title,
              description: newNotification.message,
              variant: newNotification.priority === 'critical' ? 'destructive' : 'default'
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'admin_notifications',
          filter: `admin_user_id=eq.${profile.user_id}`,
        },
        (payload) => {
          const updatedNotification = payload.new as AdminNotification;
          setNotifications(prev =>
            prev.map(n =>
              n.id === updatedNotification.id ? updatedNotification : n
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile, fetchNotifications, fetchStats, toast]);

  return {
    notifications,
    stats,
    isLoading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    getNotificationsByPriority,
    getUnreadNotifications,
    getRecentNotifications,
    refetch: fetchNotifications,
    refetchStats: fetchStats,
  };
};