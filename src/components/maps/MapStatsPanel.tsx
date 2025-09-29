import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { ChoroplethCollection } from '@/hooks/useChoroplethData';

interface MapStatsPanelProps {
  data: ChoroplethCollection;
  viewMode: 'world' | 'us';
}

export const MapStatsPanel = ({ data, viewMode }: MapStatsPanelProps) => {
  const features = data?.features || [];
  
  if (features.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Estadísticas</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No hay datos disponibles
          </p>
        </CardContent>
      </Card>
    );
  }

  const totalVotes = features.reduce((sum, f) => sum + (f.properties.total_votes || 0), 0);
  const totalRegions = features.length;

  // Find top regions by votes
  const topRegions = [...features]
    .sort((a, b) => b.properties.total_votes - a.properties.total_votes)
    .slice(0, 5);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          {viewMode === 'world' ? '🌍 Estadísticas Mundiales' : '🇺🇸 Estadísticas USA'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-accent/50">
            <p className="text-xs text-muted-foreground">Total Votos</p>
            <p className="text-2xl font-bold">{totalVotes.toLocaleString()}</p>
          </div>
          <div className="p-3 rounded-lg bg-accent/50">
            <p className="text-xs text-muted-foreground">
              {viewMode === 'world' ? 'Países' : 'Estados'}
            </p>
            <p className="text-2xl font-bold">{totalRegions}</p>
          </div>
        </div>

        {/* Top regions */}
        <div>
          <h3 className="text-sm font-semibold mb-2">
            {viewMode === 'world' ? 'Top Países' : 'Top Estados'}
          </h3>
          <div className="space-y-2">
            {topRegions.map((feature, index) => {
              const props = feature.properties;
              const percentage = totalVotes > 0 
                ? ((props.total_votes / totalVotes) * 100).toFixed(1)
                : '0.0';

              return (
                <div 
                  key={feature.id}
                  className="flex items-center justify-between p-2 rounded-md bg-accent/30"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="w-6 h-6 flex items-center justify-center p-0">
                      {index + 1}
                    </Badge>
                    <div>
                      <p className="text-sm font-medium">{props.region_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {props.winner_option_text}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{props.total_votes}</p>
                    <p className="text-xs text-muted-foreground">{percentage}%</p>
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