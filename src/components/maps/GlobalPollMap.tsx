import React, { useEffect, useRef, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useMapboxToken } from '@/hooks/useMapboxToken';
import { useMapData } from '@/hooks/useMapData';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSkeleton } from '@/components/ui/skeletons';
import { MapLegend } from './MapLegend';
import { MapStatsPanel } from './MapStatsPanel';

interface GlobalPollMapProps {
  pollId?: string;
}

export const GlobalPollMap = ({ pollId }: GlobalPollMapProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const { mapboxToken, isMapboxConfigured, loading: tokenLoading } = useMapboxToken();
  const { voteData, loading: dataLoading, error } = useMapData(pollId);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);

  // Color palette for different poll options
  const getOptionColor = useCallback((optionText: string) => {
    const colors = [
      '#3B82F6', // blue
      '#EF4444', // red
      '#10B981', // emerald
      '#F59E0B', // amber
      '#8B5CF6', // violet
      '#EC4899', // pink
      '#06B6D4', // cyan
      '#84CC16', // lime
    ];
    
    // Create a simple hash from the option text to consistently assign colors
    const hash = optionText.split('').reduce((acc, char) => {
      return char.charCodeAt(0) + ((acc << 5) - acc);
    }, 0);
    
    return colors[Math.abs(hash) % colors.length];
  }, []);

  const handleToggleOption = (optionText: string) => {
    setSelectedOptions(prev => 
      prev.includes(optionText)
        ? prev.filter(opt => opt !== optionText)
        : [...prev, optionText]
    );
  };

  // Clear existing markers
  const clearMarkers = () => {
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];
  };

  // Add markers to map with simplified logic
  const addMarkersToMap = useCallback(() => {
    if (!map.current || !voteData || voteData.length === 0) {
      console.log('🗺️ [DEBUG] Cannot add markers - map:', !!map.current, 'voteData:', voteData?.length);
      return;
    }
    
    clearMarkers();
    
    // Filter votes based on selected options
    const filteredVotes = selectedOptions.length > 0 
      ? voteData.filter(vote => selectedOptions.includes(vote.option_text))
      : voteData;

    console.log('🗺️ [DEBUG] Adding markers - Total votes:', voteData.length, 'Filtered:', filteredVotes.length);

    // Group votes by exact location to handle overlapping markers
    const locationGroups = new Map<string, typeof filteredVotes>();
    
    filteredVotes.forEach((vote) => {
      if (vote.latitude && vote.longitude) {
        const locationKey = `${vote.latitude},${vote.longitude}`;
        if (!locationGroups.has(locationKey)) {
          locationGroups.set(locationKey, []);
        }
        locationGroups.get(locationKey)!.push(vote);
      }
    });

    console.log('🗺️ [DEBUG] Location groups:', locationGroups.size);

    // Add markers for each location group
    let markerCount = 0;
    locationGroups.forEach((votes, locationKey) => {
      const [lat, lng] = locationKey.split(',').map(Number);
      
      // Apply circular offset for overlapping votes
      votes.forEach((vote, index) => {
        const color = getOptionColor(vote.option_text);
        console.log('🗺️ [DEBUG] Creating marker - Option:', vote.option_text, 'Color:', color);
        
        // Calculate offset in a circle pattern for overlapping markers
        let offsetLat = lat;
        let offsetLng = lng;
        
        if (votes.length > 1) {
          const offsetRadius = 0.01; // ~1km offset for better visibility
          const angle = (index / votes.length) * 2 * Math.PI;
          offsetLat = lat + Math.cos(angle) * offsetRadius;
          offsetLng = lng + Math.sin(angle) * offsetRadius;
        }
        
        const el = document.createElement('div');
        el.className = 'vote-marker';
        el.style.cssText = `
          background-color: ${color};
          width: 20px;
          height: 20px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          cursor: pointer;
          transition: all 0.2s ease;
          position: relative;
        `;
        
        // Add hover effects
        el.addEventListener('mouseenter', () => {
          el.style.transform = 'scale(1.5)';
          el.style.zIndex = '1000';
        });
        el.addEventListener('mouseleave', () => {
          el.style.transform = 'scale(1)';
          el.style.zIndex = 'auto';
        });

        // Create popup with vote information
        const popup = new mapboxgl.Popup({ 
          offset: 25,
          closeButton: true,
          closeOnClick: false
        }).setHTML(`
          <div class="p-3 min-w-[180px]">
            <div class="flex items-center gap-2 mb-2">
              <div class="w-3 h-3 rounded-full" style="background-color: ${color}"></div>
              <p class="font-medium text-sm">${vote.option_text}</p>
            </div>
            <p class="text-xs text-gray-600 mb-1">${vote.city || 'Ubicación desconocida'}</p>
            <p class="text-xs text-gray-500">${vote.country || ''}</p>
            ${votes.length > 1 ? `<p class="text-xs text-gray-400 mt-2">${votes.length} votos en esta ubicación</p>` : ''}
          </div>
        `);

        try {
          const marker = new mapboxgl.Marker(el)
            .setLngLat([offsetLng, offsetLat])
            .setPopup(popup)
            .addTo(map.current!);
            
          markersRef.current.push(marker);
          markerCount++;
        } catch (error) {
          console.error('🗺️ Error adding marker:', error);
        }
      });
    });
    
    console.log('🗺️ [DEBUG] Total markers added to map:', markerCount);
  }, [voteData, selectedOptions, getOptionColor]);

  useEffect(() => {
    // Verificaciones antes de inicializar (permitir inicialización sin datos)
    if (!mapContainer.current || 
        map.current || 
        !isMapboxConfigured || 
        !mapboxToken ||
        dataLoading) {
      console.log('🗺️ [DEBUG] Map initialization blocked:', { 
        hasContainer: !!mapContainer.current, 
        hasMap: !!map.current, 
        isConfigured: isMapboxConfigured,
        hasToken: !!mapboxToken,
        dataLoading 
      });
      return;
    }

    // Delay de seguridad para asegurar que el DOM esté completamente renderizado
    const initTimeout = setTimeout(() => {
      if (!mapContainer.current) {
        return;
      }

      try {
        // Set Mapbox access token
        mapboxgl.accessToken = mapboxToken;
        
        // Initialize map
        map.current = new mapboxgl.Map({
          container: mapContainer.current,
          style: 'mapbox://styles/mapbox/light-v11',
          projection: 'globe',
          zoom: 8,
          center: [-74.0858, 4.6044], // Center on Bogotá where the votes are
          pitch: 0,
          antialias: true
        });

        // Add navigation controls
        map.current.addControl(
          new mapboxgl.NavigationControl({
            visualizePitch: true,
          }),
          'top-right'
        );

        // Add fullscreen control
        map.current.addControl(new mapboxgl.FullscreenControl(), 'top-right');

        // Add atmosphere effects when style loads
        map.current.on('style.load', () => {
          map.current?.setFog({
            color: 'rgb(255, 255, 255)',
            'high-color': 'rgb(200, 200, 225)',
            'horizon-blend': 0.2,
          });
        });

        // Handle errors
        map.current.on('error', (e) => {
          console.error('🗺️ Map error:', e);
        });

      } catch (error) {
        console.error('🗺️ Failed to initialize map:', error);
      }
    }, 50);

    // Cleanup
    return () => {
      clearTimeout(initTimeout);
      clearMarkers();
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [mapboxToken, isMapboxConfigured, dataLoading, voteData]);

  // Separate effect for handling marker updates
  useEffect(() => {
    if (!map.current || !voteData || voteData.length === 0) {
      console.log('🗺️ [DEBUG] Marker update effect - Not ready:', { hasMap: !!map.current, voteCount: voteData?.length });
      return;
    }
    
    console.log('🗺️ [DEBUG] Marker update effect triggered - Map loaded:', map.current?.loaded());
    
    // Esperar a que el mapa esté completamente cargado antes de agregar marcadores
    const addMarkersWhenReady = () => {
      if (map.current?.loaded()) {
        console.log('🗺️ [DEBUG] Map is loaded, adding markers immediately');
        addMarkersToMap();
      } else if (map.current) {
        console.log('🗺️ [DEBUG] Map not loaded yet, waiting for load event');
        
        // Usar 'on' en vez de 'once' para mejor manejo
        const onLoad = () => {
          console.log('🗺️ [DEBUG] Map load event fired, adding markers now');
          addMarkersToMap();
        };
        
        map.current.on('load', onLoad);
        
        // Fallback: Si después de 2 segundos no carga, intentar igual
        const fallbackTimeout = setTimeout(() => {
          if (map.current && voteData.length > 0) {
            console.log('🗺️ [DEBUG] Fallback timeout: forcing marker addition');
            addMarkersToMap();
          }
        }, 2000);
        
        // Cleanup
        return () => {
          if (map.current) {
            map.current.off('load', onLoad);
          }
          clearTimeout(fallbackTimeout);
        };
      }
    };
    
    const timeoutId = setTimeout(addMarkersWhenReady, 100);
    return () => clearTimeout(timeoutId);
  }, [voteData, selectedOptions, addMarkersToMap]);

  if (tokenLoading || dataLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center space-x-2">
            <LoadingSkeleton />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!pollId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Selecciona una Encuesta</CardTitle>
          <CardDescription>
            Elige una encuesta para ver los votos geolocalizados en el mapa.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!isMapboxConfigured) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Mapa no disponible</CardTitle>
          <CardDescription>
            El mapa requiere configuración de Mapbox en el panel de administración.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Error al cargar el mapa</CardTitle>
          <CardDescription>
            {error}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!voteData || voteData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Sin Datos de Ubicación</CardTitle>
          <CardDescription>
            Aún no hay votos con geolocalización para esta encuesta.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Mapa de Votaciones</h2>
          <p className="text-sm text-muted-foreground">
            Explora dónde está votando la gente
          </p>
        </div>
        {voteData && (
          <Badge variant="secondary">
            {selectedOptions.length > 0 
              ? `${voteData.filter(v => selectedOptions.includes(v.option_text)).length} de ${voteData.length} votos`
              : `${voteData.length} votos geolocalizados`
            }
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Map */}
        <div className="lg:col-span-2">
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <div 
                ref={mapContainer} 
                className="w-full h-[500px] relative" 
                style={{ 
                  minHeight: '500px',
                  background: '#f8f9fa'
                }}
              />
            </CardContent>
          </Card>
        </div>

        {/* Legend */}
        <div className="lg:col-span-1">
          <MapLegend 
            voteData={voteData || []}
            selectedOptions={selectedOptions}
            onToggleOption={handleToggleOption}
            getOptionColor={getOptionColor}
          />
        </div>

        {/* Stats */}
        <div className="lg:col-span-1">
          <MapStatsPanel 
            voteData={voteData || []}
            selectedOptions={selectedOptions}
          />
        </div>
      </div>
    </div>
  );
};