import { useState, useEffect } from 'react';

interface LocationData {
  latitude: number;
  longitude: number;
  country_code?: string;
  city?: string;
}

interface GeolocationError {
  code: number;
  message: string;
}

export const useUserLocation = () => {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<GeolocationError | null>(null);

  const getCurrentLocation = (): Promise<LocationData> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject({ code: 0, message: 'Geolocation not supported' });
        return;
      }

      setLoading(true);
      setError(null);

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          
          try {
            // Try to get location details from a reverse geocoding service
            const locationData: LocationData = {
              latitude,
              longitude,
            };

            // Optional: Try to get city and country from reverse geocoding
            // For now, we'll use a simple approximation based on coordinates
            try {
              const response = await fetch(
                `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=es`
              );
              
              if (response.ok) {
                const geoData = await response.json();
                locationData.city = geoData.city || geoData.locality;
                locationData.country_code = geoData.countryCode;
              }
            } catch (geoError) {
              // If reverse geocoding fails, just use coordinates
              console.warn('Reverse geocoding failed:', geoError);
            }

            setLocation(locationData);
            setLoading(false);
            resolve(locationData);
          } catch (err: any) {
            const error = { code: 3, message: err.message || 'Failed to process location' };
            setError(error);
            setLoading(false);
            reject(error);
          }
        },
        (err) => {
          const error = { code: err.code, message: err.message };
          setError(error);
          setLoading(false);
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000, // Cache for 5 minutes
        }
      );
    });
  };

  const requestLocation = async (): Promise<LocationData | null> => {
    try {
      return await getCurrentLocation();
    } catch (err) {
      console.error('Location request failed:', err);
      return null;
    }
  };

  useEffect(() => {
    // Auto-request location on mount if user has previously granted permission
    if (navigator.permissions) {
      navigator.permissions.query({ name: 'geolocation' }).then((result) => {
        if (result.state === 'granted') {
          requestLocation();
        }
      });
    }
  }, []);

  return {
    location,
    loading,
    error,
    requestLocation,
    hasLocation: !!location,
  };
};