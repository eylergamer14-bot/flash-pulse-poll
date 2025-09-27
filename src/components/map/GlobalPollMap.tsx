import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Users, Globe, Loader2 } from "lucide-react";
import { useGlobalPollMap, type VoteLocation } from "@/hooks/useGlobalPollMap";
import { cn } from "@/lib/utils";

// Mapbox token - you'll need to get this from mapbox.com
const MAPBOX_TOKEN = 'pk.eyJ1IjoidGVzdC11c2VyIiwiYSI6ImNsbjB2NWEwczAzeXEycm53ODNkZWJldDcifQ.test';

interface GlobalPollMapProps {
  pollId?: string;
  className?: string;
  height?: string;
}

// Color mapping for different options
const OPTION_COLORS = [
  '#3B82F6', // Blue
  '#EF4444', // Red  
  '#10B981', // Green
  '#F59E0B', // Yellow
  '#8B5CF6', // Purple
  '#F97316', // Orange
];

export const GlobalPollMap = ({ 
  pollId, 
  className,
  height = "500px" 
}: GlobalPollMapProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);
  const [mapError, setMapError] = useState<string>('');
  
  const { mapData, loading, error } = useGlobalPollMap(pollId);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    try {
      mapboxgl.accessToken = MAPBOX_TOKEN;
      
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/light-v11',
        center: [0, 20],
        zoom: 2,
        projection: 'globe' as any
      });

      // Add navigation controls
      map.current.addControl(
        new mapboxgl.NavigationControl({
          visualizePitch: true,
        }),
        'top-right'
      );

      // Add atmosphere for globe effect
      map.current.on('style.load', () => {
        if (map.current) {
          map.current.setFog({
            color: 'rgb(186, 210, 235)',
            'high-color': 'rgb(36, 92, 223)',
            'horizon-blend': 0.02,
            'space-color': 'rgb(11, 11, 25)',
            'star-intensity': 0.6,
          });
        }
      });

    } catch (err: any) {
      console.error('Map initialization error:', err);
      setMapError('Error initializing map. Please check your internet connection.');
    }

    return () => {
      map.current?.remove();
    };
  }, []);

  // Update markers when data changes
  useEffect(() => {
    if (!map.current || !mapData?.locations) return;

    // Clear existing markers
    markers.current.forEach(marker => marker.remove());
    markers.current = [];

    // Create option color mapping
    const uniqueOptions = Array.from(new Set(mapData.locations.map(loc => loc.option_id)));
    const colorMap = new Map<string, string>();
    uniqueOptions.forEach((optionId, idx) => {
      colorMap.set(optionId, OPTION_COLORS[idx % OPTION_COLORS.length]);
    });

    // Add markers for each location
    mapData.locations.forEach((location: VoteLocation) => {
      const color = colorMap.get(location.option_id) || '#3B82F6';
      
      // Create marker element
      const markerEl = document.createElement('div');
      markerEl.className = 'vote-marker';
      markerEl.style.cssText = `
        width: ${Math.max(20, Math.min(50, location.vote_count * 8))}px;
        height: ${Math.max(20, Math.min(50, location.vote_count * 8))}px;
        background-color: ${color};
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-weight: bold;
        font-size: 12px;
        animation: pulse 2s infinite;
      `;
      
      markerEl.textContent = location.vote_count.toString();

      // Add CSS animation
      if (!document.querySelector('#vote-marker-styles')) {
        const style = document.createElement('style');
        style.id = 'vote-marker-styles';
        style.textContent = `
          @keyframes pulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.1); }
            100% { transform: scale(1); }
          }
        `;
        document.head.appendChild(style);
      }

      // Create popup
      const popup = new mapboxgl.Popup({
        offset: 25,
        closeButton: true,
        closeOnClick: false
      }).setHTML(`
        <div class="p-3 min-w-[200px]">
          <div class="flex items-center gap-2 mb-2">
            <div class="w-4 h-4 rounded-full" style="background-color: ${color}"></div>
            <span class="font-semibold">${location.option_text}</span>
          </div>
          <div class="text-sm text-muted-foreground space-y-1">
            <div class="flex items-center gap-1">
              <Users class="w-3 h-3" />
              <span>${location.vote_count} votes</span>
            </div>
            <div class="flex items-center gap-1">
              <MapPin class="w-3 h-3" />
              <span>${location.city || 'Unknown City'}, ${location.country_code}</span>
            </div>
          </div>
        </div>
      `);

      // Create and add marker
      const marker = new mapboxgl.Marker(markerEl)
        .setLngLat([location.longitude, location.latitude])
        .setPopup(popup)
        .addTo(map.current!);

      markers.current.push(marker);
    });

    // Fit map to show all markers if there are any
    if (mapData.locations.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      mapData.locations.forEach(location => {
        bounds.extend([location.longitude, location.latitude]);
      });
      
      map.current.fitBounds(bounds, {
        padding: 50,
        maxZoom: 8
      });
    }

  }, [mapData]);

  if (mapError) {
    return (
      <Card className={cn("glass-card", className)}>
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-center">
            <Globe className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-muted-foreground">{mapError}</p>
            <p className="text-sm text-muted-foreground mt-2">
              Please add your Mapbox token to enable the map
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className={cn("glass-card", className)}>
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="w-8 h-8 mx-auto mb-2 animate-spin" />
            <p className="text-muted-foreground">Loading voting map...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !mapData) {
    return (
      <Card className={cn("glass-card", className)}>
        <CardContent className="flex items-center justify-center h-64">
          <div className="text-center">
            <Globe className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-muted-foreground">
              {error || 'No voting data available for map'}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("glass-card", className)}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5" />
              Global Voting Map
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {mapData.poll_title}
            </p>
          </div>
          <Badge variant="secondary">
            {mapData.total_votes.toLocaleString()} votes
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        <div 
          ref={mapContainer} 
          className="w-full rounded-b-lg overflow-hidden"
          style={{ height }}
        />
        
        {/* Legend */}
        <div className="p-4 border-t border-border/50">
          <h4 className="font-medium mb-2 text-sm">Options:</h4>
          <div className="flex flex-wrap gap-2">
            {Array.from(new Set(mapData.locations.map(loc => ({
              id: loc.option_id,
              text: loc.option_text
            })))).map((option, idx) => (
              <div key={option.id} className="flex items-center gap-1">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ 
                    backgroundColor: OPTION_COLORS[idx % OPTION_COLORS.length] 
                  }}
                />
                <span className="text-xs">{option.text}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};