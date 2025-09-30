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
      
      // Get all options for this poll
      const { data: options, error: optionsError } = await supabase
        .from('poll_options')
        .select('id, text')
        .eq('poll_id', pollId)
        .order('order_index');

      if (optionsError) {
        console.error('📊 Error fetching options:', optionsError);
        throw optionsError;
      }

      if (import.meta.env.DEV) {
        console.log('📊 usePollOptionStats: Options fetched successfully:', { 
          count: options?.length || 0, 
          options: options?.map(o => ({ id: o.id, text: o.text })) 
        });
        console.log('📊 usePollOptionStats: Fetching votes for poll:', pollId);
      }

      // Get vote counts for each option
      const { data: votes, error: votesError } = await supabase
        .from('votes')
        .select('option_id')
        .eq('poll_id', pollId);

      if (votesError) {
        console.error('📊 Error fetching votes:', votesError);
        throw votesError;
      }

      if (import.meta.env.DEV) {
        console.log('📊 usePollOptionStats: Votes fetched successfully:', { 
          count: votes?.length || 0,
          sampleVotes: votes?.slice(0, 3) 
        });
      }

      // Calculate statistics
      const totalVotes = votes?.length || 0;
      const voteCounts = new Map<string, number>();

      votes?.forEach(vote => {
        const count = voteCounts.get(vote.option_id) || 0;
        voteCounts.set(vote.option_id, count + 1);
      });

      const stats: PollOptionStat[] = options?.map(option => ({
        id: option.id,
        text: option.text,
        votes: voteCounts.get(option.id) || 0,
        percentage: totalVotes > 0 ? ((voteCounts.get(option.id) || 0) / totalVotes) * 100 : 0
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
