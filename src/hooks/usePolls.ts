import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { PollContent, PollOption, User, Vote, Like } from '@/types/feedTypes';

export function usePolls() {
  const [polls, setPolls] = useState<PollContent[]>([]);
  const [globalDaily, setGlobalDaily] = useState<PollContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const { user } = useAuth();

  // Fetch global daily poll
  const fetchGlobalDaily = async () => {
    try {
      // First, get the global poll without trying to join profiles
      const { data: pollData, error: pollError } = await supabase
        .from('polls')
        .select(`
          *,
          options:poll_options(*)
        `)
        .eq('is_global', true)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (pollError) {
        throw pollError;
      }

      if (pollData) {
        // Get user profile separately
        const { data: profileData } = await supabase
          .from('profiles')
          .select('username, display_name, avatar_url, is_verified')
          .eq('user_id', pollData.user_id)
          .maybeSingle();

        // Get user vote and like if authenticated
        let userVote = null;
        let userLike = null;
        
        if (user) {
          const [voteResult, likeResult] = await Promise.all([
            supabase
              .from('votes')
              .select('option_id')
              .eq('poll_id', pollData.id)
              .eq('user_id', user.id)
              .maybeSingle(),
            supabase
              .from('likes')
              .select('id')
              .eq('poll_id', pollData.id)
              .eq('user_id', user.id)
              .maybeSingle()
          ]);
          
          userVote = voteResult.data;
          userLike = likeResult.data;
        }

        setGlobalDaily({
          ...pollData,
          options: (pollData.options || []).map((option: any) => ({
            ...option,
            votes_count: option.votes_count || 0
          })),
          user: profileData as any,
          user_vote: userVote,
          user_like: userLike
        } as any);
      } else {
        setGlobalDaily(null);
      }
    } catch (err: any) {
      console.error('Error fetching global daily:', err);
      setGlobalDaily(null);
    }
  };

  // Fetch community polls with pagination
  const fetchPolls = useCallback(async (isLoadMore = false) => {
    try {
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setOffset(0);
        setHasMore(true);
        setRetryCount(0);
      }

      const currentOffset = isLoadMore ? offset : 0;
      const limitCount = 12;

      // Use RPC with temporal decay for trending polls
      const { data: pollsData, error } = await supabase
        .rpc('get_trending_polls_with_decay', { 
          limit_count: limitCount + 1 // Get one extra to check if there are more
        });

      if (error) throw error;

      // Check if there are more polls to load
      const hasMorePolls = (pollsData?.length || 0) > limitCount;
      const actualPolls = hasMorePolls ? pollsData?.slice(0, limitCount) : pollsData;
      setHasMore(hasMorePolls);

      // Get poll options for each poll
      const pollsWithOptions = await Promise.all((actualPolls || []).map(async (poll) => {
        const { data: options } = await supabase
          .from('poll_options')
          .select('*')
          .eq('poll_id', poll.id)
          .order('order_index');
        
        return { 
          ...poll, 
          options: (options || []).map(option => ({
            ...option,
            votes_count: option.votes_count || 0
          }))
        };
      }));

      // Process polls to add user profile and vote/like data
      const processedPolls = await Promise.all((pollsWithOptions || []).map(async (poll) => {
        // Get user profile separately
        const { data: profileData } = await supabase
          .from('profiles')
          .select('username, display_name, avatar_url, is_verified')
          .eq('user_id', poll.user_id)
          .maybeSingle();

        let userVote = null;
        let userLike = null;
        
        if (user) {
          const [voteResult, likeResult] = await Promise.all([
            supabase
              .from('votes')
              .select('option_id')
              .eq('poll_id', poll.id)
              .eq('user_id', user.id)
              .maybeSingle(),
            supabase
              .from('likes')
              .select('id')
              .eq('poll_id', poll.id)
              .eq('user_id', user.id)
              .maybeSingle()
          ]);
          
          userVote = voteResult.data;
          userLike = likeResult.data;
        }

        return {
          ...poll,
          user: profileData as any,
          user_vote: userVote,
          user_like: userLike
        };
      }));

      if (isLoadMore) {
        setPolls(prevPolls => [...prevPolls, ...processedPolls] as any);
        setOffset(prev => prev + limitCount);
      } else {
        setPolls(processedPolls as any);
        setOffset(limitCount);
      }
      
      setError(null);
      setRetryCount(0);
    } catch (err: any) {
      console.error('Error fetching polls:', err);
      const errorMessage = isLoadMore ? 'Error al cargar más encuestas' : 'Error al cargar las encuestas';
      setError(errorMessage);
      
      // Only show toast for initial load or if retry count is low
      if (!isLoadMore || retryCount < 2) {
        toast.error(errorMessage);
      }
      
      setRetryCount(prev => prev + 1);
      if (!isLoadMore) setPolls([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [offset, retryCount, user]);

  const loadMore = useCallback(() => {
    if (!loadingMore && hasMore && !error) {
      fetchPolls(true);
    }
  }, [fetchPolls, loadingMore, hasMore, error]);

  // Vote on a poll
  const vote = async (pollId: string, optionId: string) => {
    try {
      const deviceId = localStorage.getItem('guest_device_id') || 
        `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      if (!user) {
        localStorage.setItem('guest_device_id', deviceId);
      }

      // Optimistic update - only update user_vote, counters will be handled by DB triggers
      const updatePoll = (poll: PollContent) => {
        if (poll.id === pollId) {
          return {
            ...poll,
            user_vote: { 
              id: 'temp', 
              poll_id: pollId, 
              option_id: optionId, 
              user_id: user?.id, 
              created_at: new Date().toISOString() 
            } as Vote
          };
        }
        return poll;
      };

      setPolls(prev => prev.map(updatePoll) as any);
      if (globalDaily?.id === pollId) {
        setGlobalDaily(prev => prev ? updatePoll(prev) as any : null);
      }

      const { error } = await supabase
        .from('votes')
        .insert({
          poll_id: pollId,
          option_id: optionId,
          user_id: user?.id,
          device_id: !user ? deviceId : null,
        });

      if (error) throw error;

      // Send push notification to poll owner
      try {
        const currentPoll = polls.find(p => p.id === pollId) || 
                          (globalDaily?.id === pollId ? globalDaily : null);
        
        if (currentPoll && currentPoll.user_id && user && currentPoll.user_id !== user.id) {
          const { notifyPollVote } = await import('@/utils/pushNotifications');
          notifyPollVote(pollId, currentPoll.title, user.id, currentPoll.user_id);
        }
      } catch (notificationError) {
        console.error('Error sending vote notification:', notificationError);
      }

      toast.success('¡Voto registrado!');
      
      // Refetch to get updated counts from database triggers
      setTimeout(() => {
        fetchPolls(false);
        fetchGlobalDaily();
      }, 100);
    } catch (err: any) {
      console.error('Error voting:', err);
      toast.error('Error al votar');
      // Revert optimistic update
      fetchPolls(false);
      fetchGlobalDaily();
    }
  };

  // Like a poll
  const like = async (pollId: string) => {
    if (!user) {
      toast.error('Inicia sesión para dar like');
      return;
    }

    try {
      // Check if user already liked
      const existingLike = polls.find(p => p.id === pollId)?.user_like || 
                          (globalDaily?.id === pollId ? globalDaily.user_like : null);

      if (existingLike && existingLike.id !== 'temp') {
        // Unlike - optimistic update
        const updatePoll = (poll: PollContent) => {
          if (poll.id === pollId) {
            return {
              ...poll,
              user_like: undefined
            };
          }
          return poll;
        };

        setPolls(prev => prev.map(updatePoll) as any);
        if (globalDaily?.id === pollId) {
          setGlobalDaily(prev => prev ? updatePoll(prev) as any : null);
        }

        const { error } = await supabase
          .from('likes')
          .delete()
          .eq('id', existingLike.id);

        if (error) throw error;

        toast.success('Like eliminado');
        
        // Refetch to get updated counts from database triggers
        setTimeout(() => {
          fetchPolls(false);
          fetchGlobalDaily();
        }, 100);
      } else {
        // Like - optimistic update
        const updatePoll = (poll: PollContent) => {
          if (poll.id === pollId) {
            return {
              ...poll,
              user_like: { 
                id: 'temp', 
                poll_id: pollId, 
                user_id: user.id, 
                created_at: new Date().toISOString() 
              } as Like
            };
          }
          return poll;
        };

        setPolls(prev => prev.map(updatePoll) as any);
        if (globalDaily?.id === pollId) {
          setGlobalDaily(prev => prev ? updatePoll(prev) as any : null);
        }

        const { error } = await supabase
          .from('likes')
          .insert({
            poll_id: pollId,
            user_id: user.id,
          });

        if (error) throw error;

        // Send push notification to poll owner
        try {
          const currentPoll = polls.find(p => p.id === pollId) || 
                            (globalDaily?.id === pollId ? globalDaily : null);
          
          if (currentPoll && currentPoll.user_id && currentPoll.user_id !== user.id) {
            const { notifyPollLike } = await import('@/utils/pushNotifications');
            notifyPollLike(pollId, currentPoll.title, user.id, currentPoll.user_id);
          }
        } catch (notificationError) {
          console.error('Error sending like notification:', notificationError);
        }

        toast.success('¡Like dado!');
        
        // Refetch to get updated counts from database triggers
        setTimeout(() => {
          fetchPolls(false);
          fetchGlobalDaily();
        }, 100);
      }
    } catch (err: any) {
      console.error('Error liking:', err);
      toast.error('Error al dar like');
      // Revert optimistic update
      fetchPolls(false);
      fetchGlobalDaily();
    }
  };

  useEffect(() => {
    fetchGlobalDaily();
    fetchPolls(false);

    // Set up real-time subscriptions
    const pollsSubscription = supabase
      .channel('polls_changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'polls' },
        () => {
          fetchPolls(false);
          fetchGlobalDaily();
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'votes' },
        () => {
          fetchPolls(false);
          fetchGlobalDaily();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(pollsSubscription);
    };
  }, [user, fetchPolls]);

  const refetch = useCallback(() => {
    fetchGlobalDaily();
    fetchPolls(false);
  }, [fetchPolls]);

  const retry = useCallback(() => {
    setError(null);
    fetchPolls(false);
  }, [fetchPolls]);

  return {
    polls,
    globalDaily,
    loading,
    loadingMore,
    hasMore,
    error,
    vote,
    like,
    refetch,
    loadMore,
    retry
  };
}