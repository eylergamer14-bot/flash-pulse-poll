import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { 
  RefreshCw, 
  Search, 
  Filter, 
  Download,
  FileText,
  AlertCircle,
  Info,
  AlertTriangle,
  XCircle,
  Bug,
  Trash2,
  BarChart3
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useAdvancedLogs } from '@/hooks/useAdvancedLogs';

export function AdvancedLogsPanel() {
  const {
    logs,
    stats,
    loading,
    exportLogs,
    clearOldLogs,
    applyFilters,
    refreshStats
  } = useAdvancedLogs();

  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const handleApplyFilters = () => {
    applyFilters({
      log_level: levelFilter || undefined,
      source: sourceFilter || undefined,
      user_id: userFilter || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      search_term: searchTerm || undefined
    });
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setLevelFilter('');
    setSourceFilter('');
    setUserFilter('');
    setDateFrom('');
    setDateTo('');
    applyFilters({});
  };

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'critical':
        return <XCircle className="w-4 h-4" />;
      case 'error':
        return <AlertCircle className="w-4 h-4" />;
      case 'warn':
        return <AlertTriangle className="w-4 h-4" />;
      case 'info':
        return <Info className="w-4 h-4" />;
      case 'debug':
        return <Bug className="w-4 h-4" />;
      default:
        return <Info className="w-4 h-4" />;
    }
  };

  const getLevelBadgeVariant = (level: string) => {
    switch (level) {
      case 'critical':
      case 'error':
        return 'destructive' as const;
      case 'warn':
        return 'secondary' as const;
      case 'info':
        return 'default' as const;
      case 'debug':
        return 'outline' as const;
      default:
        return 'default' as const;
    }
  };

  const uniqueSources = stats ? Object.keys(stats.source_distribution) : [];

  return (
    <div className="space-y-6">
      {/* Statistics */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Total Logs</span>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.total_logs.toLocaleString()}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5 text-destructive" />
                <span className="text-sm font-medium">Errores</span>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.error_count + stats.critical_count}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-warning" />
                <span className="text-sm font-medium">Tasa de Error</span>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.error_rate}%</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <RefreshCw className="w-5 h-5 text-success" />
                <span className="text-sm font-medium">Última Hora</span>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.logs_last_hour}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Level Distribution */}
      {stats && (
        <Card>
          <CardHeader>
            <CardTitle>Distribución por Nivel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-destructive" />
                    <span className="text-sm">Críticos</span>
                  </div>
                  <span className="text-sm font-medium">{stats.level_distribution.critical}</span>
                </div>
                <Progress value={(stats.level_distribution.critical / stats.total_logs) * 100} className="h-2" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-destructive" />
                    <span className="text-sm">Errores</span>
                  </div>
                  <span className="text-sm font-medium">{stats.level_distribution.error}</span>
                </div>
                <Progress value={(stats.level_distribution.error / stats.total_logs) * 100} className="h-2" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-warning" />
                    <span className="text-sm">Advertencias</span>
                  </div>
                  <span className="text-sm font-medium">{stats.level_distribution.warn}</span>
                </div>
                <Progress value={(stats.level_distribution.warn / stats.total_logs) * 100} className="h-2" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-primary" />
                    <span className="text-sm">Información</span>
                  </div>
                  <span className="text-sm font-medium">{stats.level_distribution.info}</span>
                </div>
                <Progress value={(stats.level_distribution.info / stats.total_logs) * 100} className="h-2" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <CardTitle>Logs del Sistema</CardTitle>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => exportLogs('csv')}>
                <Download className="h-4 w-4 mr-2" />
                CSV
              </Button>
              <Button size="sm" variant="outline" onClick={() => exportLogs('json')}>
                <Download className="h-4 w-4 mr-2" />
                JSON
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => clearOldLogs(30)}
                className="text-destructive"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Limpiar
              </Button>
              <Button size="sm" onClick={() => { refreshStats(); handleApplyFilters(); }} disabled={loading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Actualizar
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar en mensajes de log..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <Select value={levelFilter || undefined} onValueChange={setLevelFilter}>
              <SelectTrigger>
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Nivel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="critical">Crítico</SelectItem>
                <SelectItem value="error">Error</SelectItem>
                <SelectItem value="warn">Advertencia</SelectItem>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="debug">Debug</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sourceFilter || undefined} onValueChange={setSourceFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Fuente" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {uniqueSources.filter(source => source && source.trim()).map((source) => (
                  <SelectItem key={source} value={source}>{source}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              placeholder="Usuario ID"
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
            />

            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              placeholder="Desde"
            />

            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              placeholder="Hasta"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleApplyFilters}>
              Aplicar Filtros
            </Button>
            <Button size="sm" variant="outline" onClick={handleClearFilters}>
              Limpiar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Logs List */}
      <Card>
        <CardContent className="p-0">
          <ScrollArea className="h-96">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="w-6 h-6 animate-spin mr-2" />
                <span>Cargando logs...</span>
              </div>
            ) : logs.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">No se encontraron logs que coincidan con los filtros</p>
              </div>
            ) : (
              <div className="space-y-1">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 p-4 border-b border-border/50 hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex-shrink-0 pt-1">
                      <Badge variant={getLevelBadgeVariant(log.log_level)} className="text-xs flex items-center gap-1">
                        {getLevelIcon(log.log_level)}
                        {log.log_level.toUpperCase()}
                      </Badge>
                    </div>
                    
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {log.source}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                        </span>
                        {log.user_id && (
                          <>
                            <span className="text-xs text-muted-foreground">•</span>
                            <span className="text-xs text-muted-foreground">Usuario: {log.user_id.slice(0, 8)}...</span>
                          </>
                        )}
                      </div>
                      
                      <p className="text-sm break-words">{log.message}</p>
                      
                      {log.ip_address && (
                        <p className="text-xs text-muted-foreground">IP: {log.ip_address}</p>
                      )}

                      {log.details && Object.keys(log.details).length > 0 && (
                        <details className="text-xs text-muted-foreground">
                          <summary className="cursor-pointer hover:text-foreground">
                            Ver detalles
                          </summary>
                          <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-x-auto">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        </details>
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