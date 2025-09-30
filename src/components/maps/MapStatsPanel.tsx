import { useEffect, useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { ChoroplethCollection } from '@/hooks/useChoroplethData';

interface MapStatsPanelProps {
  data: ChoroplethCollection | undefined;
  viewMode: 'world' | 'us';
  optionStats?: Array<{ id: string; text: string; votes: number; percentage: number }>;
  getOptionColor: (optionId: string) => string;
  isLoading?: boolean;
}

// Counter animation hook
const useCountUp = (end: number, duration: number = 1000) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;
    let isMounted = true;

    const animate = (currentTime: number) => {
      if (!isMounted) return;
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      
      setCount(Math.floor(progress * end));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => {
      isMounted = false;
      cancelAnimationFrame(animationFrame);
    };
  }, [end, duration]);

  return count;
};

export const MapStatsPanel = ({ data, viewMode, optionStats, getOptionColor, isLoading }: MapStatsPanelProps) => {
  // ✅ ALL HOOKS FIRST - no exceptions!
  const features = useMemo(() => data?.features || [], [data]);
  
  const totalVotes = useMemo(
    () => features.reduce((sum, f) => sum + (f.properties.total_votes || 0), 0),
    [features]
  );
  
  const totalRegions = useMemo(() => features.length, [features]);
  
  // Always call useCountUp hooks (even if not used in early returns)
  const animatedVotes = useCountUp(totalVotes, 1500);
  const animatedRegions = useCountUp(totalRegions, 1000);
  
  const topRegions = useMemo(
    () => [...features]
      .sort((a, b) => b.properties.total_votes - a.properties.total_votes)
      .slice(0, 10), // ✅ Changed from 5 to 10
    [features]
  );
  
  
  // ✅ NOW conditional returns are safe
  // Loading state
  if (isLoading) {
    return (
      <Card className="transition-all hover:shadow-md" role="status" aria-busy="true">
        <CardHeader>
          <CardTitle className="text-lg">
            {viewMode === 'world' ? '🌍 Estadísticas Mundiales' : '🇺🇸 Estadísticas USA'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            {[...Array(10)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }
  
  // Empty state
  if (features.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {viewMode === 'world' ? '🌍 Estadísticas Mundiales' : '🇺🇸 Estadísticas USA'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-lg mb-2">⚠️</p>
            <p className="text-sm text-muted-foreground">
              No hay datos aún para esta encuesta.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className="transition-all hover:shadow-md">
      <CardHeader>
        <CardTitle className="text-lg animate-fade-in">
          {viewMode === 'world' ? '🌍 Estadísticas Mundiales' : '🇺🇸 Estadísticas USA'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-accent/50 animate-fade-in">
            <p className="text-xs text-muted-foreground">Total Votos</p>
            <p className="text-2xl font-bold text-primary transition-all">
              {animatedVotes.toLocaleString()}
            </p>
          </div>
          <div 
            className="p-3 rounded-lg bg-accent/50 animate-fade-in"
            style={{ animationDelay: '0.1s' }}
          >
            <p className="text-xs text-muted-foreground">
              {viewMode === 'world' ? 'Países' : 'Estados'}
            </p>
            <p className="text-2xl font-bold text-primary transition-all">
              {animatedRegions}
            </p>
          </div>
        </div>

        {/* Top regions */}
        <div>
          <h3 
            className="text-sm font-semibold mb-2 animate-fade-in"
            style={{ animationDelay: '0.2s' }}
          >
            {viewMode === 'world' ? 'Top Países' : 'Top Estados'}
          </h3>
          <div className="space-y-2">
            {topRegions.map((feature, index) => {
              const props = feature.properties;

              return (
                <div 
                  key={feature.id}
                  className="flex items-center justify-between p-2 rounded-md bg-accent/30 transition-all hover:bg-accent hover:translate-x-1 hover:shadow-sm cursor-pointer"
                  style={{
                    animation: 'fade-in 0.4s ease-out forwards',
                    animationDelay: `${0.3 + index * 0.1}s`,
                    opacity: 0
                  }}
                >
                <div className="flex items-center gap-2">
                    <Badge 
                      variant="outline" 
                      className="w-6 h-6 flex items-center justify-center p-0 transition-colors hover:border-primary"
                    >
                      {index + 1}
                    </Badge>
                    <div 
                      className="w-3 h-3 rounded-full shrink-0" 
                      style={{ backgroundColor: getOptionColor(props.winner_option_id) }}
                      aria-label={`Color de ${props.winner_option_text}`}
                    />
                    <div>
                      <p className="text-sm font-medium">{props.region_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {props.winner_option_text}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary">
                      {(props.winner_pct * 100).toFixed(1)}%
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {props.winner_votes} de {props.total_votes} votos
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Info */}
        <div className="pt-3 border-t border-border">
          <p className="text-xs text-muted-foreground">
            🎯 Datos actualizados en tiempo real
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
