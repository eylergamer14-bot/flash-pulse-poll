import React, { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useMapboxToken } from '@/hooks/useMapboxToken';
import { useMapData } from '@/hooks/useMapData';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSkeleton } from '@/components/ui/skeletons';

interface GlobalPollMapProps {
  pollId?: string;
}

export const GlobalPollMap = ({ pollId }: GlobalPollMapProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const { mapboxToken, isMapboxConfigured, loading: tokenLoading } = useMapboxToken();
  const { voteData, loading: dataLoading, error } = useMapData(pollId);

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

    // Add vote markers when data is available
    if (voteData && voteData.length > 0) {
      voteData.forEach((vote) => {
        if (vote.latitude && vote.longitude) {
          // Create marker element
          const el = document.createElement('div');
          el.className = 'vote-marker';
          el.style.cssText = `
            background: hsl(var(--primary));
            width: 12px;
            height: 12px;
            border-radius: 50%;
            border: 2px solid white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
            cursor: pointer;
          `;

          // Create popup
          const popup = new mapboxgl.Popup({ offset: 25 })
            .setHTML(`
              <div class="p-2">
                <p class="font-medium text-sm">${vote.option_text}</p>
                <p class="text-xs text-muted-foreground">${vote.city || 'Ubicación desconocida'}</p>
              </div>
            `);

          // Add marker to map
          new mapboxgl.Marker(el)
            .setLngLat([vote.longitude, vote.latitude])
            .setPopup(popup)
            .addTo(map.current!);
        }
      });
    }

    // Cleanup
    return () => {
      map.current?.remove();
    };
  }, [mapboxToken, isMapboxConfigured, voteData]);

  if (tokenLoading || dataLoading) {
    return <LoadingSkeleton />;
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
            No se pudieron cargar los datos de votación geolocalizados.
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
            {voteData.length} votos geolocalizados
          </Badge>
        )}
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div ref={mapContainer} className="w-full h-[500px]" />
        </CardContent>
      </Card>
    </div>
  );
};