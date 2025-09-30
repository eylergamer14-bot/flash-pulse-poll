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
      if (import.meta.env.DEV) {
        console.log('🗺️ useChoroplethData queryFn START:', { pollId, enabled: !!pollId });
      }
      
      if (!pollId) {
        if (import.meta.env.DEV) {
          console.log('🗺️ useChoroplethData: No pollId provided, returning null');
        }
        return null;
      }

      if (import.meta.env.DEV) {
        console.log('🗺️ useChoroplethData: Calling RPC fn_poll_choropleth_geojson with pollId:', pollId);
      }

      const { data, error } = await supabase
        .rpc('fn_poll_choropleth_geojson', { p_poll_id: pollId });

      if (error) {
        console.error('🗺️ Error fetching choropleth data:', error);
        throw error;
      }

      if (import.meta.env.DEV) {
        console.log('🗺️ useChoroplethData: RPC call successful, processing data:', { 
          hasData: !!data,
          dataType: typeof data,
          dataKeys: data ? Object.keys(data) : null
        });
      }

      const typedData = data as unknown as ChoroplethData;
      
      if (import.meta.env.DEV) {
        const worldCount = typedData?.world?.features?.length || 0;
        const usCount = typedData?.us?.features?.length || 0;
        
        console.log('🗺️ useChoroplethData: Final choropleth data:', { 
          worldFeatures: worldCount,
          usFeatures: usCount,
          sampleWorldFeature: typedData?.world?.features?.[0]?.properties,
          sampleUsFeature: typedData?.us?.features?.[0]?.properties
        });
        
        // Log when no data is returned
        if (worldCount === 0 && usCount === 0) {
          console.log(`🗺️ No choropleth data for pollId ${pollId}`);
        }
      }
      
      return typedData;
    },
    enabled: !!pollId,
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Refetch every minute for real-time updates
  });
};
