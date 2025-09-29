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
      if (!pollId) return [];

      console.log('📊 Fetching poll option stats for:', pollId);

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

      // Get vote counts for each option
      const { data: votes, error: votesError } = await supabase
        .from('votes')
        .select('option_id')
        .eq('poll_id', pollId);

      if (votesError) {
        console.error('📊 Error fetching votes:', votesError);
        throw votesError;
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

      console.log('📊 Poll option stats:', stats);

      return stats;
    },
    enabled: !!pollId,
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Refetch every minute
  });
};
