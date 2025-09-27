import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  Users, 
  BarChart3, 
  Eye, 
  Heart, 
  MessageCircle,
  Share,
  Download,
  RefreshCw,
  Calendar,
  Filter
} from 'lucide-react';
import { InteractiveChart } from './InteractiveChart';
import { RealTimeMetrics } from './RealTimeMetrics';
import { AnalyticsFilters } from './AnalyticsFilters';
import { useAdvancedAnalytics } from '@/hooks/useAdvancedAnalytics';

interface AdvancedAnalyticsDashboardProps {
  pollId?: string;
  className?: string;
}

export function AdvancedAnalyticsDashboard({ pollId, className = '' }: AdvancedAnalyticsDashboardProps) {
  const [selectedTab, setSelectedTab] = useState('overview');
  const [dateRange, setDateRange] = useState(30);
  const [filters, setFilters] = useState({
    category: 'all',
    country: 'all',
    device: 'all'
  });

  const {
    overviewData,
    engagementData,
    userGrowthData,
    geographicData,
    deviceData,
    hourlyData,
    topPolls,
    loading,
    error,
    lastUpdated,
    refetch,
    exportReport
  } = useAdvancedAnalytics({ pollId, dateRange, filters });

  const handleExportReport = async () => {
    try {
      await exportReport();
    } catch (error) {
      console.error('Error exporting report:', error);
    }
  };

  const overviewMetrics = [
    {
      title: 'Total Visualizaciones',
      value: overviewData?.totalViews || 0,
      change: overviewData?.viewsChange || 0,
      icon: Eye,
      color: 'text-blue-500'
    },
    {
      title: 'Engagement Rate',
      value: `${overviewData?.engagementRate || 0}%`,
      change: overviewData?.engagementChange || 0,
      icon: TrendingUp,
      color: 'text-green-500'
    },
    {
      title: 'Usuarios Activos',
      value: overviewData?.activeUsers || 0,
      change: overviewData?.usersChange || 0,
      icon: Users,
      color: 'text-purple-500'
    },
    {
      title: 'Contenido Creado',
      value: overviewData?.totalPolls || 0,
      change: overviewData?.pollsChange || 0,
      icon: BarChart3,
      color: 'text-orange-500'
    }
  ];

  if (loading) {
    return (
      <div className={`space-y-6 ${className}`}>
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-muted rounded-lg"></div>
            ))}
          </div>
          <div className="h-96 bg-muted rounded-lg"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className={className}>
        <CardContent className="p-6 text-center">
          <TrendingUp className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button onClick={refetch} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Reintentar
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            Analytics Dashboard
          </h2>
          <p className="text-muted-foreground">
            Insights profundos y métricas en tiempo real
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            <Calendar className="h-3 w-3 mr-1" />
            Última actualización: {lastUpdated ? new Date(lastUpdated).toLocaleTimeString() : 'N/A'}
          </Badge>
          <Button onClick={refetch} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button onClick={handleExportReport} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Filters */}
      <AnalyticsFilters 
        dateRange={dateRange}
        filters={filters}
        onDateRangeChange={setDateRange}
        onFiltersChange={setFilters}
      />

      {/* Real-time Metrics */}
      <RealTimeMetrics pollId={pollId} />

      {/* Overview Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {overviewMetrics.map((metric, index) => {
          const Icon = metric.icon;
          const isPositive = metric.change >= 0;
          
          return (
            <Card key={index} className="glass-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">
                      {metric.title}
                    </p>
                    <p className="text-2xl font-bold">{metric.value}</p>
                    {metric.change !== 0 && (
                      <div className={`flex items-center text-xs ${
                        isPositive ? 'text-green-600' : 'text-red-600'
                      }`}>
                        <TrendingUp className={`h-3 w-3 mr-1 ${
                          !isPositive ? 'rotate-180' : ''
                        }`} />
                        {Math.abs(metric.change)}% vs período anterior
                      </div>
                    )}
                  </div>
                  <Icon className={`h-8 w-8 ${metric.color}`} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Interactive Charts */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Resumen</TabsTrigger>
          <TabsTrigger value="engagement">Engagement</TabsTrigger>
          <TabsTrigger value="users">Usuarios</TabsTrigger>
          <TabsTrigger value="geography">Geografía</TabsTrigger>
          <TabsTrigger value="performance">Rendimiento</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <InteractiveChart
              title="Actividad General"
              data={overviewData?.activityData || []}
              type="area"
              dataKeys={['views', 'votes', 'likes', 'comments']}
              colors={['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(213 100% 70%)', 'hsl(17 100% 70%)']}
            />
            <InteractiveChart
              title="Actividad por Hora"
              data={hourlyData || []}
              type="bar"
              dataKeys={['activity']}
              colors={['hsl(var(--primary))']}
            />
          </div>
        </TabsContent>

        <TabsContent value="engagement" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <InteractiveChart
              title="Métricas de Engagement"
              data={engagementData || []}
              type="line"
              dataKeys={['likes', 'comments', 'shares']}
              colors={['hsl(0 84% 60%)', 'hsl(142 76% 36%)', 'hsl(262 83% 58%)']}
            />
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Top Contenido
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {topPolls?.slice(0, 5).map((poll, index) => (
                    <div key={poll.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Badge variant="secondary">#{index + 1}</Badge>
                        <div>
                          <p className="font-medium text-sm truncate max-w-48">
                            {poll.title}
                          </p>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Eye className="h-3 w-3" />
                              {poll.views}
                            </span>
                            <span className="flex items-center gap-1">
                              <Heart className="h-3 w-3" />
                              {poll.likes}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-sm">{poll.engagement_score}%</p>
                        <p className="text-xs text-muted-foreground">engagement</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <InteractiveChart
            title="Crecimiento de Usuarios"
            data={userGrowthData || []}
            type="area"
            dataKeys={['newUsers', 'totalUsers']}
            colors={['hsl(var(--accent))', 'hsl(var(--primary))']}
          />
        </TabsContent>

        <TabsContent value="geography" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <InteractiveChart
              title="Distribución Geográfica"
              data={geographicData || []}
              type="pie"
              dataKeys={['value']}
              colors={['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(142 76% 36%)', 'hsl(262 83% 58%)', 'hsl(38 92% 50%)']}
            />
            <InteractiveChart
              title="Dispositivos"
              data={deviceData || []}
              type="donut"
              dataKeys={['value']}
              colors={['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(142 76% 36%)']}
            />
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <InteractiveChart
            title="Métricas de Rendimiento"
            data={overviewData?.performanceData || []}
            type="line"
            dataKeys={['response_time', 'engagement_rate']}
            colors={['hsl(var(--accent))', 'hsl(var(--primary))']}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}