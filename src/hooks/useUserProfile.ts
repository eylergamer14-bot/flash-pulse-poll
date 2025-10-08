import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { PollContent } from '@/types/feedTypes';

interface UserProfile {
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

export const useUserProfile = (username: string | undefined) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userPolls, setUserPolls] = useState<any[]>([]);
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
      // Fetch user profile (use profiles for authenticated user, public_profiles for public view)
      const { data: profileData, error: profileError } = await supabase
        .from('public_profiles')
        .select('*')
        .eq('username', username)
        .single();

      if (profileError) {
        throw new Error('Usuario no encontrado');
      }

      setProfile(profileData);

      // Fetch user polls with options and user interactions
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

      // Get user's votes and likes for these polls (if user is logged in)
      let userVotes = [];
      let userLikes = [];
      
      if (user && pollsData?.length) {
        const pollIds = pollsData.map(p => p.id);
        
        const [{ data: votes }, { data: likes }] = await Promise.all([
          supabase
            .from('votes')
            .select('poll_id, option_id')
            .eq('user_id', user.id)
            .in('poll_id', pollIds),
          supabase
            .from('likes')
            .select('poll_id')
            .eq('user_id', user.id)
            .in('poll_id', pollIds)
        ]);
        
        userVotes = votes || [];
        userLikes = likes || [];
      }

      // Transform the data to match expected format
      const transformedPolls = pollsData?.map(poll => {
        const userVote = userVotes.find(v => v.poll_id === poll.id);
        const userLike = userLikes.find(l => l.poll_id === poll.id);
        
        return {
          ...poll,
          options: poll.poll_options || [], // Add options alias for compatibility
          user: {
            id: profileData.user_id,
            username: profileData.username,
            avatar_url: profileData.avatar_url,
            is_verified: profileData.is_verified,
            is_admin: false,
            bio: profileData.bio,
            created_at: profileData.created_at
          },
          user_vote: userVote ? { 
            id: '', 
            poll_id: poll.id, 
            option_id: userVote.option_id, 
            user_id: user?.id,
            created_at: new Date().toISOString()
          } : undefined,
          user_like: userLike ? { 
            id: '', 
            poll_id: poll.id, 
            user_id: user?.id || '', 
            created_at: new Date().toISOString()
          } : undefined,
        };
      }) || [];

      setUserPolls(transformedPolls);

      // Calculate user statistics
      const [
        { count: votesGivenCount },
        { count: votesReceivedCount },
        { count: likesGivenCount },
        { count: likesReceivedCount },
        { count: commentsMadeCount },
        { count: commentsReceivedCount }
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
        votes_given: votesGivenCount || 0,
        votes_received: votesReceivedCount || 0,
        likes_given: likesGivenCount || 0,
        likes_received: likesReceivedCount || 0,
        comments_made: commentsMadeCount || 0,
        comments_received: commentsReceivedCount || 0,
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