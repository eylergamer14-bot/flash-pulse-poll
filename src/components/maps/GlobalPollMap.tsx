import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useMapboxToken } from '@/hooks/useMapboxToken';
import { useMapData } from '@/hooks/useMapData';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LoadingSkeleton } from '@/components/ui/skeletons';
import { MapStatsPanel } from './MapStatsPanel';
import { MapLegend } from './MapLegend';
import { BarChart3, Map, Activity, Globe } from 'lucide-react';

interface GlobalPollMapProps {
  pollId?: string;
}

export const GlobalPollMap = ({ pollId }: GlobalPollMapProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'markers' | 'stats'>('markers');
  const { mapboxToken, isMapboxConfigured, loading: tokenLoading } = useMapboxToken();
  const { voteData, loading: dataLoading, error } = useMapData(pollId);

  // Debug pollId and data
  console.log('🗺️ GlobalPollMap Debug:', {
    pollId,
    hasToken: !!mapboxToken,
    isConfigured: isMapboxConfigured,
    tokenLoading,
    dataLoading,
    voteDataLength: voteData?.length || 0,
    error
  });

  // Helper function to get color for each option
  const getOptionColor = (optionText: string, index: number) => {
    const colors = [
      '#3b82f6', // blue
      '#ef4444', // red  
      '#10b981', // green
      '#f59e0b', // yellow
      '#8b5cf6', // purple
      '#ec4899', // pink
    ];
    return colors[index % colors.length];
  };

  // Filter vote data based on selected option
  const filteredVoteData = selectedOption 
    ? voteData.filter(vote => vote.option_text === selectedOption)
    : voteData;

  // Clear existing markers
  const clearMarkers = () => {
    markers.current.forEach(marker => marker.remove());
    markers.current = [];
  };

  // Add enhanced markers to map
  const addMarkersToMap = () => {
    if (!map.current || !voteData.length) return;

    clearMarkers();

    // Get unique options for coloring
    const uniqueOptions = [...new Set(voteData.map(vote => vote.option_text))];

    filteredVoteData.forEach((vote) => {
      if (vote.latitude && vote.longitude) {
        const optionIndex = uniqueOptions.indexOf(vote.option_text);
        const color = getOptionColor(vote.option_text, optionIndex);

        // Create enhanced marker element
        const el = document.createElement('div');
        el.className = 'vote-marker enhanced-marker';
        el.style.cssText = `
          background: ${color};
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 2px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          cursor: pointer;
          transition: all 0.2s ease;
          position: relative;
        `;

        // Add hover effects
        el.addEventListener('mouseenter', () => {
          el.style.transform = 'scale(1.2)';
          el.style.zIndex = '1000';
        });
        
        el.addEventListener('mouseleave', () => {
          el.style.transform = 'scale(1)';
          el.style.zIndex = '1';
        });

        // Create enhanced popup with more information
        const timeAgo = new Date(vote.created_at).toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit'
        });

        const popup = new mapboxgl.Popup({ 
          offset: 25,
          closeButton: false,
          className: 'enhanced-popup'
        })
          .setHTML(`
            <div class="p-3 min-w-[200px]">
              <div class="flex items-center gap-2 mb-2">
                <div class="w-3 h-3 rounded-full" style="background: ${color}"></div>
                <p class="font-semibold text-sm">${vote.option_text}</p>
              </div>
              <div class="space-y-1 text-xs text-gray-600">
                <div class="flex items-center justify-between">
                  <span>📍 Ubicación:</span>
                  <span class="font-medium">${vote.city || 'Desconocida'}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span>🌍 País:</span>
                  <span class="font-medium">${vote.country || 'Desconocido'}</span>
                </div>
                <div class="flex items-center justify-between">
                  <span>⏰ Hora:</span>
                  <span class="font-medium">${timeAgo}</span>
                </div>
              </div>
            </div>
          `);

        // Add marker to map and store reference
        const marker = new mapboxgl.Marker(el)
          .setLngLat([vote.longitude, vote.latitude])
          .setPopup(popup)
          .addTo(map.current!);

        markers.current.push(marker);
      }
    });
  };

  useEffect(() => {
    if (!mapContainer.current || !isMapboxConfigured || !mapboxToken) {
      console.log('🗺️ Map initialization skipped:', {
        hasContainer: !!mapContainer.current,
        isMapboxConfigured,
        hasToken: !!mapboxToken
      });
      return;
    }

    console.log('🗺️ Starting map initialization...');

    try {
      // Initialize map
      mapboxgl.accessToken = mapboxToken;
      
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/light-v11',
        projection: 'globe',
        zoom: 1.5,
        center: [0, 20],
        pitch: 0,
      });

      // Add navigation controls
      map.current.addControl(
        new mapboxgl.NavigationControl({
          visualizePitch: true,
        }),
        'top-right'
      );

      // Add atmosphere effects
      map.current.on('style.load', () => {
        console.log('🗺️ Map style loaded successfully');
        map.current?.setFog({
          color: 'rgb(255, 255, 255)',
          'high-color': 'rgb(200, 200, 225)',
          'horizon-blend': 0.2,
        });
      });

      // Add markers when map is ready
      map.current.on('load', () => {
        console.log('🗺️ Map loaded successfully, adding markers');
        addMarkersToMap();
      });

      map.current.on('error', (e) => {
        console.error('🗺️ Map error:', e);
      });

      console.log('🗺️ Map initialized successfully');

    } catch (error) {
      console.error('🗺️ Map initialization error:', error);
    }

    // Cleanup
    return () => {
      console.log('🗺️ Cleaning up map...');
      clearMarkers();
      map.current?.remove();
    };
  }, [mapboxToken, isMapboxConfigured]);

  // Update markers when data or filter changes
  useEffect(() => {
    if (map.current && map.current.loaded()) {
      addMarkersToMap();
    }
  }, [voteData, selectedOption]);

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
    console.log('🗺️ No pollId provided');
    return (
      <Card>
        <CardHeader>
          <CardTitle>Selecciona una Encuesta</CardTitle>
          <CardDescription>
            Elige una encuesta para ver los votos geolocalizados en el mapa.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => window.location.reload()} variant="outline">
            Recargar Página
          </Button>
        </CardContent>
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
    console.log('🗺️ No vote data available');
    return (
      <Card>
        <CardHeader>
          <CardTitle>Sin Datos de Ubicación</CardTitle>
          <CardDescription>
            Aún no hay votos con geolocalización para esta encuesta.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground space-y-2">
            <p>Poll ID: {pollId}</p>
            <p>Loading: {dataLoading ? 'Sí' : 'No'}</p>
            <Button onClick={() => window.location.reload()} variant="outline">
              Recargar Datos
            </Button>
          </div>
        </CardContent>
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
        <div className="flex items-center gap-2">
          {voteData && (
            <Badge variant="secondary">
              {filteredVoteData.length}{selectedOption ? ` de ${voteData.length}` : ''} votos
            </Badge>
          )}
          <div className="flex border border-border rounded-md overflow-hidden">
            <Button
              variant={viewMode === 'markers' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('markers')}
              className="rounded-none px-3"
            >
              <Map className="w-4 h-4 mr-1" />
              Mapa
            </Button>
            <Button
              variant={viewMode === 'stats' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('stats')}
              className="rounded-none px-3"
            >
              <BarChart3 className="w-4 h-4 mr-1" />
              Stats
            </Button>
          </div>
        </div>
      </div>

      <div className={`grid grid-cols-1 gap-4 h-[600px] ${viewMode === 'markers' ? 'lg:grid-cols-1' : 'lg:grid-cols-2'}`}>
        {/* Map Section - Always visible */}
        <div className={`relative ${viewMode === 'stats' ? 'block' : 'col-span-full'}`}>
          <Card className="overflow-hidden h-full">
            <CardContent className="p-0 h-full relative">
              <div ref={mapContainer} className="w-full h-full min-h-[500px]" style={{ height: '100%' }} />
              
              {/* Map Legend - Only show in markers mode */}
              {viewMode === 'markers' && voteData.length > 0 && (
                <MapLegend 
                  voteData={voteData} 
                  selectedOption={selectedOption}
                />
              )}
              
              {/* Loading overlay */}
              {(tokenLoading || dataLoading) && (
                <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-20">
                  <div className="flex items-center space-x-2">
                    <LoadingSkeleton />
                    <span className="text-sm text-muted-foreground">
                      Cargando mapa...
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Stats Panel - Only show in stats mode */}
        {viewMode === 'stats' && (
          <div className="relative">
            {voteData.length > 0 ? (
              <MapStatsPanel
                voteData={voteData}
                selectedOption={selectedOption}
                onFilterOption={setSelectedOption}
              />
            ) : (
              <Card className="h-full">
                <CardContent className="p-6 text-center">
                  <Activity className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    No hay datos para mostrar estadísticas
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      {voteData.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (map.current && filteredVoteData.length > 0) {
                // Calculate bounds to fit all visible markers
                const bounds = new mapboxgl.LngLatBounds();
                filteredVoteData.forEach(vote => {
                  if (vote.latitude && vote.longitude) {
                    bounds.extend([vote.longitude, vote.latitude]);
                  }
                });
                map.current.fitBounds(bounds, { padding: 50 });
              }
            }}
          >
            <Globe className="w-4 h-4 mr-1" />
            Centrar en Votos
          </Button>
          
          {selectedOption && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedOption(null)}
            >
              Mostrar Todos
            </Button>
          )}
        </div>
      )}
    </div>
  );
};