import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface UserSearchResult {
  user_id: string;
  username: string;
  display_name?: string;
  avatar_url?: string;
  is_verified: boolean;
  is_admin: boolean;
}

export function useUserSearch() {
  const [users, setUsers] = useState<UserSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchUsers = async (query: string) => {
    if (!query.trim()) {
      setUsers([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: searchError } = await supabase
        .from('profiles')
        .select('user_id, username, display_name, avatar_url, is_verified, is_admin')
        .or(`username.ilike.%${query}%,display_name.ilike.%${query}%`)
        .limit(20);

      if (searchError) throw searchError;

      setUsers(data || []);
    } catch (err) {
      console.error('Error searching users:', err);
      setError('Error al buscar usuarios');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  return { users, loading, error, searchUsers };
}