import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { PollContent } from '@/types/feedTypes';

const POLLS_PER_PAGE = 8;

interface InfinitePollsResponse {
  polls: PollContent[];
  nextCursor: number | null;
  hasMore: boolean;
}

export function useInfinitePolls() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const fetchPollsPage = async ({ pageParam = 0 }): Promise<InfinitePollsResponse> => {
    try {
      // Get trending polls with pagination
      const { data: pollsData, error } = await supabase
        .rpc('get_trending_polls_with_decay', { 
          limit_count: POLLS_PER_PAGE,
          offset_param: pageParam 
        });

      if (error) throw error;

      if (!pollsData || pollsData.length === 0) {
        return {
          polls: [],
          nextCursor: null,
          hasMore: false
        };
      }

      // Get poll options for each poll
      const pollsWithOptions = await Promise.all(pollsData.map(async (poll) => {
        const { data: options } = await supabase
          .from('poll_options')
          .select('*')
          .eq('poll_id', poll.id)
          .order('order_index');
        
        return { ...poll, options: options || [] };
      }));

      // Process polls to add user profile and vote/like data
      const processedPolls = await Promise.all(pollsWithOptions.map(async (poll) => {
        // Get user profile
        const { data: profileData } = await supabase
          .from('profiles')
          .select('username, display_name, avatar_url, is_verified, is_admin')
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

        const userData = profileData ? {
          ...profileData,
          id: poll.user_id,
          created_at: poll.created_at
        } : null;

        return {
          ...poll,
          user: userData,
          user_vote: userVote,
          user_like: userLike
        } as PollContent;
      }));

      const hasMore = pollsData.length === POLLS_PER_PAGE;
      const nextCursor = hasMore ? pageParam + POLLS_PER_PAGE : null;

      return {
        polls: processedPolls,
        nextCursor,
        hasMore
      };
    } catch (err: any) {
      console.error('Error fetching polls page:', err);
      throw err;
    }
  };

  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    status,
    refetch
  } = useInfiniteQuery({
    queryKey: ['infinite-polls', user?.id],
    queryFn: fetchPollsPage,
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 30, // 30 minutes
  });

  // Flatten all pages into a single array
  const polls = data?.pages.flatMap(page => page.polls) || [];
  const isLoading = status === 'pending';
  const isError = status === 'error';

  // Optimistic updates for votes and likes
  const updatePollInCache = useCallback((pollId: string, updates: Partial<PollContent>) => {
    queryClient.setQueryData(['infinite-polls', user?.id], (oldData: any) => {
      if (!oldData) return oldData;
      
      return {
        ...oldData,
        pages: oldData.pages.map((page: InfinitePollsResponse) => ({
          ...page,
          polls: page.polls.map((poll: PollContent) => 
            poll.id === pollId ? { ...poll, ...updates } : poll
          )
        }))
      };
    });
  }, [queryClient, user?.id]);

  // Vote function with optimistic updates
  const vote = async (pollId: string, optionId: string) => {
    let limitCheck: any = null;
    
    try {
      // Get current poll
      const currentPoll = polls.find(p => p.id === pollId);
      
      // Restrict guests to global polls only
      if (!user && currentPoll && !currentPoll.is_global) {
        toast.error('Como invitado, solo puedes votar en la pregunta global del día. ¡Regístrate para votar sin límites!');
        return;
      }
      
      // Prevent duplicate voting
      if (currentPoll?.user_vote) {
        toast.error('Ya votaste en esta encuesta');
        return;
      }
      
      const deviceId = localStorage.getItem('guest_device_id') || 
        `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      if (!user) {
        localStorage.setItem('guest_device_id', deviceId);
        
        const { data } = await supabase
          .rpc('check_guest_vote_limit', { guest_device_id: deviceId });
          
        limitCheck = data;
        
        if (limitCheck && !limitCheck.can_vote) {
          const remainingTime = limitCheck.votes_remaining === 0 ? 
            'mañana' : `${limitCheck.votes_remaining} votos restantes`;
          toast.error(`Límite diario alcanzado. ${remainingTime}. ¡Regístrate para votar sin límites!`);
          return;
        }
      }

      // Optimistic update
      updatePollInCache(pollId, {
        user_vote: { 
          id: 'temp', 
          poll_id: pollId, 
          option_id: optionId, 
          user_id: user?.id, 
          created_at: new Date().toISOString() 
        } as any
      });

      const { error } = await supabase
        .from('votes')
        .insert({
          poll_id: pollId,
          option_id: optionId,
          user_id: user?.id,
          device_id: !user ? deviceId : null,
        });

      if (error) throw error;

      const successMessage = user ? '¡Voto registrado!' : 
        `¡Voto registrado como invitado!${limitCheck && limitCheck.votes_remaining ? ` ${limitCheck.votes_remaining - 1} votos restantes hoy.` : ''}`;
      toast.success(successMessage);
      
    } catch (err: any) {
      console.error('Error voting:', err);
      
      const isDuplicateVote = err?.code === '23505' || 
                               err?.message?.includes('duplicate key') ||
                               err?.message?.includes('unique constraint');
      
      if (isDuplicateVote) {
        toast.error('Ya votaste en esta encuesta.');
      } else {
        toast.error('Error al votar');
      }
      
      // Revert optimistic update
      updatePollInCache(pollId, { user_vote: null });
    }
  };

  // Like function with optimistic updates
  const like = async (pollId: string) => {
    if (!user) {
      toast.error('Inicia sesión para dar like');
      return;
    }

    try {
      const currentPoll = polls.find(p => p.id === pollId);
      const existingLike = currentPoll?.user_like;

      if (existingLike && existingLike.id !== 'temp') {
        // Unlike - optimistic update
        updatePollInCache(pollId, { user_like: undefined });

        const { error } = await supabase
          .from('likes')
          .delete()
          .eq('id', existingLike.id);

        if (error) throw error;
        toast.success('Like eliminado');
      } else {
        // Like - optimistic update
        updatePollInCache(pollId, {
          user_like: { 
            id: 'temp', 
            poll_id: pollId, 
            user_id: user.id, 
            created_at: new Date().toISOString() 
          } as any
        });

        const { error } = await supabase
          .from('likes')
          .insert({
            poll_id: pollId,
            user_id: user.id,
          });

        if (error) throw error;
        toast.success('¡Like dado!');
      }
    } catch (err: any) {
      console.error('Error liking:', err);
      toast.error('Error al dar like');
      
      // Revert optimistic update
      const currentPoll = polls.find(p => p.id === pollId);
      const originalLike = currentPoll?.user_like;
      updatePollInCache(pollId, { user_like: originalLike });
    }
  };

  // Set up real-time subscriptions
  useEffect(() => {
    const pollsSubscription = supabase
      .channel('infinite_polls_realtime')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'polls' },
        (payload) => {
          const updatedPoll = payload.new as any;
          updatePollInCache(updatedPoll.id, {
            votes_count: updatedPoll.votes_count,
            likes_count: updatedPoll.likes_count,
            comments_count: updatedPoll.comments_count,
            trending_score: updatedPoll.trending_score,
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'votes' },
        (payload) => {
          const vote = payload.new as any;
          if (user?.id && vote.user_id === user.id) return;
          
          queryClient.setQueryData(['infinite-polls', user?.id], (oldData: any) => {
            if (!oldData) return oldData;
            
            return {
              ...oldData,
              pages: oldData.pages.map((page: InfinitePollsResponse) => ({
                ...page,
                polls: page.polls.map((poll: PollContent) => {
                  if (poll.id === vote.poll_id) {
                    const updatedOptions = poll.options?.map(option => 
                      option.id === vote.option_id 
                        ? { ...option, votes_count: option.votes_count + 1 }
                        : option
                    );
                    return { 
                      ...poll, 
                      votes_count: poll.votes_count + 1,
                      options: updatedOptions || []
                    };
                  }
                  return poll;
                })
              }))
            };
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'likes' },
        (payload) => {
          const like = payload.new as any;
          if (user?.id && like.user_id === user.id) return;
          
          updatePollInCache(like.poll_id, {
            likes_count: (polls.find(p => p.id === like.poll_id)?.likes_count || 0) + 1
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'likes' },
        (payload) => {
          const like = payload.old as any;
          if (user?.id && like.user_id === user.id) return;
          
          updatePollInCache(like.poll_id, {
            likes_count: Math.max(0, (polls.find(p => p.id === like.poll_id)?.likes_count || 0) - 1)
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'comments' },
        (payload) => {
          const comment = payload.new as any;
          updatePollInCache(comment.poll_id, {
            comments_count: (polls.find(p => p.id === comment.poll_id)?.comments_count || 0) + 1
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(pollsSubscription);
    };
  }, [user?.id, updatePollInCache, queryClient, polls]);

  // Refresh function to refetch data
  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['infinite-polls', user?.id] });
  }, [queryClient, user?.id]);
  
  return {
    polls,
    isLoading,
    isError,
    error,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    vote,
    like,
    refetch,
    refresh
  };
}