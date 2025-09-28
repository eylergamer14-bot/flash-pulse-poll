import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const usePublicMapboxToken = () => {
  const [mapboxToken, setMapboxToken] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const fetchMapboxToken = async () => {
    try {
      console.log('🗺️ Fetching Mapbox token for user...');
      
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
        console.log('🗺️ Mapbox token fetched successfully:', {
          tokenExists: Boolean(token),
          tokenLength: token?.length || 0,
          tokenPreview: token ? `${token.substring(0, 10)}...` : 'No token'
        });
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
  
  console.log('🗺️ Public Mapbox Token Hook:', {
    loading,
    tokenExists: Boolean(mapboxToken),
    isConfigured: isMapboxConfigured,
    shouldShowMapButton: !loading && isMapboxConfigured
  });

  return {
    mapboxToken,
    isMapboxConfigured: !loading && isMapboxConfigured,
    loading
  };
};