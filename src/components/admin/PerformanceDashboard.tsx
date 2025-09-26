import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Activity, Cpu, HardDrive, Users, Database, Clock, AlertTriangle, RefreshCw } from 'lucide-react';
import { usePerformanceMonitoring } from '@/hooks/usePerformanceMonitoring';
import { AlertsPanel } from './AlertsPanel';
import { SystemLogs } from './SystemLogs';
import { MetricChart } from './MetricChart';

export function PerformanceDashboard() {
  const {
    metrics,
    alerts,
    logs,
    metricHistory,
    loading,
    refreshMetrics,
    resolveAlert,
    getLogs,
    getMetricHistory
  } = usePerformanceMonitoring();

  const getStatusColor = (value: number, warning: number, critical: number) => {
    if (value >= critical) return 'hsl(var(--destructive))';
    if (value >= warning) return 'hsl(var(--warning))';
    return 'hsl(var(--success))';
  };

  const getStatusVariant = (value: number, warning: number, critical: number) => {
    if (value >= critical) return 'destructive';
    if (value >= warning) return 'secondary';
    return 'default';
  };

  const formatUptime = (hours: number) => {
    const days = Math.floor(hours / 24);
    const remainingHours = Math.floor(hours % 24);
    return `${days}d ${remainingHours}h`;
  };

  if (loading && !metrics) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Performance Dashboard</h2>
          <Button disabled>
            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            Loading...
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-6 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-2 bg-muted rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Performance Dashboard</h2>
        <Button onClick={refreshMetrics} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CPU Usage</CardTitle>
            <Cpu className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.cpu_usage?.toFixed(1)}%</div>
            <Progress 
              value={metrics?.cpu_usage || 0} 
              className="mt-2"
              style={{ '--progress-foreground': getStatusColor(metrics?.cpu_usage || 0, 80, 95) } as any}
            />
            <Badge variant={getStatusVariant(metrics?.cpu_usage || 0, 80, 95)} className="mt-2">
              {metrics?.cpu_usage && metrics.cpu_usage >= 95 ? 'Critical' : 
               metrics?.cpu_usage && metrics.cpu_usage >= 80 ? 'Warning' : 'Normal'}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.memory_usage?.toFixed(1)}%</div>
            <Progress 
              value={metrics?.memory_usage || 0} 
              className="mt-2"
              style={{ '--progress-foreground': getStatusColor(metrics?.memory_usage || 0, 85, 95) } as any}
            />
            <Badge variant={getStatusVariant(metrics?.memory_usage || 0, 85, 95)} className="mt-2">
              {metrics?.memory_usage && metrics.memory_usage >= 95 ? 'Critical' : 
               metrics?.memory_usage && metrics.memory_usage >= 85 ? 'Warning' : 'Normal'}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Disk Usage</CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.disk_usage?.toFixed(1)}%</div>
            <Progress 
              value={metrics?.disk_usage || 0} 
              className="mt-2"
              style={{ '--progress-foreground': getStatusColor(metrics?.disk_usage || 0, 80, 90) } as any}
            />
            <Badge variant={getStatusVariant(metrics?.disk_usage || 0, 80, 90)} className="mt-2">
              {metrics?.disk_usage && metrics.disk_usage >= 90 ? 'Critical' : 
               metrics?.disk_usage && metrics.disk_usage >= 80 ? 'Warning' : 'Normal'}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Response Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.response_time_ms?.toFixed(0)}ms</div>
            <div className="text-xs text-muted-foreground mt-1">
              Average response time
            </div>
            <Badge variant={getStatusVariant(metrics?.response_time_ms || 0, 500, 1000)} className="mt-2">
              {metrics?.response_time_ms && metrics.response_time_ms >= 1000 ? 'Critical' : 
               metrics?.response_time_ms && metrics.response_time_ms >= 500 ? 'Warning' : 'Normal'}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.active_users_1h || 0}</div>
            <div className="text-xs text-muted-foreground mt-1">
              Last hour
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Uptime</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics?.uptime_hours ? formatUptime(metrics.uptime_hours) : '0d 0h'}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {metrics?.db_connections || 0} DB connections
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts Summary */}
      {alerts.length > 0 && (
        <Card className="border-warning">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Active Alerts ({alerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {alerts.slice(0, 3).map((alert) => (
                <div key={alert.id} className="flex items-center justify-between p-2 bg-muted rounded">
                  <div>
                    <Badge variant={
                      alert.severity === 'critical' ? 'destructive' : 
                      alert.severity === 'warning' ? 'secondary' : 'default'
                    }>
                      {alert.severity}
                    </Badge>
                    <span className="ml-2 text-sm">{alert.title}</span>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => resolveAlert(alert.id)}>
                    Resolve
                  </Button>
                </div>
              ))}
              {alerts.length > 3 && (
                <div className="text-sm text-muted-foreground">
                  +{alerts.length - 3} more alerts
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detailed Tabs */}
      <Tabs defaultValue="metrics" className="w-full">
        <TabsList>
          <TabsTrigger value="metrics">Metrics</TabsTrigger>
          <TabsTrigger value="alerts">Alerts</TabsTrigger>
          <TabsTrigger value="logs">System Logs</TabsTrigger>
        </TabsList>
        
        <TabsContent value="metrics" className="space-y-4">
          <MetricChart 
            metricHistory={metricHistory}
            getMetricHistory={getMetricHistory}
          />
        </TabsContent>
        
        <TabsContent value="alerts">
          <AlertsPanel alerts={alerts} onResolveAlert={resolveAlert} />
        </TabsContent>
        
        <TabsContent value="logs">
          <SystemLogs logs={logs} onRefreshLogs={getLogs} />
        </TabsContent>
      </Tabs>
    </div>
  );
}