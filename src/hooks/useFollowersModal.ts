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
  const [followers, setFollowers] = useState<User[]>([]);
  const [following, setFollowing] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);

  const { getFollowers, getFollowing } = useFollows(userId);

  const fetchFollowers = async () => {
    setLoading(true);
    try {
      const data = await getFollowers(userId);
      // Type assertion to handle the complex return type
      setFollowers((data as any) || []);
    } catch (error) {
      console.error('Error fetching followers:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFollowing = async () => {
    setLoading(true);
    try {
      const data = await getFollowing(userId);
      // Type assertion to handle the complex return type  
      setFollowing((data as any) || []);
    } catch (error) {
      console.error('Error fetching following:', error);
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