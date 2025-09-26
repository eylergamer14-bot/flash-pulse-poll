import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Eye, Heart, MessageCircle, Share, TrendingUp } from 'lucide-react';
import { usePollAnalytics } from '@/hooks/usePollAnalytics';

interface BasicAnalyticsProps {
  pollId: string;
  className?: string;
}

export function BasicAnalytics({ pollId, className = '' }: BasicAnalyticsProps) {
  const { analytics, loading } = usePollAnalytics(pollId);

  if (loading) {
    return (
      <Card className={`w-full ${className}`}>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-1/2"></div>
            <div className="grid grid-cols-2 gap-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-12 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!analytics) {
    return (
      <Card className={`w-full ${className}`}>
        <CardContent className="p-6 text-center">
          <TrendingUp className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-muted-foreground">No hay datos de analytics disponibles</p>
        </CardContent>
      </Card>
    );
  }

  const stats = [
    {
      label: 'Visualizaciones',
      value: analytics.views,
      icon: Eye,
      color: 'text-blue-500'
    },
    {
      label: 'Likes',
      value: analytics.likes,
      icon: Heart,
      color: 'text-red-500'
    },
    {
      label: 'Comentarios',
      value: analytics.comments,
      icon: MessageCircle,
      color: 'text-green-500'
    },
    {
      label: 'Compartidos',
      value: analytics.shares,
      icon: Share,
      color: 'text-purple-500'
    }
  ];

  return (
    <Card className={`w-full ${className}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Estadísticas
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <Icon className={`h-5 w-5 ${stat.color}`} />
                <div>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        {Object.keys(analytics.countries).length > 0 && (
          <div className="mt-6">
            <h4 className="font-medium mb-3">Países más activos</h4>
            <div className="space-y-2">
              {Object.entries(analytics.countries)
                .sort(([,a], [,b]) => b - a)
                .slice(0, 3)
                .map(([country, count]) => (
                  <div key={country} className="flex justify-between items-center">
                    <span className="text-sm">{country.toUpperCase()}</span>
                    <Badge variant="secondary">{count}</Badge>
                  </div>
                ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}