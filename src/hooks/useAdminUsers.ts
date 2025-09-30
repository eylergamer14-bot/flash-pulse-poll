import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

interface AdminUser {
  id: string;
  user_id: string;
  username: string;
  display_name?: string;
  avatar_url?: string;
  is_verified: boolean;
  is_admin: boolean;
  created_at: string;
  polls_count: number;
  votes_count: number;
  followers_count: number;
  following_count: number;
  reports_count?: number;
  is_banned?: boolean;
  ban_expires_at?: string;
}

export function useAdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchUsers = async (searchTerm: string = '') => {
    setLoading(true);
    setError(null);

    try {
      let query = supabase
        .from('profiles')
        .select(`
          id,
          user_id,
          username,
          display_name,
          avatar_url,
          is_verified,
          is_admin,
          created_at,
          polls_count,
          votes_count,
          followers_count,
          following_count
        `)
        .order('created_at', { ascending: false });

      if (searchTerm.trim()) {
        query = query.or(`username.ilike.%${searchTerm}%,display_name.ilike.%${searchTerm}%`);
      }

      const { data, error: fetchError } = await query.limit(100);

      if (fetchError) throw fetchError;

      // Get reports count for each user and check ban status
      const usersWithReports = await Promise.all(
        (data || []).map(async (user) => {
          const { count } = await supabase
            .from('content_reports')
            .select('*', { count: 'exact', head: true })
            .eq('reported_user_id', user.user_id);

          // Try to get ban status from raw query since types might not be updated
          const { data: banData } = await supabase
            .from('profiles')
            .select('is_banned, ban_expires_at')
            .eq('user_id', user.user_id)
            .single();

          return {
            ...user,
            reports_count: count || 0,
            is_banned: banData?.is_banned || false,
            ban_expires_at: banData?.ban_expires_at || null
          };
        })
      );

      setUsers(usersWithReports);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Error al cargar usuarios');
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudieron cargar los usuarios"
      });
    } finally {
      setLoading(false);
    }
  };

  const verifyUser = async (userId: string) => {
    try {
      const { error } = await supabase.rpc('verify_user', {
        target_user_id: userId
      });

      if (error) throw error;

      // Update local state
      setUsers(prev => prev.map(user => 
        user.user_id === userId 
          ? { ...user, is_verified: true }
          : user
      ));

      toast({
        title: "Usuario verificado",
        description: "El usuario ha sido verificado exitosamente"
      });

      return { success: true };
    } catch (err) {
      console.error('Error verifying user:', err);
      toast({
        variant: "destructive", 
        title: "Error",
        description: "No se pudo verificar el usuario"
      });
      return { success: false, error: err };
    }
  };

  const promoteToAdmin = async (userId: string) => {
    try {
      const { error } = await supabase.rpc('promote_user_to_admin_by_admin', {
        target_user_id: userId
      });

      if (error) throw error;

      // Update local state
      setUsers(prev => prev.map(user => 
        user.user_id === userId 
          ? { ...user, is_admin: true }
          : user
      ));

      toast({
        title: "Usuario promovido",
        description: "El usuario ha sido promovido a administrador"
      });

      return { success: true };
    } catch (err) {
      console.error('Error promoting user:', err);
      toast({
        variant: "destructive",
        title: "Error", 
        description: "No se pudo promover el usuario"
      });
      return { success: false, error: err };
    }
  };

  const banUser = async (userId: string, duration: 'temporary' | 'permanent', reason?: string) => {
    try {
      const { error } = await supabase.rpc('ban_user' as any, {
        target_user_id: userId,
        ban_duration: duration,
        ban_reason: reason || 'Banned by admin'
      });

      if (error) throw error;

      // Update local state
      setUsers(prev => prev.map(user => 
        user.user_id === userId 
          ? { 
              ...user, 
              is_banned: true,
              ban_expires_at: duration === 'temporary' 
                ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
                : null
            }
          : user
      ));

      toast({
        title: "Usuario baneado",
        description: `El usuario ha sido baneado ${duration === 'temporary' ? 'temporalmente' : 'permanentemente'}`
      });

      return { success: true };
    } catch (err) {
      console.error('Error banning user:', err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo banear el usuario"
      });
      return { success: false, error: err };
    }
  };

  const unbanUser = async (userId: string) => {
    try {
      const { error } = await supabase.rpc('unban_user' as any, {
        target_user_id: userId
      });

      if (error) throw error;

      // Update local state
      setUsers(prev => prev.map(user => 
        user.user_id === userId 
          ? { ...user, is_banned: false, ban_expires_at: null }
          : user
      ));

      toast({
        title: "Usuario desbaneado",
        description: "El ban del usuario ha sido removido"
      });

      return { success: true };
    } catch (err) {
      console.error('Error unbanning user:', err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo desbanear el usuario"
      });
      return { success: false, error: err };
    }
  };

  return {
    users,
    loading,
    error,
    fetchUsers,
    verifyUser,
    promoteToAdmin,
    banUser,
    unbanUser
  };
}