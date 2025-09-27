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
          toast.error(`Error al seguir usuario: ${error.message}`);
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
        toast.error(`Error al dejar de seguir: ${error.message}`);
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