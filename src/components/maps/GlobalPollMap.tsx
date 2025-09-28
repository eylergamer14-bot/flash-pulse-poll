import React, { useEffect, useRef, useState } from 'react';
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
  const getOptionColor = (optionText: string) => {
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
  };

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

  // Add markers to map
  const addMarkersToMap = () => {
    if (!map.current || !voteData || voteData.length === 0) return;
    
    clearMarkers();
    
    // Filter votes based on selected options
    const filteredVotes = selectedOptions.length > 0 
      ? voteData.filter(vote => selectedOptions.includes(vote.option_text))
      : voteData;

    // Group votes by location to handle overlapping markers
    const locationGroups = new Map<string, typeof filteredVotes>();
    
    filteredVotes.forEach((vote) => {
      if (vote.latitude && vote.longitude) {
        const locationKey = `${vote.latitude.toFixed(6)},${vote.longitude.toFixed(6)}`;
        if (!locationGroups.has(locationKey)) {
          locationGroups.set(locationKey, []);
        }
        locationGroups.get(locationKey)!.push(vote);
      }
    });

    // Add markers for each location group
    locationGroups.forEach((votes, locationKey) => {
      const [lat, lng] = locationKey.split(',').map(Number);
      
      if (votes.length === 1) {
        // Single vote - normal marker
        const vote = votes[0];
        const color = getOptionColor(vote.option_text);
        
        const el = document.createElement('div');
        el.className = 'vote-marker';
        el.style.cssText = `
          background: ${color};
          width: 12px;
          height: 12px;
          border-radius: 50%;
          border: 2px solid white;
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
          cursor: pointer;
          transition: transform 0.2s ease;
        `;
        
        el.addEventListener('mouseenter', () => el.style.transform = 'scale(1.2)');
        el.addEventListener('mouseleave', () => el.style.transform = 'scale(1)');

        const popup = new mapboxgl.Popup({ offset: 25 })
          .setHTML(`
            <div class="p-3">
              <p class="font-medium text-sm mb-1">${vote.option_text}</p>
              <p class="text-xs text-muted-foreground">${vote.city || 'Ubicación desconocida'}</p>
              <p class="text-xs text-muted-foreground">${vote.country || ''}</p>
            </div>
          `);

        const marker = new mapboxgl.Marker(el)
          .setLngLat([lng, lat])
          .setPopup(popup)
          .addTo(map.current!);
          
        markersRef.current.push(marker);
      } else {
        // Multiple votes - add each with small offset and enhanced popup
        votes.forEach((vote, index) => {
          const color = getOptionColor(vote.option_text);
          
          // Create small random offset to separate overlapping markers
          const offsetRadius = 0.001; // ~100m offset
          const angle = (index / votes.length) * 2 * Math.PI;
          const offsetLat = lat + Math.cos(angle) * offsetRadius;
          const offsetLng = lng + Math.sin(angle) * offsetRadius;
          
          const el = document.createElement('div');
          el.className = 'vote-marker clustered';
          el.style.cssText = `
            background: ${color};
            width: 14px;
            height: 14px;
            border-radius: 50%;
            border: 2px solid white;
            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
            cursor: pointer;
            transition: all 0.2s ease;
            position: relative;
          `;
          
          // Add a small indicator for clustered markers
          const indicator = document.createElement('div');
          indicator.style.cssText = `
            position: absolute;
            top: -2px;
            right: -2px;
            width: 6px;
            height: 6px;
            background: #fff;
            border: 1px solid #333;
            border-radius: 50%;
            font-size: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
          `;
          el.appendChild(indicator);
          
          el.addEventListener('mouseenter', () => {
            el.style.transform = 'scale(1.3)';
            el.style.zIndex = '1000';
          });
          el.addEventListener('mouseleave', () => {
            el.style.transform = 'scale(1)';
            el.style.zIndex = 'auto';
          });

          // Enhanced popup for clustered locations
          const optionStats = votes.reduce((acc, v) => {
            acc[v.option_text] = (acc[v.option_text] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);
          
          const statsHtml = Object.entries(optionStats)
            .map(([option, count]) => 
              `<div class="flex justify-between items-center text-xs">
                <span style="color: ${getOptionColor(option)}">${option}</span>
                <span class="font-medium">${count}</span>
               </div>`
            ).join('');

          const popup = new mapboxgl.Popup({ offset: 25 })
            .setHTML(`
              <div class="p-3 min-w-[200px]">
                <p class="font-medium text-sm mb-2">${vote.city || 'Ubicación desconocida'}</p>
                <p class="text-xs text-muted-foreground mb-2">${vote.country || ''}</p>
                <div class="border-t pt-2">
                  <p class="text-xs font-medium mb-1">${votes.length} votos:</p>
                  ${statsHtml}
                </div>
              </div>
            `);

          const marker = new mapboxgl.Marker(el)
            .setLngLat([offsetLng, offsetLat])
            .setPopup(popup)
            .addTo(map.current!);
            
          markersRef.current.push(marker);
        });
      }
    });
  };

  // Debug logging
  console.log('🗺️ GlobalPollMap Debug:', {
    pollId,
    mapboxToken: mapboxToken ? `${mapboxToken.substring(0, 10)}...` : 'No token',
    isMapboxConfigured,
    tokenLoading,
    dataLoading,
    voteDataLength: voteData?.length || 0,
    selectedOptionsLength: selectedOptions.length,
    error
  });

  useEffect(() => {
    if (!mapContainer.current || !isMapboxConfigured || !mapboxToken) return;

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
      map.current?.setFog({
        color: 'rgb(255, 255, 255)',
        'high-color': 'rgb(200, 200, 225)',
        'horizon-blend': 0.2,
      });
    });

    // Initial marker setup will be handled by useEffect below

    // Cleanup
    return () => {
      clearMarkers();
      map.current?.remove();
    };
  }, [mapboxToken, isMapboxConfigured]);

  // Separate effect for handling marker updates
  useEffect(() => {
    if (map.current && voteData) {
      addMarkersToMap();
    }
  }, [voteData, selectedOptions]);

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
              <div ref={mapContainer} className="w-full h-[500px]" />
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