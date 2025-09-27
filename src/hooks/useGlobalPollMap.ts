import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface MapVote {
  id: string;
  latitude: number;
  longitude: number;
  country_code?: string;
  city?: string;
  option_id: string;
  created_at: string;
}

interface MapData {
  votes: MapVote[];
  poll: {
    id: string;
    title: string;
    options: Array<{
      id: string;
      text: string;
    }>;
  } | null;
}

export const useGlobalPollMap = () => {
  const [mapData, setMapData] = useState<MapData>({ votes: [], poll: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMapData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      console.log('🔍 Buscando encuesta global activa...');
      
      // First try to get from global_polls table
      const { data: globalPollFromTable, error: globalPollError } = await supabase
        .rpc('get_current_global_poll');
      
      console.log('📊 Resultado de global_polls:', { globalPollFromTable, globalPollError });
      
      let globalPoll = null;
      
      if (globalPollFromTable && globalPollFromTable.length > 0) {
        globalPoll = globalPollFromTable[0];
        console.log('✅ Encuesta global encontrada en global_polls:', globalPoll);
      } else {
        // Fallback: try regular polls table with is_global = true
        console.log('🔄 Buscando en tabla polls...');
        const { data: pollsData, error: pollError } = await supabase
          .from('polls')
          .select(`
            id,
            title,
            options:poll_options(id, text)
          `)
          .eq('is_global', true)
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();
        
        if (pollError) {
          console.warn('⚠️ No se encontró encuesta global en polls:', pollError);
        } else {
          globalPoll = pollsData;
          console.log('✅ Encuesta global encontrada en polls:', globalPoll);
        }
      }
      
      if (!globalPoll) {
        console.log('ℹ️ No hay encuesta global activa');
        setMapData({ votes: [], poll: null });
        return;
      }

      // Get votes with location data for this poll
      const { data: votes, error: votesError } = await supabase
        .from('votes')
        .select('id, latitude, longitude, country_code, city, option_id, created_at')
        .eq('poll_id', globalPoll.id)
        .not('latitude', 'is', null)
        .not('longitude', 'is', null);

      if (votesError) {
        console.error('Error fetching votes:', votesError);
        setError('Error cargando datos del mapa');
        return;
      }

      setMapData({
        poll: globalPoll,
        votes: votes || []
      });
    } catch (err) {
      console.error('Error in fetchMapData:', err);
      setError('Error de conexión');
    } finally {
      setLoading(false);
    }
  }, []);

  // Subscribe to real-time vote updates
  useEffect(() => {
    fetchMapData();

    const channel = supabase
      .channel('map-votes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'votes',
          filter: 'latitude=not.is.null'
        },
        () => {
          // Refetch map data when new votes with location are added
          fetchMapData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchMapData]);

  return {
    mapData,
    loading,
    error,
    refetch: fetchMapData
  };
};