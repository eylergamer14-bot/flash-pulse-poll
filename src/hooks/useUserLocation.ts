import { useState, useCallback } from 'react';

interface UserLocation {
  latitude: number;
  longitude: number;
  country_code?: string;
  city?: string;
}

interface LocationState {
  location: UserLocation | null;
  loading: boolean;
  error: string | null;
  hasPermission: boolean | null;
}

export const useUserLocation = () => {
  const [state, setState] = useState<LocationState>({
    location: null,
    loading: false,
    error: null,
    hasPermission: null
  });

  const requestLocation = useCallback(async (): Promise<UserLocation | null> => {
    if (!navigator.geolocation) {
      setState(prev => ({ ...prev, error: 'Geolocalización no soportada' }));
      return null;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 10000,
          enableHighAccuracy: false,
          maximumAge: 300000 // 5 minutes cache
        });
      });

      const location: UserLocation = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };

      setState(prev => ({ 
        ...prev, 
        location, 
        loading: false, 
        hasPermission: true 
      }));

      return location;
    } catch (error) {
      let errorMessage = 'Error obteniendo ubicación';
      
      if (error instanceof GeolocationPositionError) {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Permisos de ubicación denegados';
            setState(prev => ({ ...prev, hasPermission: false }));
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Ubicación no disponible';
            break;
          case error.TIMEOUT:
            errorMessage = 'Tiempo de espera agotado';
            break;
        }
      }

      setState(prev => ({ 
        ...prev, 
        error: errorMessage, 
        loading: false 
      }));
      
      return null;
    }
  }, []);

  return {
    ...state,
    requestLocation
  };
};