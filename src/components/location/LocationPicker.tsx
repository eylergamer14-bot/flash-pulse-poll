import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, MapPin, Globe, AlertCircle } from 'lucide-react';
import { useGeolocation } from '@/hooks/useGeolocation';
import { toast } from 'sonner';

interface LocationInfo {
  country: string;
  countryCode: string | null;
  region: string | null;
  city: string | null;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
}

interface LocationPickerProps {
  onLocationSelect: (location: LocationInfo) => void;
  selectedLocation?: LocationInfo | null;
  showGlobalOption?: boolean;
}

export function LocationPicker({ 
  onLocationSelect, 
  selectedLocation, 
  showGlobalOption = true 
}: LocationPickerProps) {
  const { coordinates, loading, error, requestLocation, getLocationInfo } = useGeolocation();
  const [gettingLocationInfo, setGettingLocationInfo] = useState(false);

  const handleAutoDetect = async () => {
    try {
      const coords = await requestLocation();
      if (coords) {
        setGettingLocationInfo(true);
        const locationInfo = await getLocationInfo(coords.latitude, coords.longitude);
        
        const fullLocationInfo: LocationInfo = {
          ...locationInfo,
          coordinates: coords
        };
        
        onLocationSelect(fullLocationInfo);
        toast.success(`Ubicación detectada: ${locationInfo.city || locationInfo.region || locationInfo.country}`);
      }
    } catch (error) {
      toast.error('No se pudo obtener la ubicación');
    } finally {
      setGettingLocationInfo(false);
    }
  };

  const handleGlobalSelect = () => {
    onLocationSelect({
      country: 'Global',
      countryCode: null,
      region: null,
      city: null
    });
    toast.success('Encuesta configurada como global');
  };

  const formatLocationDisplay = (location: LocationInfo) => {
    if (location.country === 'Global') {
      return 'Global';
    }
    
    const parts = [location.city, location.region, location.country].filter(Boolean);
    return parts.join(', ');
  };

  return (
    <div className="space-y-4">
      <div className="text-sm font-medium">Ubicación de la encuesta</div>
      
      {/* Current Selection */}
      {selectedLocation && (
        <Card className="p-3">
          <div className="flex items-center gap-2">
            {selectedLocation.country === 'Global' ? (
              <Globe className="h-4 w-4 text-blue-500" />
            ) : (
              <MapPin className="h-4 w-4 text-green-500" />
            )}
            <span className="font-medium">{formatLocationDisplay(selectedLocation)}</span>
            <Badge variant="secondary" className="ml-auto">
              Seleccionada
            </Badge>
          </div>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col gap-2">
        {/* Auto-detect location */}
        <Button
          variant="outline"
          onClick={handleAutoDetect}
          disabled={loading || gettingLocationInfo}
          className="w-full justify-start"
        >
          {loading || gettingLocationInfo ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <MapPin className="h-4 w-4 mr-2" />
          )}
          {loading ? 'Obteniendo ubicación...' : 
           gettingLocationInfo ? 'Procesando ubicación...' : 
           'Detectar mi ubicación'}
        </Button>

        {/* Global option */}
        {showGlobalOption && (
          <Button
            variant="outline"
            onClick={handleGlobalSelect}
            className="w-full justify-start"
          >
            <Globe className="h-4 w-4 mr-2" />
            Hacer encuesta global
          </Button>
        )}
      </div>

      {/* Error display */}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-lg text-sm">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Info note */}
      <div className="text-xs text-muted-foreground">
        Las encuestas con ubicación específica aparecerán más destacadas para usuarios de esa zona.
        Las encuestas globales son visibles para todos los usuarios.
      </div>
    </div>
  );
}