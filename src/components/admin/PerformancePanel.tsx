import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  RefreshCw, 
  Download,
  Cpu,
  HardDrive,
  Zap,
  Database,
  Globe,
  Users,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle,
  Clock
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { usePerformanceMetrics } from '@/hooks/usePerformanceMetrics';

export function PerformancePanel() {
  const {
    metrics,
    stats,
    trends,
    loading,
    generatePerformanceReport,
    refreshAllMetrics
  } = usePerformanceMetrics();

  const getHealthStatus = (value: number, warning: number, critical: number) => {
    if (value >= critical) return { status: 'critical', color: 'text-destructive' };
    if (value >= warning) return { status: 'warning', color: 'text-warning' };
    return { status: 'healthy', color: 'text-success' };
  };

  const getHealthIcon = (status: string) => {
    switch (status) {
      case 'critical':
        return <AlertTriangle className="w-4 h-4 text-destructive" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-warning" />;
      default:
        return <CheckCircle className="w-4 h-4 text-success" />;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-destructive" />;
      case 'down':
        return <TrendingDown className="w-4 h-4 text-success" />;
      default:
        return <Minus className="w-4 h-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* System Health Overview */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <Cpu className="w-5 h-5 text-primary" />
                    <span className="text-sm font-medium">CPU</span>
                  </div>
                  <p className="text-2xl font-bold mt-2">{stats.system_health.cpu_usage.toFixed(1)}%</p>
                </div>
                <div className="w-16">
                  <Progress value={stats.system_health.cpu_usage} className="h-2" />
                  {getHealthIcon(getHealthStatus(stats.system_health.cpu_usage, 70, 90).status)}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <Zap className="w-5 h-5 text-accent" />
                    <span className="text-sm font-medium">Memoria</span>
                  </div>
                  <p className="text-2xl font-bold mt-2">{stats.system_health.memory_usage.toFixed(1)}%</p>
                </div>
                <div className="w-16">
                  <Progress value={stats.system_health.memory_usage} className="h-2" />
                  {getHealthIcon(getHealthStatus(stats.system_health.memory_usage, 80, 95).status)}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <HardDrive className="w-5 h-5 text-warning" />
                    <span className="text-sm font-medium">Disco</span>
                  </div>
                  <p className="text-2xl font-bold mt-2">{stats.system_health.disk_usage.toFixed(1)}%</p>
                </div>
                <div className="w-16">
                  <Progress value={stats.system_health.disk_usage} className="h-2" />
                  {getHealthIcon(getHealthStatus(stats.system_health.disk_usage, 80, 95).status)}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Clock className="w-5 h-5 text-success" />
                <span className="text-sm font-medium">Uptime</span>
              </div>
              <p className="text-2xl font-bold mt-2">{stats.system_health.uptime.toFixed(1)}%</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Database & API Metrics */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                Métricas de Base de Datos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Conexiones Activas</span>
                <span className="text-lg font-semibold">{stats.database_metrics.connection_count}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm">Tiempo Promedio Query</span>
                <span className="text-lg font-semibold">{stats.database_metrics.query_avg_time.toFixed(1)}ms</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm">Queries Lentas</span>
                <Badge variant={stats.database_metrics.slow_queries > 5 ? "destructive" : "outline"}>
                  {stats.database_metrics.slow_queries}
                </Badge>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm">Deadlocks</span>
                <Badge variant={stats.database_metrics.deadlocks > 0 ? "destructive" : "outline"}>
                  {stats.database_metrics.deadlocks}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5" />
                Métricas de API
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Requests/min</span>
                <span className="text-lg font-semibold">{stats.api_metrics.requests_per_minute.toFixed(0)}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm">Tasa de Error</span>
                <Badge variant={stats.api_metrics.error_rate > 5 ? "destructive" : "outline"}>
                  {stats.api_metrics.error_rate.toFixed(2)}%
                </Badge>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm">Tiempo Respuesta</span>
                <span className="text-lg font-semibold">{stats.api_metrics.avg_response_time.toFixed(0)}ms</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm">Conexiones Activas</span>
                <span className="text-lg font-semibold">{stats.api_metrics.active_connections}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* User & Alert Metrics */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Métricas de Usuarios
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Usuarios Activos</span>
                <span className="text-lg font-semibold">{stats.user_metrics.active_users}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm">Sesiones Hoy</span>
                <span className="text-lg font-semibold">{stats.user_metrics.sessions_today}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm">Bounce Rate</span>
                <span className="text-lg font-semibold">{stats.user_metrics.bounce_rate.toFixed(1)}%</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm">Duración Sesión</span>
                <span className="text-lg font-semibold">{stats.user_metrics.avg_session_duration.toFixed(1)}min</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Estado de Alertas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Total Alertas</span>
                <span className="text-lg font-semibold">{stats.alerts.total}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm">Críticas</span>
                <Badge variant={stats.alerts.critical > 0 ? "destructive" : "outline"}>
                  {stats.alerts.critical}
                </Badge>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm">Advertencias</span>
                <Badge variant={stats.alerts.warning > 3 ? "secondary" : "outline"}>
                  {stats.alerts.warning}
                </Badge>
              </div>

              <div className="mt-4 pt-4 border-t">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Estado General</span>
                  {getHealthIcon(stats.alerts.critical > 0 ? 'critical' : stats.alerts.warning > 3 ? 'warning' : 'healthy')}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Performance Trends */}
      {trends.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Tendencias de Performance (24h)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends[0]?.values || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="timestamp" 
                    tickFormatter={(value) => new Date(value).toLocaleTimeString()}
                  />
                  <YAxis />
                  <Tooltip 
                    labelFormatter={(value) => new Date(value).toLocaleString()}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="value" 
                    stroke="hsl(var(--primary))" 
                    fill="hsl(var(--primary) / 0.2)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
              {trends.slice(0, 4).map((trend) => (
                <div key={trend.metric_name} className="text-center">
                  <div className="flex items-center justify-center gap-2">
                    {getTrendIcon(trend.trend)}
                    <span className="text-sm font-medium">{trend.metric_name}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {trend.change_percentage > 0 ? '+' : ''}{trend.change_percentage}%
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Herramientas de Performance</CardTitle>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={generatePerformanceReport}>
                <Download className="h-4 w-4 mr-2" />
                Generar Reporte
              </Button>
              <Button size="sm" onClick={refreshAllMetrics} disabled={loading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Actualizar
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}