import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from './use-toast';

export interface AdminUser {
  id: string;
  user_id: string;
  username: string;
  display_name?: string;
  avatar_url?: string;
  is_verified: boolean;
  is_admin: boolean;
  is_banned?: boolean;
  ban_expires_at?: string;
  ban_reason?: string;
  account_status: string;
  admin_notes?: string;
  last_login_at?: string;
  created_at: string;
  polls_count: number;
  votes_count: number;
  followers_count: number;
  following_count: number;
  reports_count?: number;
  roles?: string[];
}

export interface UserFilters {
  status: 'all' | 'active' | 'banned' | 'suspended';
  role: 'all' | 'admin' | 'moderator' | 'user';
  verified: 'all' | 'verified' | 'unverified';
  searchTerm: string;
}

export interface UserSort {
  field: keyof AdminUser;
  direction: 'asc' | 'desc';
}

export function useAdvancedAdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const { toast } = useToast();

  const [filters, setFilters] = useState<UserFilters>({
    status: 'all',
    role: 'all',
    verified: 'all',
    searchTerm: ''
  });

  const [sort, setSort] = useState<UserSort>({
    field: 'created_at',
    direction: 'desc'
  });

  const fetchUsers = useCallback(async () => {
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
          is_banned,
          ban_expires_at,
          ban_reason,
          account_status,
          admin_notes,
          last_login_at,
          created_at,
          polls_count,
          votes_count,
          followers_count,
          following_count
        `, { count: 'exact' });

      // Apply filters
      if (filters.status !== 'all') {
        if (filters.status === 'banned') {
          query = query.eq('is_banned', true);
        } else {
          query = query.eq('account_status', filters.status);
        }
      }

      if (filters.role !== 'all') {
        if (filters.role === 'admin') {
          query = query.eq('is_admin', true);
        }
      }

      if (filters.verified !== 'all') {
        query = query.eq('is_verified', filters.verified === 'verified');
      }

      if (filters.searchTerm.trim()) {
        query = query.or(`username.ilike.%${filters.searchTerm}%,display_name.ilike.%${filters.searchTerm}%`);
      }

      // Apply sorting
      query = query.order(sort.field, { ascending: sort.direction === 'asc' });

      // Apply pagination
      const from = (currentPage - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data, error: fetchError, count } = await query;

      if (fetchError) throw fetchError;

      // Get reports count and roles for each user
      const usersWithExtras = await Promise.all(
        (data || []).map(async (user) => {
          // Get reports count
          const { count: reportsCount } = await supabase
            .from('content_reports')
            .select('*', { count: 'exact', head: true })
            .eq('reported_user_id', user.user_id);

          // Get user roles
          const { data: rolesData } = await supabase
            .rpc('get_user_roles', { target_user_id: user.user_id });

          const roles = Array.isArray(rolesData) ? rolesData.map((r: any) => r.role) : [];

          return {
            ...user,
            reports_count: reportsCount || 0,
            roles: roles
          };
        })
      );

      setUsers(usersWithExtras);
      setTotalCount(count || 0);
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
  }, [filters, sort, currentPage, pageSize, toast]);

  const updateUserRole = async (userId: string, role: 'admin' | 'moderator' | 'user') => {
    try {
      const { error } = await supabase.rpc('assign_user_role', {
        target_user_id: userId,
        new_role: role
      });

      if (error) throw error;

      await fetchUsers(); // Refresh data

      toast({
        title: "Rol actualizado",
        description: `Usuario asignado como ${role}`
      });

      return { success: true };
    } catch (err) {
      console.error('Error updating user role:', err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el rol del usuario"
      });
      return { success: false, error: err };
    }
  };

  const updateUserProfile = async (userId: string, updates: Partial<AdminUser>) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: updates.display_name,
          admin_notes: updates.admin_notes,
          account_status: updates.account_status
        })
        .eq('user_id', userId);

      if (error) throw error;

      await fetchUsers(); // Refresh data

      toast({
        title: "Perfil actualizado",
        description: "Los datos del usuario han sido actualizados"
      });

      return { success: true };
    } catch (err) {
      console.error('Error updating user profile:', err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo actualizar el perfil del usuario"
      });
      return { success: false, error: err };
    }
  };

  const banUserAdvanced = async (userId: string, duration: string, reason: string) => {
    try {
      // Calculate ban end date
      let banEndDate = null;
      if (duration !== 'permanent') {
        const days = parseInt(duration);
        banEndDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
      }

      // Update profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          is_banned: true,
          ban_expires_at: banEndDate,
          ban_reason: reason,
          account_status: 'banned'
        })
        .eq('user_id', userId);

      if (profileError) throw profileError;

      // Add to ban history
      const { error: historyError } = await supabase
        .from('user_ban_history')
        .insert({
          user_id: userId,
          banned_by: (await supabase.auth.getUser()).data.user?.id,
          ban_reason: reason,
          ban_duration: duration,
          ban_end_date: banEndDate
        });

      if (historyError) throw historyError;

      await fetchUsers(); // Refresh data

      toast({
        title: "Usuario baneado",
        description: `Usuario baneado ${duration === 'permanent' ? 'permanentemente' : `por ${duration} días`}`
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
      const { error } = await supabase
        .from('profiles')
        .update({
          is_banned: false,
          ban_expires_at: null,
          ban_reason: null,
          account_status: 'active'
        })
        .eq('user_id', userId);

      if (error) throw error;

      // Mark all active bans as inactive
      await supabase
        .from('user_ban_history')
        .update({ is_active: false })
        .eq('user_id', userId)
        .eq('is_active', true);

      await fetchUsers(); // Refresh data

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

  const verifyUser = async (userId: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_verified: true })
        .eq('user_id', userId);

      if (error) throw error;

      await fetchUsers(); // Refresh data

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

  const exportUsers = async () => {
    try {
      // Get all users without pagination for export
      const { data } = await supabase
        .from('profiles')
        .select(`
          username,
          display_name,
          is_verified,
          is_admin,
          account_status,
          created_at,
          polls_count,
          votes_count,
          followers_count,
          following_count
        `);

      if (!data) return;

      // Convert to CSV
      const headers = ['Username', 'Display Name', 'Verified', 'Admin', 'Status', 'Created', 'Polls', 'Votes', 'Followers', 'Following'];
      const csvContent = [
        headers.join(','),
        ...data.map(user => [
          user.username,
          user.display_name || '',
          user.is_verified ? 'Yes' : 'No',
          user.is_admin ? 'Yes' : 'No',
          user.account_status,
          new Date(user.created_at).toLocaleDateString(),
          user.polls_count,
          user.votes_count,
          user.followers_count,
          user.following_count
        ].join(','))
      ].join('\n');

      // Download CSV
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `users-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Exportación completada",
        description: "Los datos de usuarios han sido exportados"
      });
    } catch (err) {
      console.error('Error exporting users:', err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudieron exportar los usuarios"
      });
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const totalPages = Math.ceil(totalCount / pageSize);

  return {
    users,
    loading,
    error,
    totalCount,
    currentPage,
    totalPages,
    pageSize,
    filters,
    sort,
    setFilters,
    setSort,
    setCurrentPage,
    fetchUsers,
    updateUserRole,
    updateUserProfile,
    banUserAdvanced,
    unbanUser,
    verifyUser,
    exportUsers
  };
}