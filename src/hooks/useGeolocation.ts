import { useState, useEffect } from 'react';

interface GeolocationCoordinates {
  latitude: number;
  longitude: number;
  accuracy: number;
}

interface GeolocationState {
  coordinates: GeolocationCoordinates | null;
  loading: boolean;
  error: string | null;
  permission: 'granted' | 'denied' | 'prompt' | null;
}

export function useGeolocation(autoRequest: boolean = false) {
  const [state, setState] = useState<GeolocationState>({
    coordinates: null,
    loading: false,
    error: null,
    permission: null
  });

  // Check if geolocation is supported
  const isSupported = typeof navigator !== 'undefined' && 'geolocation' in navigator;

  // Request location permission and get coordinates
  const requestLocation = async () => {
    if (!isSupported) {
      setState(prev => ({
        ...prev,
        error: 'Geolocalización no soportada en este navegador'
      }));
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        });
      });

      setState(prev => ({
        ...prev,
        coordinates: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        },
        loading: false,
        permission: 'granted'
      }));

      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy
      };
    } catch (error) {
      let errorMessage = 'Error al obtener ubicación';
      
      if (error instanceof GeolocationPositionError) {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Permiso de ubicación denegado';
            setState(prev => ({ ...prev, permission: 'denied' }));
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Ubicación no disponible';
            break;
          case error.TIMEOUT:
            errorMessage = 'Tiempo de espera agotado al obtener ubicación';
            break;
        }
      }

      setState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage
      }));
      
      throw new Error(errorMessage);
    }
  };

  // Get country/region from coordinates (basic implementation)
  const getLocationInfo = async (lat: number, lng: number) => {
    try {
      // This is a basic implementation using a free API
      // In production, you might want to use a more robust service
      const response = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=es`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch location info');
      }
      
      const data = await response.json();
      return {
        country: data.countryName || 'Desconocido',
        countryCode: data.countryCode || null,
        region: data.principalSubdivision || null,
        city: data.city || data.locality || null
      };
    } catch (error) {
      console.error('Error getting location info:', error);
      return {
        country: 'Desconocido',
        countryCode: null,
        region: null,
        city: null
      };
    }
  };

  // Auto-request location on mount if enabled
  useEffect(() => {
    if (autoRequest && isSupported) {
      requestLocation().catch(console.error);
    }
  }, [autoRequest, isSupported]);

  return {
    ...state,
    isSupported,
    requestLocation,
    getLocationInfo
  };
}