import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface UserProfile {
  id: string;
  user_id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  is_verified: boolean;
  created_at: string;
  followers_count: number;
  following_count: number;
  polls_count: number;
  votes_count: number;
}

interface UserStats {
  polls_created: number;
  votes_given: number;
  votes_received: number;
  likes_given: number;
  likes_received: number;
  comments_made: number;
  comments_received: number;
}

interface Poll {
  id: string;
  title: string;
  description: string | null;
  type: 'poll' | 'versus';
  category: string;
  image_url: string | null;
  votes_count: number;
  likes_count: number;
  comments_count: number;
  created_at: string;
  user_id: string;
  is_global: boolean;
  poll_options: Array<{
    id: string;
    text: string;
    image_url: string | null;
    votes_count: number;
  }>;
  options?: Array<{
    id: string;
    text: string;
    image_url: string | null;
    votes_count: number;
  }>;
}

export const useUserProfile = (username: string | undefined) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userPolls, setUserPolls] = useState<Poll[]>([]);
  const [userStats, setUserStats] = useState<UserStats>({
    polls_created: 0,
    votes_given: 0,
    votes_received: 0,
    likes_given: 0,
    likes_received: 0,
    comments_made: 0,
    comments_received: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isOwnProfile = user && profile && user.id === profile.user_id;

  const fetchUserProfile = useCallback(async () => {
    if (!username) {
      setError('Username not provided');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Fetch user profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', username)
        .single();

      if (profileError) {
        throw new Error('Usuario no encontrado');
      }

      setProfile(profileData);

      // Fetch user polls with options
      const { data: pollsData, error: pollsError } = await supabase
        .from('polls')
        .select(`
          id,
          title,
          description,
          type,
          category,
          image_url,
          votes_count,
          likes_count,
          comments_count,
          created_at,
          user_id,
          is_global,
          poll_options (
            id,
            text,
            image_url,
            votes_count
          )
        `)
        .eq('user_id', profileData.user_id)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(20);

      if (pollsError) throw pollsError;

      // Transform the data to match expected format
      const transformedPolls = pollsData?.map(poll => ({
        ...poll,
        options: poll.poll_options // Add options alias for compatibility
      })) || [];

      setUserPolls(transformedPolls);

      // Calculate user statistics
      const [
        { data: votesGiven },
        { data: votesReceived },
        { data: likesGiven },
        { data: likesReceived },
        { data: commentsMade },
        { data: commentsReceived }
      ] = await Promise.all([
        // Votes given by user
        supabase
          .from('votes')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', profileData.user_id),
        
        // Votes received on user's polls
        supabase
          .from('votes')
          .select('id', { count: 'exact', head: true })
          .in('poll_id', pollsData?.map(p => p.id) || []),
        
        // Likes given by user
        supabase
          .from('likes')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', profileData.user_id),
        
        // Likes received on user's polls
        supabase
          .from('likes')
          .select('id', { count: 'exact', head: true })
          .in('poll_id', pollsData?.map(p => p.id) || []),
        
        // Comments made by user
        supabase
          .from('comments')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', profileData.user_id),
        
        // Comments received on user's polls
        supabase
          .from('comments')
          .select('id', { count: 'exact', head: true })
          .in('poll_id', pollsData?.map(p => p.id) || [])
      ]);

      setUserStats({
        polls_created: pollsData?.length || 0,
        votes_given: votesGiven?.length || 0,
        votes_received: votesReceived?.length || 0,
        likes_given: likesGiven?.length || 0,
        likes_received: likesReceived?.length || 0,
        comments_made: commentsMade?.length || 0,
        comments_received: commentsReceived?.length || 0,
      });

    } catch (err) {
      console.error('Error fetching user profile:', err);
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setIsLoading(false);
    }
  }, [username]);

  useEffect(() => {
    fetchUserProfile();
  }, [fetchUserProfile]);

  return {
    profile,
    userPolls,
    userStats,
    isLoading,
    error,
    isOwnProfile: Boolean(isOwnProfile),
    refetch: fetchUserProfile,
  };
};