import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Activity, 
  Users, 
  Eye, 
  TrendingUp, 
  Zap,
  Clock,
  AlertTriangle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface RealTimeMetricsProps {
  pollId?: string;
  className?: string;
}

interface LiveMetrics {
  activeUsers: number;
  currentViews: number;
  engagement: number;
  peakHour: string;
  trending: Array<{
    id: string;
    title: string;
    score: number;
  }>;
  alerts: Array<{
    type: 'success' | 'warning' | 'error';
    message: string;
    timestamp: Date;
  }>;
}

export function RealTimeMetrics({ pollId, className = '' }: RealTimeMetricsProps) {
  const [metrics, setMetrics] = useState<LiveMetrics>({
    activeUsers: 0,
    currentViews: 0,
    engagement: 0,
    peakHour: '00:00',
    trending: [],
    alerts: []
  });
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    // Simulate real-time data updates
    const interval = setInterval(() => {
      fetchLiveMetrics();
    }, 5000); // Update every 5 seconds

    // Set up real-time subscription
    const channel = supabase
      .channel('analytics-updates')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: pollId ? 'poll_analytics_events' : 'votes'
        }, 
        (payload) => {
          console.log('Real-time analytics update:', payload);
          handleRealTimeUpdate(payload);
        }
      )
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED');
      });

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [pollId]);

  const fetchLiveMetrics = async () => {
    try {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

      // Get active users (users who interacted in the last hour)
      const { data: activeUsersData } = await supabase
        .from('votes')
        .select('user_id')
        .gte('created_at', oneHourAgo.toISOString())
        .not('user_id', 'is', null);

      const activeUsers = new Set(activeUsersData?.map(v => v.user_id) || []).size;

      // Get current views (last 5 minutes)
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
      const { data: recentViews } = await supabase
        .from('poll_analytics_events')
        .select('id')
        .eq('event_type', 'view')
        .gte('created_at', fiveMinutesAgo.toISOString());

      const currentViews = recentViews?.length || 0;

      // Calculate engagement rate
      const { data: allEvents } = await supabase
        .from('poll_analytics_events')
        .select('event_type')
        .gte('created_at', oneHourAgo.toISOString());

      const views = allEvents?.filter(e => e.event_type === 'view').length || 0;
      const interactions = allEvents?.filter(e => ['vote', 'like', 'comment', 'share'].includes(e.event_type)).length || 0;
      const engagement = views > 0 ? Math.round((interactions / views) * 100) : 0;

      // Get peak hour
      const { data: hourlyData } = await supabase
        .from('poll_analytics_events')
        .select('created_at')
        .gte('created_at', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString());

      const hourCounts: Record<string, number> = {};
      hourlyData?.forEach(event => {
        const hour = new Date(event.created_at).getHours();
        const hourKey = `${hour.toString().padStart(2, '0')}:00`;
        hourCounts[hourKey] = (hourCounts[hourKey] || 0) + 1;
      });

      const peakHour = Object.entries(hourCounts)
        .sort(([,a], [,b]) => b - a)[0]?.[0] || '00:00';

      // Get trending polls
      const { data: trendingPolls } = await supabase
        .from('polls')
        .select(`
          id,
          title,
          votes_count,
          likes_count,
          comments_count,
          created_at
        `)
        .eq('is_active', true)
        .order('trending_score', { ascending: false })
        .limit(3);

      const trending = trendingPolls?.map(poll => ({
        id: poll.id,
        title: poll.title,
        score: Math.round((poll.votes_count + poll.likes_count * 2 + poll.comments_count) / 
               Math.max(1, Math.ceil((Date.now() - new Date(poll.created_at).getTime()) / (1000 * 60 * 60))))
      })) || [];

      // Generate alerts based on metrics
      const alerts = [];
      
      if (engagement > 80) {
        alerts.push({
          type: 'success' as const,
          message: `🔥 Engagement excepcional: ${engagement}%`,
          timestamp: now
        });
      }
      
      if (activeUsers > 50) {
        alerts.push({
          type: 'success' as const,
          message: `👥 Pico de usuarios activos: ${activeUsers}`,
          timestamp: now
        });
      }
      
      if (currentViews > 20) {
        alerts.push({
          type: 'warning' as const,
          message: `⚡ Alto tráfico en tiempo real: ${currentViews} views/5min`,
          timestamp: now
        });
      }

      setMetrics({
        activeUsers,
        currentViews,
        engagement,
        peakHour,
        trending,
        alerts: alerts.slice(-3) // Keep only last 3 alerts
      });

      setLastUpdate(now);
    } catch (error) {
      console.error('Error fetching live metrics:', error);
    }
  };

  const handleRealTimeUpdate = (payload: any) => {
    // Handle real-time updates from Supabase
    setLastUpdate(new Date());
    
    // Trigger a fresh fetch of metrics
    fetchLiveMetrics();
  };

  const liveStats = [
    {
      label: 'Usuarios Activos',
      value: metrics.activeUsers,
      icon: Users,
      color: 'text-green-500',
      trend: 'live'
    },
    {
      label: 'Views/5min',
      value: metrics.currentViews,
      icon: Eye,
      color: 'text-blue-500',
      trend: 'live'
    },
    {
      label: 'Engagement',
      value: `${metrics.engagement}%`,
      icon: TrendingUp,
      color: 'text-purple-500',
      trend: metrics.engagement > 50 ? 'up' : 'down'
    },
    {
      label: 'Hora Pico',
      value: metrics.peakHour,
      icon: Clock,
      color: 'text-orange-500',
      trend: 'neutral'
    }
  ];

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Connection Status */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          Métricas en Tiempo Real
        </h3>
        <div className="flex items-center gap-2">
          <Badge 
            variant={isConnected ? "default" : "destructive"}
            className="text-xs"
          >
            <div className={`w-2 h-2 rounded-full mr-2 ${
              isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'
            }`} />
            {isConnected ? 'Conectado' : 'Desconectado'}
          </Badge>
          <Badge variant="outline" className="text-xs">
            Actualizado: {lastUpdate.toLocaleTimeString()}
          </Badge>
        </div>
      </div>

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {liveStats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index} className="glass-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      {stat.label}
                    </p>
                    <p className="text-xl font-bold">{stat.value}</p>
                  </div>
                  <div className="relative">
                    <Icon className={`h-6 w-6 ${stat.color}`} />
                    {stat.trend === 'live' && (
                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Trending Content & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Trending */}
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="h-4 w-4 text-accent" />
              Trending Ahora
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {metrics.trending.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No hay contenido trending actualmente
              </p>
            ) : (
              metrics.trending.map((item, index) => (
                <div key={item.id} className="flex items-center justify-between p-2 bg-muted/30 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      #{index + 1}
                    </Badge>
                    <p className="text-sm font-medium truncate max-w-32">
                      {item.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={Math.min(item.score, 100)} className="w-12 h-2" />
                    <span className="text-xs font-bold text-accent">
                      {item.score}
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Real-time Alerts */}
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              Alertas Recientes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {metrics.alerts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No hay alertas recientes
              </p>
            ) : (
              metrics.alerts.map((alert, index) => (
                <div key={index} className="flex items-start gap-3 p-2 bg-muted/30 rounded-lg">
                  <div className={`w-2 h-2 rounded-full mt-2 ${
                    alert.type === 'success' ? 'bg-green-500' :
                    alert.type === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">{alert.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {alert.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}