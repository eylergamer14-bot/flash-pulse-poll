import { useAppSettings } from '@/hooks/useAppSettings';

export const useMapboxToken = () => {
  const { getSetting, loading } = useAppSettings();
  
  const mapboxToken = getSetting('mapbox_access_token', '');
  const isMapboxConfigured = Boolean(mapboxToken && mapboxToken.trim());
  
  // Enhanced debug logging
  console.log('🗺️ Mapbox Token Debug:', {
    loading,
    tokenExists: Boolean(mapboxToken),
    tokenLength: mapboxToken?.length || 0,
    isConfigured: isMapboxConfigured,
    tokenPreview: mapboxToken ? `${mapboxToken.substring(0, 10)}...` : 'No token',
    rawToken: mapboxToken
  });
  
  // Only return true when we're not loading AND token is valid
  const shouldShowMapButton = !loading && isMapboxConfigured;
  
  console.log('🗺️ Map Button Should Show:', shouldShowMapButton);
  
  return {
    mapboxToken,
    isMapboxConfigured: shouldShowMapButton,
    loading
  };
};