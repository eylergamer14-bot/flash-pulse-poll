import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface RegionOption {
  option_id: string;
  option_text: string;
  option_image: string | null;
  votes: number;
  percentage: number;
}

export interface RegionDetails {
  region_code: string;
  region_name: string;
  is_us_state: boolean;
  total_votes: number;
  options: RegionOption[];
}

export const useRegionDetails = (
  pollId: string | undefined,
  regionCode: string | undefined,
  isUsState: boolean = false
) => {
  return useQuery({
    queryKey: ['region-details', pollId, regionCode, isUsState],
    queryFn: async () => {
      if (!pollId || !regionCode) return null;

      console.log('🔍 Fetching region details:', { pollId, regionCode, isUsState });

      const { data, error } = await supabase
        .rpc('fn_poll_region_details', {
          p_poll_id: pollId,
          p_region_code: regionCode,
          p_is_us_state: isUsState
        });

      if (error) {
        console.error('🔍 Error fetching region details:', error);
        throw error;
      }

      console.log('🔍 Region details received:', data);
      return data as unknown as RegionDetails;
    },
    enabled: !!pollId && !!regionCode,
    staleTime: 30000,
  });
};
