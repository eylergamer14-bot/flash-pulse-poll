import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface PollOptionStat {
  id: string;
  text: string;
  votes: number;
  percentage: number;
}

export const usePollOptionStats = (pollId?: string) => {
  return useQuery({
    queryKey: ['poll-option-stats', pollId],
    queryFn: async () => {
      if (import.meta.env.DEV) {
        console.log('📊 usePollOptionStats queryFn START:', { pollId, enabled: !!pollId });
      }
      
      if (!pollId) {
        if (import.meta.env.DEV) {
          console.log('📊 usePollOptionStats: No pollId provided, returning empty array');
        }
        return [];
      }

      if (import.meta.env.DEV) {
        console.log('📊 usePollOptionStats: Fetching options for poll:', pollId);
      }
      
      // Get all options for this poll with vote counts
      const { data: options, error: optionsError } = await supabase
        .from('poll_options')
        .select('id, text, votes_count')
        .eq('poll_id', pollId)
        .order('order_index');

      if (optionsError) {
        console.error('📊 Error fetching options:', optionsError);
        throw optionsError;
      }

      if (import.meta.env.DEV) {
        console.log('📊 usePollOptionStats: Options fetched successfully:', { 
          count: options?.length || 0, 
          options: options?.map(o => ({ id: o.id, text: o.text, votes_count: o.votes_count })) 
        });
      }

      // Calculate statistics using votes_count from poll_options
      const totalVotes = options?.reduce((sum, opt) => sum + (opt.votes_count || 0), 0) || 0;

      const stats: PollOptionStat[] = options?.map(option => ({
        id: option.id,
        text: option.text,
        votes: option.votes_count || 0,
        percentage: totalVotes > 0 ? ((option.votes_count || 0) / totalVotes) * 100 : 0
      })) || [];

      if (import.meta.env.DEV) {
        console.log('📊 usePollOptionStats: Final stats calculated:', { 
          totalVotes, 
          statsCount: stats.length,
          stats: stats.map(s => ({ id: s.id, text: s.text, votes: s.votes, percentage: s.percentage }))
        });
      }

      return stats;
    },
    enabled: !!pollId,
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Refetch every minute
  });
};
