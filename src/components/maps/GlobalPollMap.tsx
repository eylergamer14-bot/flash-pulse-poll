import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapLegend } from './MapLegend';
import { MapStatsPanel } from './MapStatsPanel';
import { RegionDetailsModal } from './RegionDetailsModal';
import { useChoroplethData } from '@/hooks/useChoroplethData';
import { useMapboxToken } from '@/hooks/useMapboxToken';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';

interface GlobalPollMapProps {
  pollId?: string;
}

// Electoral-style colors (red, blue, green, yellow, purple, cyan)
const OPTION_COLORS = ['#E53935', '#1E88E5', '#43A047', '#FDD835', '#8E24AA', '#00ACC1'];

export const GlobalPollMap = ({ pollId }: GlobalPollMapProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [viewMode, setViewMode] = useState<'world' | 'us'>('world');
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<{ code: string; isUsState: boolean } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const popupRef = useRef<mapboxgl.Popup | null>(null);

  const { mapboxToken, isMapboxConfigured, loading: tokenLoading } = useMapboxToken();
  const { data: choroplethData, isLoading: dataLoading, error } = useChoroplethData(pollId);

  // Extract poll options from choropleth data
  const pollOptions = useMemo(() => {
    if (!choroplethData) {
      console.log('🗺️ No choropleth data available');
      return [];
    }
    
    const allFeatures = [
      ...(choroplethData.world?.features || []),
      ...(choroplethData.us?.features || [])
    ];
    
    console.log('🗺️ All features:', allFeatures.length);
    
    // Extract unique options
    const uniqueOptions = new Map<string, string>();
    allFeatures.forEach(feature => {
      if (feature.properties?.winner_option_id && feature.properties?.winner_option_text) {
        uniqueOptions.set(
          feature.properties.winner_option_id,
          feature.properties.winner_option_text
        );
      }
    });
    
    const options = Array.from(uniqueOptions.entries()).map(([id, text]) => ({ id, text }));
    console.log('🗺️ Poll options extracted:', options);
    console.log('🗺️ Choropleth data:', {
      hasData: !!choroplethData,
      worldFeatures: choroplethData?.world?.features?.length || 0,
      usFeatures: choroplethData?.us?.features?.length || 0
    });
    
    return options;
  }, [choroplethData]);

  const getOptionColor = useCallback((optionId: string) => {
    const index = pollOptions.findIndex(opt => opt.id === optionId);
    return OPTION_COLORS[index % OPTION_COLORS.length];
  }, [pollOptions]);

  const generateColorExpression = useCallback(() => {
    const expression: any[] = ['match', ['get', 'winner_option_id']];
    
    pollOptions.forEach((option, index) => {
      expression.push(option.id);
      expression.push(OPTION_COLORS[index % OPTION_COLORS.length]);
    });
    
    expression.push('#CCCCCC'); // Default color
    return expression;
  }, [pollOptions]);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || map.current || !isMapboxConfigured || !mapboxToken) return;

    console.log('🗺️ Initializing Mapbox map...');

    try {
      mapboxgl.accessToken = mapboxToken;
      
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/light-v11',
        projection: { name: 'mercator' },
        zoom: viewMode === 'world' ? 1.5 : 4,
        center: viewMode === 'world' ? [0, 20] : [-98, 39],
        pitch: 0,
        antialias: true
      });

      map.current.addControl(
        new mapboxgl.NavigationControl({ visualizePitch: true }),
        'top-right'
      );

      map.current.on('load', () => {
        console.log('🗺️ Map loaded successfully');
      });

    } catch (error) {
      console.error('🗺️ Error initializing map:', error);
    }

    return () => {
      if (popupRef.current) {
        popupRef.current.remove();
      }
      map.current?.remove();
      map.current = null;
    };
  }, [mapboxToken, isMapboxConfigured, viewMode]);

  // Add choropleth layers
  const addChoroplethLayers = useCallback(() => {
    if (!map.current || !choroplethData) return;

    const currentData = viewMode === 'world' 
      ? choroplethData.world 
      : choroplethData.us;

    // Add or update source
    if (!map.current.getSource('choropleth')) {
      map.current.addSource('choropleth', {
        type: 'geojson',
        data: currentData as any,
      });
    } else {
      (map.current.getSource('choropleth') as mapboxgl.GeoJSONSource)
        .setData(currentData as any);
    }

    // Add fill layer with smooth animations
    if (!map.current.getLayer('choropleth-fill')) {
      map.current.addLayer({
        id: 'choropleth-fill',
        type: 'fill',
        source: 'choropleth',
        paint: {
          'fill-color': generateColorExpression() as any,
          'fill-opacity': [
            'interpolate',
            ['linear'],
            ['get', 'winner_pct'],
            0, 0.3,
            0.5, 0.6,
            1, 0.9
          ],
          'fill-opacity-transition': {
            duration: 300,
            delay: 0
          }
        },
      });
    } else {
      map.current.setPaintProperty('choropleth-fill', 'fill-color', generateColorExpression() as any);
    }

    // Add outline layer with glow effect on hover
    if (!map.current.getLayer('choropleth-outline')) {
      map.current.addLayer({
        id: 'choropleth-outline',
        type: 'line',
        source: 'choropleth',
        paint: {
          'line-color': [
            'case',
            ['==', ['get', 'region_code'], hoveredRegion ?? ''],
            '#ffffff',
            '#d1d5db'
          ],
          'line-width': [
            'case',
            ['==', ['get', 'region_code'], hoveredRegion ?? ''],
            3,
            0.8
          ],
          'line-blur': [
            'case',
            ['==', ['get', 'region_code'], hoveredRegion ?? ''],
            1.5,
            0
          ]
        },
      });
    } else {
      map.current.setPaintProperty('choropleth-outline', 'line-color', [
        'case',
        ['==', ['get', 'region_code'], hoveredRegion ?? ''],
        '#ffffff',
        '#d1d5db'
      ]);
      map.current.setPaintProperty('choropleth-outline', 'line-width', [
        'case',
        ['==', ['get', 'region_code'], hoveredRegion ?? ''],
        3,
        0.8
      ]);
    }
  }, [choroplethData, viewMode, hoveredRegion, generateColorExpression]);

  // Render choropleth layers
  useEffect(() => {
    if (!map.current || !choroplethData) return;
    
    const onLoad = () => {
      addChoroplethLayers();
    };

    if (map.current.loaded()) {
      addChoroplethLayers();
    } else {
      map.current.once('load', onLoad);
    }

    return () => {
      map.current?.off('load', onLoad);
    };
  }, [choroplethData, addChoroplethLayers]);

  // Handle hover interactions
  useEffect(() => {
    if (!map.current || !map.current.getLayer('choropleth-fill')) return;

    const onMouseMove = (e: mapboxgl.MapMouseEvent) => {
      if (e.features && e.features.length > 0) {
        const feature = e.features[0];
        const props = feature.properties as any;
        
        setHoveredRegion(props.region_code);
        map.current!.getCanvas().style.cursor = 'pointer';
        
        // Remove existing popup
        if (popupRef.current) {
          popupRef.current.remove();
        }
        
        // Create new popup with improved styling
        popupRef.current = new mapboxgl.Popup({ 
          closeButton: false, 
          offset: 15,
          className: 'choropleth-popup'
        })
          .setLngLat(e.lngLat)
          .setHTML(`
            <div class="p-3 min-w-[200px] bg-background/98 backdrop-blur-md border border-primary/20 rounded-lg shadow-xl animate-scale-in">
              <p class="font-bold text-sm mb-2 text-foreground">${props.region_name}</p>
              <div class="flex items-center gap-2 mb-1">
                <div class="w-3 h-3 rounded-full" style="background: ${getOptionColor(props.winner_option_id)}"></div>
                <span class="text-sm text-muted-foreground">${props.winner_option_text}</span>
              </div>
              <p class="text-xs text-muted-foreground mb-2">
                ${(props.winner_pct * 100).toFixed(1)}% • ${props.winner_votes} de ${props.total_votes} votos
              </p>
              <p class="text-xs text-primary font-medium">👆 Click para ver detalles</p>
            </div>
          `)
          .addTo(map.current!);
      }
    };

    const onMouseLeave = () => {
      setHoveredRegion(null);
      map.current!.getCanvas().style.cursor = '';
      if (popupRef.current) {
        popupRef.current.remove();
        popupRef.current = null;
      }
    };

    map.current.on('mousemove', 'choropleth-fill', onMouseMove);
    map.current.on('mouseleave', 'choropleth-fill', onMouseLeave);

    return () => {
      map.current?.off('mousemove', 'choropleth-fill', onMouseMove);
      map.current?.off('mouseleave', 'choropleth-fill', onMouseLeave);
    };
  }, [getOptionColor]);

  // Handle click interactions
  useEffect(() => {
    if (!map.current || !map.current.getLayer('choropleth-fill')) return;

    const onClick = (e: mapboxgl.MapMouseEvent) => {
      if (e.features && e.features.length > 0) {
        const props = e.features[0].properties;
        const regionCode = props?.region_code;
        const isUsState = viewMode === 'us';
        
        console.log('🗺️ Region clicked:', { regionCode, isUsState });
        
        setSelectedRegion({ code: regionCode, isUsState });
        setModalOpen(true);
        
        // Smooth zoom effect
        if (map.current) {
          map.current.easeTo({
            zoom: map.current.getZoom() + 0.3,
            duration: 500,
            easing: (t) => t * (2 - t)
          });
        }
      }
    };

    map.current.on('click', 'choropleth-fill', onClick);

    return () => {
      map.current?.off('click', 'choropleth-fill', onClick);
    };
  }, [viewMode]);

  // Handle view mode changes
  const handleViewModeChange = (mode: 'world' | 'us') => {
    setViewMode(mode);
    if (map.current) {
      if (mode === 'world') {
        map.current.flyTo({ center: [0, 20], zoom: 1.5, duration: 1500 });
      } else {
        map.current.flyTo({ center: [-98, 39], zoom: 4, duration: 1500 });
      }
    }
  };

  // Loading states
  if (tokenLoading || dataLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-[600px] w-full rounded-lg" />
      </div>
    );
  }

  // Error states
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Error al cargar datos del mapa: {error.message}
        </AlertDescription>
      </Alert>
    );
  }

  if (!isMapboxConfigured) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          El token de Mapbox no está configurado. Contacta al administrador.
        </AlertDescription>
      </Alert>
    );
  }

  if (!pollId) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          No se proporcionó un ID de encuesta válido.
        </AlertDescription>
      </Alert>
    );
  }

  const worldFeatures = choroplethData?.world?.features?.length || 0;
  const usFeatures = choroplethData?.us?.features?.length || 0;

  if (worldFeatures === 0 && usFeatures === 0) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          No hay datos geográficos disponibles para esta encuesta.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      {/* View selector */}
      <div className="flex items-center gap-2">
        <Button
          variant={viewMode === 'world' ? 'default' : 'outline'}
          onClick={() => handleViewModeChange('world')}
          disabled={worldFeatures === 0}
          className="transition-all hover:scale-105"
        >
          🌍 Mundo ({worldFeatures})
        </Button>
        <Button
          variant={viewMode === 'us' ? 'default' : 'outline'}
          onClick={() => handleViewModeChange('us')}
          disabled={usFeatures === 0}
          className="transition-all hover:scale-105"
        >
          🇺🇸 Estados Unidos ({usFeatures})
        </Button>
      </div>

      {/* Map and sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3">
          <div 
            ref={mapContainer} 
            className="w-full h-[600px] rounded-lg shadow-lg border border-border transition-all hover:shadow-xl"
          />
        </div>

        <div className="space-y-4">
          <MapLegend 
            pollOptions={pollOptions}
            getOptionColor={getOptionColor}
          />
          {choroplethData && (
            <MapStatsPanel 
              data={viewMode === 'world' ? choroplethData.world : choroplethData.us}
              viewMode={viewMode}
            />
          )}
        </div>
      </div>

      {/* Region Details Modal */}
      <RegionDetailsModal
        pollId={pollId}
        regionCode={selectedRegion?.code || null}
        isUsState={selectedRegion?.isUsState || false}
        open={modalOpen}
        onOpenChange={setModalOpen}
        getOptionColor={getOptionColor}
      />
    </div>
  );
};
