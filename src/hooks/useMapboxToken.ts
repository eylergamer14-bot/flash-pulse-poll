import { useAppSettings } from '@/hooks/useAppSettings';

export const useMapboxToken = () => {
  const { getSetting, loading } = useAppSettings();
  
  const mapboxToken = getSetting('mapbox_access_token', '');
  const isMapboxConfigured = Boolean(mapboxToken && mapboxToken.trim());
  
  // Debug logging
  console.log('🗺️ Mapbox Token Debug:', {
    loading,
    tokenLength: mapboxToken?.length || 0,
    isConfigured: isMapboxConfigured,
    tokenPreview: mapboxToken ? `${mapboxToken.substring(0, 10)}...` : 'No token'
  });
  
  return {
    mapboxToken,
    isMapboxConfigured,
    loading
  };
};