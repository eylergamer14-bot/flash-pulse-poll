import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { 
  Shield, 
  AlertTriangle, 
  RefreshCw, 
  Download,
  Eye,
  CheckCircle,
  XCircle,
  TrendingUp,
  TrendingDown,
  Minus,
  Scan,
  FileText
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useAdvancedSecurity } from '@/hooks/useAdvancedSecurity';

export function SecurityDashboard() {
  const {
    events,
    alerts,
    stats,
    loading,
    resolveSecurityEvent,
    resolveAlert,
    markAlertAsRead,
    runSecurityScan,
    exportSecurityReport,
    refresh
  } = useAdvancedSecurity();

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'text-destructive';
      case 'high':
      case 'error':
        return 'text-destructive';
      case 'medium':
      case 'warning':
        return 'text-warning';
      case 'low':
      case 'info':
      default:
        return 'text-muted-foreground';
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'destructive' as const;
      case 'high':
      case 'error':
        return 'destructive' as const;
      case 'medium':
      case 'warning':
        return 'secondary' as const;
      case 'low':
      case 'info':
      default:
        return 'outline' as const;
    }
  };

  const getThreatLevelColor = (level: string) => {
    switch (level) {
      case 'critical':
        return 'text-red-600';
      case 'high':
        return 'text-orange-600';
      case 'medium':
        return 'text-yellow-600';
      case 'low':
      default:
        return 'text-green-600';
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
      {/* Security Overview */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <Shield className="w-5 h-5 text-primary" />
                    <span className="text-sm font-medium">Puntuación Seguridad</span>
                  </div>
                  <p className="text-3xl font-bold mt-2">{stats.security_score}/100</p>
                </div>
                <div className="w-16">
                  <Progress value={stats.security_score} className="h-2" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-destructive" />
                <span className="text-sm font-medium">Alertas Activas</span>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.active_alerts}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Eye className="w-5 h-5 text-warning" />
                <span className="text-sm font-medium">Eventos Críticos</span>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.critical_events}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Shield className={`w-5 h-5 ${getThreatLevelColor(stats.threat_level)}`} />
                <span className="text-sm font-medium">Nivel de Amenaza</span>
              </div>
              <p className={`text-3xl font-bold mt-2 capitalize ${getThreatLevelColor(stats.threat_level)}`}>
                {stats.threat_level}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Threat Distribution & Top Threats */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Distribución de Eventos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Críticos</span>
                  <span className="text-sm font-medium text-destructive">{stats.event_distribution.critical}</span>
                </div>
                <Progress value={(stats.event_distribution.critical / stats.total_events) * 100} className="h-2" />
                
                <div className="flex items-center justify-between">
                  <span className="text-sm">Altos</span>
                  <span className="text-sm font-medium text-orange-600">{stats.event_distribution.high}</span>
                </div>
                <Progress value={(stats.event_distribution.high / stats.total_events) * 100} className="h-2" />
                
                <div className="flex items-center justify-between">
                  <span className="text-sm">Medios</span>
                  <span className="text-sm font-medium text-yellow-600">{stats.event_distribution.medium}</span>
                </div>
                <Progress value={(stats.event_distribution.medium / stats.total_events) * 100} className="h-2" />
                
                <div className="flex items-center justify-between">
                  <span className="text-sm">Bajos</span>
                  <span className="text-sm font-medium text-green-600">{stats.event_distribution.low}</span>
                </div>
                <Progress value={(stats.event_distribution.low / stats.total_events) * 100} className="h-2" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Principales Amenazas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stats.top_threats.slice(0, 5).map((threat, index) => (
                  <div key={threat.type} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-lg font-bold text-muted-foreground">#{index + 1}</span>
                      <span className="text-sm font-medium">{threat.type}</span>
                    </div>
                    <Badge variant="outline">{threat.count}</Badge>
                  </div>
                ))}
                {stats.top_threats.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No se detectaron amenazas recientes
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Actions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Herramientas de Seguridad</CardTitle>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={exportSecurityReport}>
                <FileText className="h-4 w-4 mr-2" />
                Exportar Reporte
              </Button>
              <Button size="sm" variant="outline" onClick={runSecurityScan}>
                <Scan className="h-4 w-4 mr-2" />
                Escanear Sistema
              </Button>
              <Button size="sm" onClick={refresh} disabled={loading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Actualizar
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Active Alerts */}
      <Card>
        <CardHeader>
          <CardTitle>Alertas Activas</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-64">
            {alerts.filter(alert => !alert.is_resolved).length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <CheckCircle className="w-12 h-12 text-success mx-auto mb-2" />
                  <p className="text-muted-foreground">No hay alertas activas</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.filter(alert => !alert.is_resolved).map((alert) => (
                  <div key={alert.id} className="flex items-start gap-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                    <Badge variant={getSeverityBadge(alert.severity)} className="mt-1">
                      {alert.severity.toUpperCase()}
                    </Badge>
                    
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium">{alert.title}</h4>
                      <p className="text-sm text-muted-foreground mt-1">{alert.message}</p>
                      <p className="text-xs text-muted-foreground mt-2">
                        {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {!alert.is_read && (
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => markAlertAsRead(alert.id)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => resolveAlert(alert.id)}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Resolver
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Recent Security Events */}
      <Card>
        <CardHeader>
          <CardTitle>Eventos de Seguridad Recientes</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-80">
            {events.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">No hay eventos de seguridad recientes</p>
              </div>
            ) : (
              <div className="space-y-3">
                {events.slice(0, 20).map((event) => (
                  <div key={event.id} className="flex items-start gap-3 p-3 border-b border-border/50">
                    <Badge variant={getSeverityBadge(event.severity)}>
                      {event.severity.toUpperCase()}
                    </Badge>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{event.event_type}</span>
                        <Badge variant="outline" className="text-xs">
                          Riesgo: {event.risk_score}/100
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{event.description}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span>{formatDistanceToNow(new Date(event.created_at), { addSuffix: true })}</span>
                        {event.ip_address && <span>IP: {event.ip_address}</span>}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {event.is_resolved ? (
                        <CheckCircle className="w-4 h-4 text-success" />
                      ) : (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => resolveSecurityEvent(event.id)}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Resolver
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}