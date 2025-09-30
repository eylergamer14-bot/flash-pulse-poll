import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const usePublicMapboxToken = () => {
  const [mapboxToken, setMapboxToken] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const fetchMapboxToken = async () => {
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('setting_value')
        .eq('setting_key', 'mapbox_access_token')
        .single();

      if (error) {
        console.error('🗺️ Error fetching Mapbox token:', error);
        setMapboxToken('');
      } else {
        const rawToken = data?.setting_value;
        const token = typeof rawToken === 'string' ? rawToken : '';
        setMapboxToken(token);
      }
    } catch (error) {
      console.error('🗺️ Unexpected error fetching Mapbox token:', error);
      setMapboxToken('');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMapboxToken();
  }, []);

  const isMapboxConfigured = Boolean(mapboxToken && mapboxToken.trim());

  return {
    mapboxToken,
    isMapboxConfigured: !loading && isMapboxConfigured,
    loading
  };
};