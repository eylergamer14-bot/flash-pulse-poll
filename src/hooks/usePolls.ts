import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { PollContent, PollOption, User, Vote, Like } from '@/types/feedTypes';
import { useGeolocation } from '@/hooks/useGeolocation';

export function usePolls() {
  const [polls, setPolls] = useState<PollContent[]>([]);
  const [globalDaily, setGlobalDaily] = useState<PollContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const { getLocationInfo } = useGeolocation();

  // Get optional location for voting (non-blocking)
  const getOptionalLocation = async () => {
    try {
      // Try to get location without blocking the vote
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error('Geolocation not supported'));
          return;
        }

        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 5000, // Short timeout - don't wait too long
          maximumAge: 600000 // 10 minutes cache
        });
      });

      const coords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };

      // Get location info
      const locationInfo = await getLocationInfo(coords.latitude, coords.longitude);
      
      return {
        ...coords,
        country_code: locationInfo.countryCode,
        city: locationInfo.city
      };
    } catch (error) {
      // Silent fail - location is optional
      return null;
    }
  };

  // Helper function to patch a specific poll in state
  const patchPoll = useCallback((pollId: string, updates: Partial<any>) => {
    setPolls(prev => prev.map(poll => 
      poll.id === pollId ? { ...poll, ...updates } : poll
    ));
    
    setGlobalDaily(prev => 
      prev && prev.id === pollId ? { ...prev, ...updates } : prev
    );
  }, []);

  // Helper function to patch global daily poll
  const patchGlobalDaily = useCallback((updates: Partial<any>) => {
    setGlobalDaily(prev => prev ? { ...prev, ...updates } : null);
  }, []);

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

  // Fetch community polls
  const fetchPolls = async () => {
    try {
      setLoading(true);
      // Use RPC with temporal decay for trending polls
      const { data: pollsData, error } = await supabase
        .rpc('get_trending_polls_with_decay', { limit_count: 12 });

      if (error) throw error;

      // Get poll options for each poll
      const pollsWithOptions = await Promise.all((pollsData || []).map(async (poll) => {
        const { data: options } = await supabase
          .from('poll_options')
          .select('*')
          .eq('poll_id', poll.id);
        
        return { ...poll, options: options || [] };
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

      setPolls(processedPolls as any);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching polls:', err);
      setError(err.message);
      toast.error('Error cargando encuestas');
      setPolls([]);
    } finally {
      setLoading(false);
    }
  };

  // Vote on a poll
  const vote = async (pollId: string, optionId: string) => {
    let limitCheck: any = null;
    
    try {
      // Get current poll
      const currentPoll = polls.find(p => p.id === pollId) || 
                         (globalDaily?.id === pollId ? globalDaily : null);
      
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
        
        // Check guest vote limits before proceeding
        const { data } = await supabase
          .rpc('check_guest_vote_limit', { guest_device_id: deviceId });
          
        limitCheck = data;
        
        if (limitCheck && !limitCheck.can_vote) {
          const remainingTime = limitCheck.votes_remaining === 0 ? 
            'mañana' : `${limitCheck.votes_remaining} votos restantes`;
          toast.error(`Límite diario alcanzado. ${remainingTime}. ¡Regístrate para votar sin límites!`);
          return;
        }
        
        if (limitCheck && limitCheck.votes_remaining <= 2) {
          toast.warning(`Solo te quedan ${limitCheck.votes_remaining} votos hoy. ¡Regístrate para más!`);
        }
      }

      // Try to get optional location (non-blocking)
      const locationData = await getOptionalLocation();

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

      const voteData: any = {
        poll_id: pollId,
        option_id: optionId,
        user_id: user?.id,
        device_id: !user ? deviceId : null,
      };

      // Add location data if available
      if (locationData) {
        voteData.latitude = locationData.latitude;
        voteData.longitude = locationData.longitude;
        voteData.country_code = locationData.country_code;
        voteData.city = locationData.city;
      }

      const { error } = await supabase
        .from('votes')
        .insert(voteData);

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

      const successMessage = user ? '¡Voto registrado!' : 
        `¡Voto registrado como invitado!${limitCheck && limitCheck.votes_remaining ? ` ${limitCheck.votes_remaining - 1} votos restantes hoy.` : ''}`;
      toast.success(successMessage);
      
      // No need to refetch - optimistic updates and real-time subscriptions handle the UI
    } catch (err: any) {
      console.error('Error voting:', err);
      
      // Check if it's a duplicate vote error
      const isDuplicateVote = err?.code === '23505' || 
                              err?.message?.includes('duplicate key') ||
                              err?.message?.includes('unique constraint') ||
                              err?.details?.includes('already exists');
      
      if (isDuplicateVote) {
        toast.error('Ya votaste en esta encuesta. Solo se permite un voto por persona.');
      } else {
        toast.error('Error al votar');
      }
      
      // Revert optimistic update without full refetch
      setPolls(prev => prev.map(poll => 
        poll.id === pollId ? { ...poll, user_vote: null } : poll
      ));
      if (globalDaily?.id === pollId) {
        setGlobalDaily(prev => prev ? { ...prev, user_vote: null } : null);
      }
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
        
        // No need to refetch - optimistic updates handle the UI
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
        
        // No need to refetch - optimistic updates handle the UI
      }
    } catch (err: any) {
      console.error('Error liking:', err);
      toast.error('Error al dar like');
      // Revert optimistic update without full refetch
      const currentPoll = polls.find(p => p.id === pollId) || 
                         (globalDaily?.id === pollId ? globalDaily : null);
      const originalLike = currentPoll?.user_like;
      
      setPolls(prev => prev.map(poll => 
        poll.id === pollId ? { ...poll, user_like: originalLike } : poll
      ));
      if (globalDaily?.id === pollId) {
        setGlobalDaily(prev => prev ? { ...prev, user_like: originalLike } : null);
      }
    }
  };

  useEffect(() => {
    fetchGlobalDaily();
    fetchPolls();

    // Set up intelligent real-time subscriptions with specific updates
    const pollsSubscription = supabase
      .channel('polls_realtime')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'polls' },
        (payload) => {
          const updatedPoll = payload.new as any;
          patchPoll(updatedPoll.id, {
            votes_count: updatedPoll.votes_count,
            likes_count: updatedPoll.likes_count,
            comments_count: updatedPoll.comments_count,
            trending_score: updatedPoll.trending_score,
            title: updatedPoll.title,
            description: updatedPoll.description,
            is_active: updatedPoll.is_active
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'votes' },
        (payload) => {
          const vote = payload.new as any;
          // Skip if it's our own vote (optimistic update already handled)
          if (user?.id && vote.user_id === user.id) return;
          
          // Update poll vote count and option vote count
          setPolls(prev => prev.map(poll => {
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
              } as any;
            }
            return poll;
          }));
          
          // Update global daily if it's the same poll
          if (globalDaily?.id === vote.poll_id) {
            setGlobalDaily(prev => {
              if (!prev) return null;
              const updatedOptions = prev.options?.map(option => 
                option.id === vote.option_id 
                  ? { ...option, votes_count: option.votes_count + 1 }
                  : option
              );
              return { 
                ...prev, 
                votes_count: prev.votes_count + 1,
                options: updatedOptions || []
              } as any;
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'likes' },
        (payload) => {
          const like = payload.new as any;
          // Skip if it's our own like (optimistic update already handled)
          if (user?.id && like.user_id === user.id) return;
          
          setPolls(prev => prev.map(poll => 
            poll.id === like.poll_id 
              ? { ...poll, likes_count: poll.likes_count + 1 }
              : poll
          ));
          
          setGlobalDaily(prev => 
            prev && prev.id === like.poll_id 
              ? { ...prev, likes_count: prev.likes_count + 1 }
              : prev
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'likes' },
        (payload) => {
          const like = payload.old as any;
          // Skip if it's our own unlike (optimistic update already handled)
          if (user?.id && like.user_id === user.id) return;
          
          setPolls(prev => prev.map(poll => 
            poll.id === like.poll_id 
              ? { ...poll, likes_count: Math.max(0, poll.likes_count - 1) }
              : poll
          ));
          
          setGlobalDaily(prev => 
            prev && prev.id === like.poll_id 
              ? { ...prev, likes_count: Math.max(0, prev.likes_count - 1) }
              : prev
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'comments' },
        (payload) => {
          const comment = payload.new as any;
          setPolls(prev => prev.map(poll => 
            poll.id === comment.poll_id 
              ? { ...poll, comments_count: poll.comments_count + 1 }
              : poll
          ));
          
          setGlobalDaily(prev => 
            prev && prev.id === comment.poll_id 
              ? { ...prev, comments_count: prev.comments_count + 1 }
              : prev
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'comments' },
        (payload) => {
          const comment = payload.old as any;
          setPolls(prev => prev.map(poll => 
            poll.id === comment.poll_id 
              ? { ...poll, comments_count: Math.max(0, poll.comments_count - 1) }
              : poll
          ));
          
          setGlobalDaily(prev => 
            prev && prev.id === comment.poll_id 
              ? { ...prev, comments_count: Math.max(0, prev.comments_count - 1) }
              : prev
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(pollsSubscription);
    };
  }, [user, patchPoll]);

  return {
    polls,
    globalDaily,
    loading,
    error,
    vote,
    like,
    refetch: () => {
      fetchPolls();
      fetchGlobalDaily();
    }
  };
}