import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface VoteLocation {
  id: string;
  option_text: string;
  latitude: number | null;
  longitude: number | null;
  city: string | null;
  country: string | null;
  created_at: string;
}

export const useMapData = (pollId?: string) => {
  const [voteData, setVoteData] = useState<VoteLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchVoteData = async () => {
      if (!pollId) {
        console.log('🗺️ useMapData: No pollId provided');
        setVoteData([]);
        setLoading(false);
        return;
      }

      try {
        console.log('🗺️ useMapData: Fetching vote data for poll:', pollId);
        setLoading(true);
        setError(null);

        const { data, error: supabaseError } = await supabase
          .from('votes')
          .select(`
            id,
            created_at,
            latitude,
            longitude,
            city,
            country_code,
            poll_options!inner(
              text
            )
          `)
          .eq('poll_id', pollId)
          .not('latitude', 'is', null)
          .not('longitude', 'is', null);

        if (supabaseError) {
          console.error('🗺️ useMapData: Supabase error:', supabaseError);
          setError('Error al cargar datos de votación');
          return;
        }

        console.log('🗺️ useMapData: Raw vote data:', data);

        // Transform data to match our interface
        const transformedData: VoteLocation[] = (data || []).map(vote => ({
          id: vote.id,
          option_text: vote.poll_options?.text || 'Opción desconocida',
          latitude: vote.latitude ? Number(vote.latitude) : null,
          longitude: vote.longitude ? Number(vote.longitude) : null,
          city: vote.city,
          country: vote.country_code,
          created_at: vote.created_at
        }));

        console.log('🗺️ useMapData: Transformed data:', transformedData);
        setVoteData(transformedData);
      } catch (err) {
        console.error('🗺️ useMapData: Unexpected error:', err);
        setError('Error inesperado al cargar datos');
      } finally {
        setLoading(false);
      }
    };

    fetchVoteData();
  }, [pollId]);

  return {
    voteData,
    loading,
    error,
    refetch: () => {
      if (pollId) {
        setLoading(true);
        // Re-trigger the effect by updating a dependency
      }
    }
  };
};