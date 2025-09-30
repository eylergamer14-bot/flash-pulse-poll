import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ChoroplethFeatureProperties {
  region_code: string;
  region_name: string;
  winner_option_id: string;
  winner_option_text: string;
  winner_pct: number;
  winner_votes: number;
  total_votes: number;
}

export interface ChoroplethFeature {
  type: 'Feature';
  id: string;
  properties: ChoroplethFeatureProperties;
  geometry: any;
}

export interface ChoroplethCollection {
  type: 'FeatureCollection';
  features: ChoroplethFeature[];
}

export interface PollOptionStat {
  id: string;
  text: string;
  votes: number;
  percentage: number;
}

export interface ChoroplethData {
  world: ChoroplethCollection;
  us: ChoroplethCollection;
}

export const useChoroplethData = (pollId?: string) => {
  return useQuery({
    queryKey: ['choropleth', pollId],
    queryFn: async () => {
      if (!pollId) return null;

      const { data, error } = await supabase
        .rpc('fn_poll_choropleth_geojson', { p_poll_id: pollId });

      if (error) {
        console.error('🗺️ Error fetching choropleth data:', error);
        throw error;
      }

      const typedData = data as unknown as ChoroplethData;
      return typedData;
    },
    enabled: !!pollId,
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Refetch every minute for real-time updates
  });
};
