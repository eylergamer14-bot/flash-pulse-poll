import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  RefreshCw, 
  Search, 
  Filter, 
  Download, 
  Shield, 
  AlertTriangle,
  Users,
  Activity,
  TrendingUp
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useAuditTrail } from '@/hooks/useAuditTrail';

export function AuditPanel() {
  const {
    auditEntries,
    stats,
    loading,
    filters,
    exportAuditData,
    applyFilters
  } = useAuditTrail();

  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const handleApplyFilters = () => {
    applyFilters({
      action_type: actionFilter || undefined,
      risk_assessment: riskFilter || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined
    });
  };

  const handleClearFilters = () => {
    setActionFilter('');
    setRiskFilter('');
    setDateFrom('');
    setDateTo('');
    applyFilters({});
  };

  const getRiskBadgeVariant = (risk: string) => {
    switch (risk) {
      case 'critical':
        return 'destructive' as const;
      case 'high':
        return 'destructive' as const;
      case 'medium':
        return 'secondary' as const;
      case 'low':
      default:
        return 'outline' as const;
    }
  };

  const filteredEntries = auditEntries.filter(entry => {
    if (!searchTerm) return true;
    return (
      entry.action_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.target_resource.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (entry.target_id && entry.target_id.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  });

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Activity className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Total Acciones</span>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.total_actions.toLocaleString()}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-destructive" />
                <span className="text-sm font-medium">Alto Riesgo</span>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.high_risk_actions.toLocaleString()}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Users className="w-5 h-5 text-accent" />
                <span className="text-sm font-medium">Admins Únicos</span>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.unique_admins}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-success" />
                <span className="text-sm font-medium">Últimas 24h</span>
              </div>
              <p className="text-3xl font-bold mt-2">{stats.actions_last_24h}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Risk Distribution */}
      {stats && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Distribución de Riesgo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-muted-foreground">{stats.risk_distribution.low}</div>
                <div className="text-sm text-muted-foreground">Bajo</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-warning">{stats.risk_distribution.medium}</div>
                <div className="text-sm text-muted-foreground">Medio</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-destructive">{stats.risk_distribution.high}</div>
                <div className="text-sm text-muted-foreground">Alto</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-destructive">{stats.risk_distribution.critical}</div>
                <div className="text-sm text-muted-foreground">Crítico</div>
              </div>
            </div>
            {stats.most_common_action && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm text-muted-foreground">
                  Acción más común: <span className="font-medium">{stats.most_common_action}</span>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <CardTitle>Trail de Auditoría</CardTitle>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={exportAuditData}>
                <Download className="h-4 w-4 mr-2" />
                Exportar
              </Button>
              <Button size="sm" onClick={() => window.location.reload()} disabled={loading}>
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
              placeholder="Buscar en acciones, recursos o IDs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Select value={actionFilter || undefined} onValueChange={setActionFilter}>
              <SelectTrigger>
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Tipo de acción" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las acciones</SelectItem>
                <SelectItem value="user_banned">Usuario baneado</SelectItem>
                <SelectItem value="user_verified">Usuario verificado</SelectItem>
                <SelectItem value="user_promoted">Usuario promovido</SelectItem>
                <SelectItem value="content_removed">Contenido eliminado</SelectItem>
                <SelectItem value="settings_updated">Configuración actualizada</SelectItem>
              </SelectContent>
            </Select>

            <Select value={riskFilter || undefined} onValueChange={setRiskFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Nivel de riesgo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los riesgos</SelectItem>
                <SelectItem value="low">Bajo</SelectItem>
                <SelectItem value="medium">Medio</SelectItem>
                <SelectItem value="high">Alto</SelectItem>
                <SelectItem value="critical">Crítico</SelectItem>
              </SelectContent>
            </Select>

            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              placeholder="Fecha desde"
            />

            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              placeholder="Fecha hasta"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleApplyFilters}>
              Aplicar Filtros
            </Button>
            <Button size="sm" variant="outline" onClick={handleClearFilters}>
              Limpiar
            </Button>
            <Separator orientation="vertical" className="h-6" />
            <span className="text-sm text-muted-foreground">
              {filteredEntries.length} de {auditEntries.length} entradas
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Audit Entries List */}
      <Card>
        <CardContent className="p-0">
          <ScrollArea className="h-96">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="w-6 h-6 animate-spin mr-2" />
                <span>Cargando entradas de auditoría...</span>
              </div>
            ) : filteredEntries.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">No se encontraron entradas que coincidan con los filtros</p>
              </div>
            ) : (
              <div className="space-y-1">
                {filteredEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start gap-4 p-4 border-b border-border/50 hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex-shrink-0 pt-1">
                      <Badge variant={getRiskBadgeVariant(entry.risk_assessment)} className="text-xs">
                        {entry.risk_assessment.toUpperCase()}
                      </Badge>
                    </div>
                    
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {entry.action_type}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
                        </span>
                      </div>
                      
                      <div className="text-sm">
                        <span className="font-medium">Recurso:</span> {entry.target_resource}
                        {entry.target_id && (
                          <>
                            <span className="mx-2">•</span>
                            <span className="font-medium">ID:</span> {entry.target_id}
                          </>
                        )}
                      </div>

                      {(entry.old_values && Object.keys(entry.old_values).length > 0) && (
                        <details className="text-xs text-muted-foreground">
                          <summary className="cursor-pointer hover:text-foreground">
                            Ver cambios realizados
                          </summary>
                          <div className="mt-2 p-3 bg-muted rounded-md space-y-2">
                            <div>
                              <strong>Valores anteriores:</strong>
                              <pre className="mt-1 text-xs overflow-x-auto">
                                {JSON.stringify(entry.old_values, null, 2)}
                              </pre>
                            </div>
                            {entry.new_values && Object.keys(entry.new_values).length > 0 && (
                              <div>
                                <strong>Valores nuevos:</strong>
                                <pre className="mt-1 text-xs overflow-x-auto">
                                  {JSON.stringify(entry.new_values, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        </details>
                      )}

                      {entry.additional_context && Object.keys(entry.additional_context).length > 0 && (
                        <details className="text-xs text-muted-foreground">
                          <summary className="cursor-pointer hover:text-foreground">
                            Ver contexto adicional
                          </summary>
                          <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-x-auto">
                            {JSON.stringify(entry.additional_context, null, 2)}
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