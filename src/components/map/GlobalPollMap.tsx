import React, { useRef, useEffect, useState } from 'react';
import { useGlobalPollMap } from '@/hooks/useGlobalPollMap';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MapPin, AlertCircle } from 'lucide-react';

// Add mapbox styles
import 'mapbox-gl/dist/mapbox-gl.css';

interface GlobalPollMapProps {
  className?: string;
}

export const GlobalPollMap: React.FC<GlobalPollMapProps> = ({ className }) => {
  const { mapData, loading, error } = useGlobalPollMap();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const [mapboxError, setMapboxError] = useState<string | null>(null);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    // Check container dimensions first
    const container = mapContainer.current;
    const rect = container.getBoundingClientRect();
    console.log('📐 Dimensiones del contenedor:', { width: rect.width, height: rect.height });
    
    if (rect.width === 0 || rect.height === 0) {
      console.warn('⚠️ Contenedor sin dimensiones, esperando...');
      setTimeout(() => {
        if (!map.current) {
          console.log('🔄 Reintentando inicialización del mapa...');
        }
      }, 1000);
      return;
    }

    // Check if mapbox-gl is available
    const loadMapbox = async () => {
      try {
        console.log('🗺️ Iniciando carga del mapa...');
        
        // Get Mapbox token from backend with timeout
        console.log('🔑 Solicitando token de Mapbox...');
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout getting token')), 10000)
        );
        
        const tokenPromise = supabase.functions.invoke('get-mapbox-token');
        const { data, error } = await Promise.race([tokenPromise, timeoutPromise]) as any;
        
        console.log('📡 Respuesta del servidor:', { data, error });
        
        if (error) {
          console.error('❌ Error en la función:', error);
          setMapboxError(`Error del servidor: ${error.message}`);
          return;
        }
        
        if (!data?.success || !data?.token) {
          console.error('❌ Token no recibido:', data);
          setMapboxError('Token de Mapbox no configurado. Contacta al administrador.');
          return;
        }

        console.log('✅ Token recibido, iniciando Mapbox...');
        const mapboxgl = await import('mapbox-gl');
        console.log('📦 Mapbox GL JS cargado:', mapboxgl.default.version);
        
        mapboxgl.default.accessToken = data.token;

        console.log('🌍 Creando instancia del mapa...');
        // Initialize map with timeout
        const mapInstance = new mapboxgl.default.Map({
          container: mapContainer.current!,
          style: 'mapbox://styles/mapbox/light-v11',
          center: [0, 20], // Center of the world
          zoom: 2,
          projection: 'mercator'
        });

        map.current = mapInstance;

        // Add navigation controls
        map.current.addControl(new mapboxgl.default.NavigationControl());

        // Set loading timeout
        const loadTimeout = setTimeout(() => {
          console.error('⏰ Timeout loading map');
          setMapboxError('El mapa tardó demasiado en cargar. Verifica tu conexión.');
        }, 15000);

        // Wait for map to load
        map.current.on('load', () => {
          clearTimeout(loadTimeout);
          console.log('🎉 Mapa cargado exitosamente!');
          addVotePoints();
        });

        // Handle errors
        map.current.on('error', (e: any) => {
          clearTimeout(loadTimeout);
          console.error('❌ Error de Mapbox:', e);
          
          if (e.error?.message?.includes('401') || e.error?.message?.includes('Unauthorized')) {
            setMapboxError('Token de Mapbox inválido o expirado. Verifica la configuración.');
          } else if (e.error?.message?.includes('403') || e.error?.message?.includes('Forbidden')) {
            setMapboxError('Token de Mapbox sin permisos. Verifica que el token tenga los scopes necesarios.');
          } else if (e.error?.message?.includes('network') || e.error?.message?.includes('fetch')) {
            setMapboxError('Error de conexión. Verifica tu conexión a internet.');
          } else {
            setMapboxError(`Error del mapa: ${e.error?.message || 'Error desconocido'}`);
          }
        });
        
        // Add style load event
        map.current.on('style.load', () => {
          console.log('🎨 Estilo del mapa cargado');
        });

        // Add idle event to know when map is ready
        map.current.on('idle', () => {
          console.log('💤 Mapa listo y en reposo');
        });

      } catch (err) {
        console.error('💥 Error crítico cargando mapbox:', err);
        setMapboxError(`Error inicializando el mapa: ${err instanceof Error ? err.message : 'Error desconocido'}`);
      }
    };

    loadMapbox();

    return () => {
      if (map.current) {
        console.log('🧹 Limpiando mapa...');
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  // Update vote points when data changes
  useEffect(() => {
    if (map.current && mapData.votes.length > 0) {
      addVotePoints();
    }
  }, [mapData]);

  const addVotePoints = () => {
    if (!map.current || !mapData.poll) return;

    // Remove existing layers and sources
    if (map.current.getLayer('vote-points')) {
      map.current.removeLayer('vote-points');
    }
    if (map.current.getSource('votes')) {
      map.current.removeSource('votes');
    }

    // Create GeoJSON features from votes
    const features = mapData.votes.map(vote => ({
      type: 'Feature',
      properties: {
        optionId: vote.option_id,
        city: vote.city,
        country: vote.country_code,
        timestamp: vote.created_at
      },
      geometry: {
        type: 'Point',
        coordinates: [vote.longitude, vote.latitude]
      }
    }));

    // Add source
    map.current.addSource('votes', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features
      },
      cluster: true,
      clusterMaxZoom: 14,
      clusterRadius: 50
    });

    // Add clustered points layer
    map.current.addLayer({
      id: 'vote-clusters',
      type: 'circle',
      source: 'votes',
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': [
          'step',
          ['get', 'point_count'],
          'hsl(var(--primary))',
          100,
          'hsl(var(--accent))',
          750,
          'hsl(var(--destructive))'
        ],
        'circle-radius': [
          'step',
          ['get', 'point_count'],
          20,
          100,
          30,
          750,
          40
        ],
        'circle-opacity': 0.8
      }
    });

    // Add cluster count labels
    map.current.addLayer({
      id: 'cluster-count',
      type: 'symbol',
      source: 'votes',
      filter: ['has', 'point_count'],
      layout: {
        'text-field': '{point_count_abbreviated}',
        'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
        'text-size': 12
      },
      paint: {
        'text-color': 'white'
      }
    });

    // Add individual vote points
    map.current.addLayer({
      id: 'vote-points',
      type: 'circle',
      source: 'votes',
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-color': 'hsl(var(--primary))',
        'circle-radius': 6,
        'circle-stroke-width': 2,
        'circle-stroke-color': 'white',
        'circle-opacity': 0.8
      }
    });

    // Add click handlers
    map.current.on('click', 'vote-clusters', (e: any) => {
      const features = map.current.queryRenderedFeatures(e.point, {
        layers: ['vote-clusters']
      });

      const clusterId = features[0].properties.cluster_id;
      map.current.getSource('votes').getClusterExpansionZoom(
        clusterId,
        (err: any, zoom: number) => {
          if (err) return;

          map.current.easeTo({
            center: features[0].geometry.coordinates,
            zoom: zoom
          });
        }
      );
    });

    // Change cursor on hover
    map.current.on('mouseenter', 'vote-clusters', () => {
      map.current.getCanvas().style.cursor = 'pointer';
    });

    map.current.on('mouseleave', 'vote-clusters', () => {
      map.current.getCanvas().style.cursor = '';
    });
  };

  if (loading) {
    return (
      <Card className={className}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </Card>
    );
  }

  if (error || mapboxError) {
    return (
      <Card className={className}>
        <div className="flex flex-col items-center justify-center h-64 p-6 text-center">
          <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="font-semibold mb-2">Error cargando el mapa</h3>
          <p className="text-sm text-muted-foreground mb-4">
            {mapboxError || error}
          </p>
          {mapboxError?.includes('token') && (
            <p className="text-xs text-muted-foreground">
              Configura un token válido de Mapbox en la configuración del proyecto.
            </p>
          )}
        </div>
      </Card>
    );
  }

  if (!mapData.poll) {
    return (
      <Card className={className}>
        <div className="flex flex-col items-center justify-center h-64 p-6 text-center">
          <MapPin className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="font-semibold mb-2">No hay pregunta global activa</h3>
          <p className="text-sm text-muted-foreground">
            Cuando haya una pregunta global del día, podrás ver los votos en el mapa.
          </p>
        </div>
      </Card>
    );
  }

  // Show message when poll exists but no votes with location
  const hasVotesWithLocation = mapData.votes.length > 0;
  
  if (!hasVotesWithLocation) {
    return (
      <Card className={className}>
        <div className="p-4">
          <div className="mb-4">
            <h3 className="font-semibold text-lg">{mapData.poll.title}</h3>
            <p className="text-sm text-muted-foreground">
              {mapData.poll.votes_count || 0} votos totales
            </p>
          </div>
          
          <div className="mb-4">
            <div className="flex flex-wrap gap-2">
              {mapData.poll.options.map((option, index) => (
                <div key={option.id} className="flex items-center gap-2 text-xs">
                  <div 
                    className="w-3 h-3 rounded-full"
                    style={{
                      backgroundColor: `hsl(${(index * 137.5) % 360}, 50%, 50%)`
                    }}
                  />
                  <span>{option.text}</span>
                  <span className="text-muted-foreground">({option.votes_count || 0})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div 
          ref={mapContainer} 
          className="h-96 w-full rounded-b-lg relative" 
          style={{ minHeight: '384px' }}
          data-map-container
        >
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-background/50 to-background/80 rounded-b-lg">
            <MapPin className="h-16 w-16 text-muted-foreground mb-4" />
            <h4 className="font-semibold mb-2">Esperando votos con ubicación</h4>
            <p className="text-sm text-muted-foreground mb-4 max-w-md">
              Los votos aparecerán en el mapa cuando los usuarios permitan compartir su ubicación al votar.
            </p>
            <p className="text-xs text-muted-foreground">
              💡 Anima a los usuarios a activar la ubicación para ver el mapa global
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <div className="p-4">
        <div className="mb-4">
          <h3 className="font-semibold text-lg">{mapData.poll.title}</h3>
          <p className="text-sm text-muted-foreground">
            {mapData.votes.length} votos con ubicación
          </p>
        </div>
        
        <div className="mb-4">
          <div className="flex flex-wrap gap-2">
            {mapData.poll.options.map((option, index) => (
              <div key={option.id} className="flex items-center gap-2 text-xs">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{
                    backgroundColor: `hsl(${(index * 137.5) % 360}, 50%, 50%)`
                  }}
                />
                <span>{option.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <div 
        ref={mapContainer} 
        className="h-96 w-full rounded-b-lg" 
        style={{ minHeight: '384px' }}
        data-map-container
      />
    </Card>
  );
};