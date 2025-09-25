import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { PollContent, PollOption, User, Vote, Like } from '@/types/feedTypes';

// Utility functions for batching and retry logic
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const retryWithBackoff = async (
  fn: () => Promise<any>, 
  maxRetries: number = 3, 
  baseDelay: number = 1000
): Promise<any> => {
  let lastError;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      if (attempt === maxRetries) break;
      
      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
      await sleep(delay);
    }
  }
  
  throw lastError;
};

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

  // Fetch global daily poll - OPTIMIZED VERSION
  const fetchGlobalDaily = async () => {
    try {
      const pollData = await retryWithBackoff(async () => {
        const { data, error } = await supabase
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

        if (error) throw error;
        return data;
      }, 2, 500);

      if (pollData) {
        // Batch fetch profile and user interactions
        const promises: Promise<any>[] = [
          // Get user profile
          retryWithBackoff(async () => {
            const { data, error } = await supabase
              .from('profiles')
              .select('username, display_name, avatar_url, is_verified')
              .eq('user_id', pollData.user_id)
              .maybeSingle();
            
            if (error) throw error;
            return data;
          }, 2, 500)
        ];

        // Add user vote and like if authenticated
        if (user) {
          promises.push(
            retryWithBackoff(async () => {
              const { data, error } = await supabase
                .from('votes')
                .select('option_id')
                .eq('poll_id', pollData.id)
                .eq('user_id', user.id)
                .maybeSingle();
              
              if (error) throw error;
              return data;
            }, 2, 500),
            retryWithBackoff(async () => {
              const { data, error } = await supabase
                .from('likes')
                .select('id')
                .eq('poll_id', pollData.id)
                .eq('user_id', user.id)
                .maybeSingle();
              
              if (error) throw error;
              return data;
            }, 2, 500)
          );
        }

        const [profileData, userVote = null, userLike = null] = await Promise.all(promises);

        setGlobalDaily({
          ...pollData,
          options: (pollData.options || []).map((option: any) => ({
            ...option,
            votes_count: option.votes_count || 0
          })),
          user: profileData,
          user_vote: userVote,
          user_like: userLike
        } as any);
      } else {
        setGlobalDaily(null);
      }
    } catch (err: any) {
      console.error('Error fetching global daily:', err);
      // Don't show error for global daily - it's optional
      setGlobalDaily(null);
    }
  };

  // Fetch community polls with pagination - OPTIMIZED VERSION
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

      // Step 1: Get polls without aggressive retry
      const pollsData = await retryWithBackoff(async () => {
        const { data, error } = await supabase
          .rpc('get_trending_polls_with_decay', { 
            limit_count: limitCount + 1
          });
        
        if (error) throw error;
        return data;
      }, 1, 750);

      if (!pollsData || pollsData.length === 0) {
        setPolls([]);
        setHasMore(false);
        setError(null);
        return;
      }

      // Check if there are more polls to load
      const hasMorePolls = pollsData.length > limitCount;
      const actualPolls = hasMorePolls ? pollsData.slice(0, limitCount) : pollsData;
      setHasMore(hasMorePolls);

      // Step 2: Batch fetch poll options for all polls at once
      const pollIds: string[] = actualPolls.map((poll: any) => poll.id);
      const optionsData = await retryWithBackoff(async () => {
        const { data, error } = await supabase
          .from('poll_options')
          .select('*')
          .in('poll_id', pollIds)
          .order('order_index');
        
        if (error) throw error;
        return data || [];
      }, 2, 500);

      // Group options by poll_id for easier lookup
      const optionsByPollId = optionsData.reduce((acc: any, option: any) => {
        if (!acc[option.poll_id]) acc[option.poll_id] = [];
        acc[option.poll_id].push({
          ...option,
          votes_count: option.votes_count || 0
        });
        return acc;
      }, {});

      // Step 3: Batch fetch user profiles
      const userIds = [...new Set(actualPolls.map((poll: any) => poll.user_id as string))] as string[];
      const profilesData = await retryWithBackoff(async () => {
        const { data, error } = await supabase
          .from('profiles')
          .select('user_id, username, display_name, avatar_url, is_verified')
          .in('user_id', userIds);
        
        if (error) throw error;
        return data || [];
      }, 2, 500);

      // Group profiles by user_id for easier lookup
      const profilesByUserId = profilesData.reduce((acc: any, profile: any) => {
        acc[profile.user_id] = profile;
        return acc;
      }, {});

      // Step 4: Batch fetch user votes and likes if authenticated
      let votesByPollId: any = {};
      let likesByPollId: any = {};

      if (user) {
        try {
          const [votesData, likesData] = await Promise.all([
            retryWithBackoff(async () => {
              const { data, error } = await supabase
                .from('votes')
                .select('poll_id, option_id')
                .in('poll_id', pollIds)
                .eq('user_id', user.id);
              
              if (error) throw error;
              return data || [];
            }, 2, 500),
            retryWithBackoff(async () => {
              const { data, error } = await supabase
                .from('likes')
                .select('poll_id, id')
                .in('poll_id', pollIds)
                .eq('user_id', user.id);
              
              if (error) throw error;
              return data || [];
            }, 2, 500)
          ]);

          votesByPollId = votesData.reduce((acc: any, vote: any) => {
            acc[vote.poll_id] = vote;
            return acc;
          }, {});

          likesByPollId = likesData.reduce((acc: any, like: any) => {
            acc[like.poll_id] = like;
            return acc;
          }, {});
        } catch (error) {
          console.warn('Failed to fetch user interactions, continuing without them:', error);
        }
      }

      // Step 5: Combine all data efficiently
      const processedPolls = actualPolls.map((poll: any) => ({
        ...poll,
        options: optionsByPollId[poll.id] || [],
        user: profilesByUserId[poll.user_id] || null,
        user_vote: votesByPollId[poll.id] || null,
        user_like: likesByPollId[poll.id] || null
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
      
      let errorMessage = 'Error al cargar las encuestas';
      
      // More specific error messages
      if (err.message?.includes('fetch')) {
        errorMessage = 'Error de conexión. Revisa tu internet.';
      } else if (err.message?.includes('timeout')) {
        errorMessage = 'Tiempo de espera agotado. Intenta de nuevo.';
      }
      
      setError(errorMessage);
      
      // Simplified auto-retry logic
      if (retryCount < 1) {
        setTimeout(() => {
          console.log(`Auto-retrying fetch polls (attempt ${retryCount + 1})`);
          setRetryCount(prev => prev + 1);
          fetchPolls(isLoadMore);
        }, 2000);
      } else {
        // Show toast after single retry fails
        toast.error(errorMessage + ' Toca "Reintentar" para volver a cargar.');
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