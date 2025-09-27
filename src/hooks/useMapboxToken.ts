import { useAppSettings } from '@/hooks/useAppSettings';

export const useMapboxToken = () => {
  const { getSetting, loading } = useAppSettings();
  
  const mapboxToken = getSetting('mapbox_access_token', '');
  const isMapboxConfigured = Boolean(mapboxToken && mapboxToken.trim());
  
  return {
    mapboxToken,
    isMapboxConfigured,
    loading
  };
};