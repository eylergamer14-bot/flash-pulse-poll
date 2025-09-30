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
  optionStats: PollOptionStat[];
}

const calculateOptionStats = (data: { world: ChoroplethCollection; us: ChoroplethCollection }): PollOptionStat[] => {
  const voteCounts = new Map<string, { votes: number; text: string }>();
  let totalVotes = 0;
  
  // Sum votes from all regions (world + US)
  const allFeatures = [...(data.world?.features || []), ...(data.us?.features || [])];
  
  allFeatures.forEach(feature => {
    const winnerId = feature.properties.winner_option_id;
    const winnerText = feature.properties.winner_option_text;
    const votes = feature.properties.winner_votes || 0;
    
    const current = voteCounts.get(winnerId) || { votes: 0, text: winnerText };
    voteCounts.set(winnerId, { 
      votes: current.votes + votes, 
      text: winnerText 
    });
    totalVotes += votes;
  });
  
  // Convert to array with percentages
  return Array.from(voteCounts.entries())
    .map(([id, { votes, text }]) => ({
      id,
      text,
      votes,
      percentage: totalVotes > 0 ? (votes / totalVotes) * 100 : 0
    }))
    .sort((a, b) => b.votes - a.votes);
};

export const useChoroplethData = (pollId?: string) => {
  return useQuery({
    queryKey: ['choropleth', pollId],
    queryFn: async () => {
      if (!pollId) return null;

      console.log('🗺️ Fetching choropleth data for poll:', pollId);

      const { data, error } = await supabase
        .rpc('fn_poll_choropleth_geojson', { p_poll_id: pollId });

      if (error) {
        console.error('🗺️ Error fetching choropleth data:', error);
        throw error;
      }

      const rawData = data as unknown as { world: ChoroplethCollection; us: ChoroplethCollection };
      const optionStats = calculateOptionStats(rawData);
      
      const typedData: ChoroplethData = {
        ...rawData,
        optionStats
      };
      
      console.log('🗺️ Choropleth data received:', {
        worldFeatures: typedData?.world?.features?.length || 0,
        usFeatures: typedData?.us?.features?.length || 0,
        optionStats: optionStats.length
      });

      return typedData;
    },
    enabled: !!pollId,
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Refetch every minute for real-time updates
  });
};
