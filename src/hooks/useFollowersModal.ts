import { useState, useEffect } from 'react';
import { useFollows } from '@/hooks/useFollows';

interface User {
  id: string;
  username: string;
  display_name?: string;
  avatar_url?: string;
  is_verified: boolean;
}

export const useFollowersModal = (userId: string) => {
  const [followers, setFollowers] = useState<any[]>([]);
  const [following, setFollowing] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const { getFollowers, getFollowing } = useFollows(userId);

  const fetchFollowers = async () => {
    setLoading(true);
    try {
      const data = await getFollowers(userId);
      setFollowers(data || []);
    } catch (error) {
      console.error('Error fetching followers:', error);
      setFollowers([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchFollowing = async () => {
    setLoading(true);
    try {
      const data = await getFollowing(userId);
      setFollowing(data || []);
    } catch (error) {
      console.error('Error fetching following:', error);
      setFollowing([]);
    } finally {
      setLoading(false);
    }
  };

  return {
    followers,
    following,
    loading,
    fetchFollowers,
    fetchFollowing
  };
};