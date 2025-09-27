import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface Follow {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
}

interface FollowStats {
  isFollowing: boolean;
  followersCount: number;
  followingCount: number;
}

export function useFollows(targetUserId?: string) {
  const { user } = useAuth();
  const [stats, setStats] = useState<FollowStats>({
    isFollowing: false,
    followersCount: 0,
    followingCount: 0
  });
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout>();

  // Check if current user follows target user
  const checkFollowStatus = useCallback(async () => {
    if (!user || !targetUserId || user.id === targetUserId) return;

    try {
      const { data, error } = await supabase
        .from('follows')
        .select('id')
        .eq('follower_id', user.id)
        .eq('following_id', targetUserId)
        .maybeSingle(); // Changed from .single() to avoid 406 errors

      if (error) {
        console.error('Error checking follow status:', error);
        return;
      }

      setStats(prev => ({
        ...prev,
        isFollowing: !!data
      }));
    } catch (error) {
      console.error('Error checking follow status:', error);
    }
  }, [user, targetUserId]);

  // Get follower/following counts for target user
  const getFollowCounts = useCallback(async () => {
    if (!targetUserId) return;

    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('followers_count, following_count')
        .eq('user_id', targetUserId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching follow counts:', error);
        return;
      }

      setStats(prev => ({
        ...prev,
        followersCount: profile?.followers_count || 0,
        followingCount: profile?.following_count || 0
      }));
    } catch (error) {
      console.error('Error fetching follow counts:', error);
    }
  }, [targetUserId]);

  // Follow a user
  const followUser = useCallback(async () => {
    if (!user?.id || !targetUserId) {
      toast.error('Debes iniciar sesión para seguir usuarios');
      return;
    }

    if (user.id === targetUserId) {
      toast.error('No puedes seguirte a ti mismo');
      return;
    }

    if (loading) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('follows')
        .insert({
          follower_id: user.id,
          following_id: targetUserId
        });

      if (error) {
        console.error('Error following user:', error);
        if (error.code === '23505') {
          toast.error('Ya sigues a este usuario');
        } else if (error.message.includes('RLS') || error.message.includes('permission')) {
          toast.error('No tienes permisos para seguir usuarios');
        } else {
          toast.error('Error al seguir usuario');
        }
        return;
      }

      setStats(prev => ({
        ...prev,
        isFollowing: true,
        followersCount: prev.followersCount + 1
      }));

      toast.success('Usuario seguido correctamente');
    } catch (error) {
      console.error('Error following user:', error);
      toast.error('Error al seguir usuario');
    } finally {
      setLoading(false);
    }
  }, [user, targetUserId, loading]);

  // Unfollow a user
  const unfollowUser = useCallback(async () => {
    if (!user?.id || !targetUserId) {
      toast.error('Error de autenticación');
      return;
    }

    if (loading) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', user.id)
        .eq('following_id', targetUserId);

      if (error) {
        console.error('Error unfollowing user:', error);
        if (error.message.includes('RLS') || error.message.includes('permission')) {
          toast.error('No tienes permisos para dejar de seguir usuarios');
        } else {
          toast.error('Error al dejar de seguir usuario');
        }
        return;
      }

      setStats(prev => ({
        ...prev,
        isFollowing: false,
        followersCount: Math.max(0, prev.followersCount - 1)
      }));

      toast.success('Dejaste de seguir al usuario');
    } catch (error) {
      console.error('Error unfollowing user:', error);
      toast.error('Error al dejar de seguir');
    } finally {
      setLoading(false);
    }
  }, [user, targetUserId, loading]);

  // Toggle follow status with debouncing
  const toggleFollow = useCallback(async () => {
    // Clear any existing debounce
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Debounce the follow/unfollow action to prevent rapid clicks
    debounceRef.current = setTimeout(async () => {
      if (loading) return;
      
      if (stats.isFollowing) {
        await unfollowUser();
      } else {
        await followUser();
      }
    }, 300);
  }, [stats.isFollowing, followUser, unfollowUser, loading]);

  // Get followers list
  const getFollowers = async (userId: string) => {
    try {
      // First get the follow relationships
      const { data: followsData, error: followsError } = await supabase
        .from('follows')
        .select('id, created_at, follower_id')
        .eq('following_id', userId)
        .order('created_at', { ascending: false });

      if (followsError) {
        console.error('Error fetching follow relationships:', followsError);
        return [];
      }

      if (!followsData || followsData.length === 0) {
        return [];
      }

      // Then get the profile data for each follower
      const followerIds = followsData.map(f => f.follower_id);
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, username, display_name, avatar_url, is_verified')
        .in('user_id', followerIds);

      if (profilesError) {
        console.error('Error fetching follower profiles:', profilesError);
        return [];
      }

      // Combine the data
      const result = followsData.map(follow => {
        const profile = profilesData?.find(p => p.user_id === follow.follower_id);
        return {
          id: follow.id,
          created_at: follow.created_at,
          follower: profile || null
        };
      }).filter(item => item.follower !== null);

      return result;
    } catch (error) {
      console.error('Error fetching followers:', error);
      return [];
    }
  };

  // Get following list  
  const getFollowing = async (userId: string) => {
    try {
      // First get the follow relationships
      const { data: followsData, error: followsError } = await supabase
        .from('follows')
        .select('id, created_at, following_id')
        .eq('follower_id', userId)
        .order('created_at', { ascending: false });

      if (followsError) {
        console.error('Error fetching follow relationships:', followsError);
        return [];
      }

      if (!followsData || followsData.length === 0) {
        return [];
      }

      // Then get the profile data for each following
      const followingIds = followsData.map(f => f.following_id);
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, username, display_name, avatar_url, is_verified')
        .in('user_id', followingIds);

      if (profilesError) {
        console.error('Error fetching following profiles:', profilesError);
        return [];
      }

      // Combine the data
      const result = followsData.map(follow => {
        const profile = profilesData?.find(p => p.user_id === follow.following_id);
        return {
          id: follow.id,
          created_at: follow.created_at,
          following: profile || null
        };
      }).filter(item => item.following !== null);

      return result;
    } catch (error) {
      console.error('Error fetching following:', error);
      return [];
    }
  };

  useEffect(() => {
    if (user?.id && targetUserId && user.id !== targetUserId) {
      checkFollowStatus();
      getFollowCounts();
    }
  }, [user?.id, targetUserId, checkFollowStatus, getFollowCounts]);

  // Clean up debounce timeout on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const refetch = useCallback(() => {
    if (user?.id && targetUserId) {
      checkFollowStatus();
      getFollowCounts();
    }
  }, [user?.id, targetUserId, checkFollowStatus, getFollowCounts]);

  return {
    stats,
    loading,
    toggleFollow,
    followUser,
    unfollowUser,
    getFollowers,
    getFollowing,
    refetch
  };
}