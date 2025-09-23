import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Globe, Users, Vote, BarChart3 } from 'lucide-react';
import { useGlobalStats } from '@/hooks/useSidebarData';
import { Skeleton } from '@/components/ui/skeleton';

export function GlobalStatsWidget() {
  const { stats, loading } = useGlobalStats();

  if (loading) {
    return (
      <Card className="h-fit">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Globe className="h-4 w-4" />
            Estadísticas Globales
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-16" />
              </div>
              <Skeleton className="h-4 w-8" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <Card className="h-fit">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Globe className="h-4 w-4" />
          Estadísticas Globales
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <BarChart3 className="h-4 w-4" />
            <span>Encuestas</span>
          </div>
          <span className="text-sm font-semibold">
            {formatNumber(stats.totalPolls)}
          </span>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Vote className="h-4 w-4" />
            <span>Votos</span>
          </div>
          <span className="text-sm font-semibold">
            {formatNumber(stats.totalVotes)}
          </span>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="h-4 w-4" />
            <span>Usuarios</span>
          </div>
          <span className="text-sm font-semibold">
            {formatNumber(stats.activeUsers)}
          </span>
        </div>
        
        {stats.topCategory && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Globe className="h-4 w-4" />
              <span>Top</span>
            </div>
            <span className="text-sm font-semibold capitalize">
              {stats.topCategory}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}