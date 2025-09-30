import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface UseGlobalPollForMapResult {
  pollId: string | undefined;
  isLoading: boolean;
  error: Error | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
}

/**
 * Hook to automatically fetch the active global poll ID
 * If an explicit pollId is provided, use it
 * Otherwise, fetch the most recent active global poll
 */
export const useGlobalPollForMap = (explicitPollId?: string): UseGlobalPollForMapResult => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['global-poll-for-map', explicitPollId],
    queryFn: async () => {
      // If explicit pollId is provided, use it directly
      if (explicitPollId) {
        if (import.meta.env.DEV) {
          console.log('🗺️ useGlobalPollForMap: Using explicit pollId:', explicitPollId);
        }
        return { pollId: explicitPollId, source: 'explicit' };
      }

      // Otherwise, fetch the most recent active global poll
      if (import.meta.env.DEV) {
        console.log('🗺️ useGlobalPollForMap: Fetching active global poll');
      }

      const { data: polls, error: fetchError } = await supabase
        .from('polls')
        .select('id')
        .eq('is_global', true)
        .eq('is_active', true)
        .or('expires_at.is.null,expires_at.gt.now()')
        .order('created_at', { ascending: false })
        .limit(1);

      if (fetchError) {
        console.error('🗺️ Error fetching global poll:', fetchError);
        throw fetchError;
      }

      const pollId = polls?.[0]?.id;
      
      if (import.meta.env.DEV) {
        console.log('🗺️ useGlobalPollForMap: Active global poll fetched:', { 
          pollId, 
          found: !!pollId 
        });
      }

      return { pollId, source: 'fetched' };
    },
    staleTime: 30000, // Cache for 30 seconds
  });

  const status: 'idle' | 'loading' | 'ready' | 'error' = 
    isLoading ? 'loading' 
    : error ? 'error' 
    : data?.pollId ? 'ready' 
    : 'idle';

  return {
    pollId: data?.pollId,
    isLoading,
    error: error as Error | null,
    status
  };
};

