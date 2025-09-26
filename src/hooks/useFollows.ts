import { useState, useEffect } from 'react';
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

  // Check if current user follows target user
  const checkFollowStatus = async () => {
    if (!user || !targetUserId || user.id === targetUserId) return;

    try {
      const { data, error } = await supabase
        .from('follows')
        .select('id')
        .eq('follower_id', user.id)
        .eq('following_id', targetUserId)
        .single();

      if (error && error.code !== 'PGRST116') {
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
  };

  // Get follower/following counts for target user
  const getFollowCounts = async () => {
    if (!targetUserId) return;

    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('followers_count, following_count')
        .eq('user_id', targetUserId)
        .single();

      if (error) {
        console.error('Error fetching follow counts:', error);
        return;
      }

      setStats(prev => ({
        ...prev,
        followersCount: profile.followers_count || 0,
        followingCount: profile.following_count || 0
      }));
    } catch (error) {
      console.error('Error fetching follow counts:', error);
    }
  };

  // Follow a user
  const followUser = async () => {
    if (!user || !targetUserId || user.id === targetUserId) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('follows')
        .insert({
          follower_id: user.id,
          following_id: targetUserId
        });

      if (error) {
        if (error.code === '23505') { // Unique constraint violation
          toast.error('Ya sigues a este usuario');
        } else {
          console.error('Error following user:', error);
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
  };

  // Unfollow a user
  const unfollowUser = async () => {
    if (!user || !targetUserId) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', user.id)
        .eq('following_id', targetUserId);

      if (error) {
        console.error('Error unfollowing user:', error);
        toast.error('Error al dejar de seguir');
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
  };

  // Toggle follow status
  const toggleFollow = async () => {
    if (stats.isFollowing) {
      await unfollowUser();
    } else {
      await followUser();
    }
  };

  // Get followers list
  const getFollowers = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('follows')
        .select(`
          id,
          created_at,
          follower:profiles!follows_follower_id_fkey(
            user_id,
            username,
            display_name,
            avatar_url,
            is_verified
          )
        `)
        .eq('following_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching followers:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching followers:', error);
      return [];
    }
  };

  // Get following list  
  const getFollowing = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('follows')
        .select(`
          id,
          created_at,
          following:profiles!follows_following_id_fkey(
            user_id,
            username,
            display_name,
            avatar_url,
            is_verified
          )
        `)
        .eq('follower_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching following:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching following:', error);
      return [];
    }
  };

  useEffect(() => {
    if (targetUserId) {
      checkFollowStatus();
      getFollowCounts();
    }
  }, [user, targetUserId]);

  return {
    stats,
    loading,
    toggleFollow,
    followUser,
    unfollowUser,
    getFollowers,
    getFollowing,
    refetch: () => {
      checkFollowStatus();
      getFollowCounts();
    }
  };
}