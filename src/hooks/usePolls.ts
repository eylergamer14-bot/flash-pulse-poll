import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface PollOption {
  id: string;
  poll_id: string;
  text: string;
  image_url?: string;
  votes_count: number;
  order_index: number;
}

export interface Poll {
  id: string;
  user_id: string;
  type: 'poll' | 'versus';
  title: string;
  description?: string;
  category: string;
  image_url?: string;
  is_global: boolean;
  is_sponsored: boolean;
  votes_count: number;
  likes_count: number;
  comments_count: number;
  trending_score: number;
  created_at: string;
  updated_at: string;
  options: PollOption[];
  user?: any;
  user_vote?: any;
  user_like?: any;
}

export function usePolls() {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [globalDaily, setGlobalDaily] = useState<Poll | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
          user: profileData,
          user_vote: userVote,
          user_like: userLike
        });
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
      // First, get polls without trying to join profiles
      const { data: pollsData, error } = await supabase
        .from('polls')
        .select(`
          *,
          options:poll_options(*)
        `)
        .eq('is_global', false)
        .eq('is_active', true)
        .order('trending_score', { ascending: false })
        .limit(20);

      if (error) throw error;

      // Process polls to add user profile and vote/like data
      const processedPolls = await Promise.all((pollsData || []).map(async (poll) => {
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
          user: profileData,
          user_vote: userVote,
          user_like: userLike
        };
      }));

      setPolls(processedPolls);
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
    try {
      const deviceId = localStorage.getItem('guest_device_id') || 
        `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      if (!user) {
        localStorage.setItem('guest_device_id', deviceId);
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

      // Update local state optimistically
      const updatePoll = (poll: Poll) => {
        if (poll.id === pollId) {
          const updatedOptions = poll.options.map(option => ({
            ...option,
            votes_count: option.id === optionId ? option.votes_count + 1 : option.votes_count
          }));
          
          return {
            ...poll,
            options: updatedOptions,
            votes_count: poll.votes_count + 1,
            user_vote: { option_id: optionId }
          };
        }
        return poll;
      };

      setPolls(prev => prev.map(updatePoll));
      if (globalDaily?.id === pollId) {
        setGlobalDaily(prev => prev ? updatePoll(prev) : null);
      }

      toast.success('¡Voto registrado!');
    } catch (err: any) {
      console.error('Error voting:', err);
      toast.error('Error al votar');
    }
  };

  // Like a poll
  const like = async (pollId: string) => {
    if (!user) {
      toast.error('Inicia sesión para dar like');
      return;
    }

    try {
      const { error } = await supabase
        .from('likes')
        .insert({
          poll_id: pollId,
          user_id: user.id,
        });

      if (error) throw error;

      // Update local state optimistically
      const updatePoll = (poll: Poll) => {
        if (poll.id === pollId) {
          return {
            ...poll,
            likes_count: poll.likes_count + 1,
            user_like: { id: 'temp' }
          };
        }
        return poll;
      };

      setPolls(prev => prev.map(updatePoll));
      if (globalDaily?.id === pollId) {
        setGlobalDaily(prev => prev ? updatePoll(prev) : null);
      }

      toast.success('¡Like dado!');
    } catch (err: any) {
      console.error('Error liking:', err);
      toast.error('Error al dar like');
    }
  };

  useEffect(() => {
    fetchGlobalDaily();
    fetchPolls();

    // Set up real-time subscriptions
    const pollsSubscription = supabase
      .channel('polls_changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'polls' },
        () => {
          fetchPolls();
          fetchGlobalDaily();
        }
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'votes' },
        () => {
          fetchPolls();
          fetchGlobalDaily();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(pollsSubscription);
    };
  }, [user]);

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