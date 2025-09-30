import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Activity, Zap, DollarSign, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';
import { useEdgeFunctionsMonitoring } from '@/hooks/useEdgeFunctionsMonitoring';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export const EdgeFunctionsPanel = () => {
  const { metrics, loading, autoRefresh, setAutoRefresh, refetch } = useEdgeFunctionsMonitoring();

  if (loading && !metrics) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Cargando métricas de Edge Functions...</p>
      </div>
    );
  }

  if (!metrics) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Edge Functions Monitoring</h2>
        <div className="flex items-center space-x-2">
          <Button
            variant={autoRefresh ? 'default' : 'outline'}
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${autoRefresh ? 'animate-spin' : ''}`} />
            {autoRefresh ? 'Auto-refresh ON' : 'Auto-refresh OFF'}
          </Button>
          <Button variant="outline" size="sm" onClick={refetch}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Actualizar
          </Button>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">
            <Activity className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="logs">
            <Zap className="w-4 h-4 mr-2" />
            Logs
          </TabsTrigger>
          <TabsTrigger value="performance">
            <Activity className="w-4 h-4 mr-2" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="costs">
            <DollarSign className="w-4 h-4 mr-2" />
            Costos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-primary">{metrics.overview.totalInvocations24h.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">Invocaciones (24h)</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-accent">{metrics.overview.totalInvocations7d.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">Invocaciones (7d)</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-success">{metrics.overview.successRate}%</p>
                  <p className="text-sm text-muted-foreground">Success Rate</p>
                  <Badge className="mt-2" variant={metrics.overview.successRate > 95 ? 'default' : 'destructive'}>
                    {metrics.overview.successRate > 95 ? 'Saludable' : 'Revisar'}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-warning">{metrics.overview.avgResponseTime}ms</p>
                  <p className="text-sm text-muted-foreground">Avg Response Time</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-destructive">{metrics.overview.errorRate}%</p>
                  <p className="text-sm text-muted-foreground">Error Rate</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Logs en Tiempo Real</CardTitle>
              <CardDescription>Últimas 100 invocaciones - {autoRefresh ? 'Actualización automática cada 10s' : 'Actualización manual'}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Tipo de Request</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Duración</TableHead>
                      <TableHead>Error</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {metrics.logs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          No hay logs disponibles
                        </TableCell>
                      </TableRow>
                    ) : (
                      metrics.logs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(log.timestamp).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{log.requestType}</Badge>
                          </TableCell>
                          <TableCell>
                            {log.status ? (
                              <Badge className="bg-success">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Success
                              </Badge>
                            ) : (
                              <Badge variant="destructive">
                                <AlertCircle className="w-3 h-3 mr-1" />
                                Error
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="font-mono text-sm">{log.duration}ms</TableCell>
                          <TableCell className="max-w-xs truncate text-sm text-destructive">
                            {log.error || '-'}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Performance por Tipo de Request</CardTitle>
              <CardDescription>Últimos 7 días</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tipo de Request</TableHead>
                      <TableHead>Total Calls</TableHead>
                      <TableHead>Avg Duration</TableHead>
                      <TableHead>Error Rate</TableHead>
                      <TableHead>Estado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {metrics.performance.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          No hay datos de performance disponibles
                        </TableCell>
                      </TableRow>
                    ) : (
                      metrics.performance.map((perf, index) => (
                        <TableRow key={index}>
                          <TableCell className="font-medium">{perf.functionName}</TableCell>
                          <TableCell>{perf.totalCalls.toLocaleString()}</TableCell>
                          <TableCell className="font-mono">{perf.avgDuration}ms</TableCell>
                          <TableCell>
                            <Badge variant={perf.errorRate < 5 ? 'default' : 'destructive'}>
                              {perf.errorRate}%
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {perf.errorRate < 5 && perf.avgDuration < 2000 ? (
                              <Badge className="bg-success">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Óptimo
                              </Badge>
                            ) : (
                              <Badge variant="secondary">
                                <AlertCircle className="w-3 h-3 mr-1" />
                                Revisar
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {metrics.performance.length > 0 && (
                <div className="mt-6">
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={metrics.performance}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="functionName" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="avgDuration" fill="hsl(var(--primary))" name="Avg Duration (ms)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="costs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Análisis de Costos (Estimado)</CardTitle>
              <CardDescription>Basado en uso de tokens de Google Gemini - Últimos 30 días</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-6 bg-muted rounded-lg">
                  <p className="text-4xl font-bold text-primary">{metrics.costs.tokensUsed.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground mt-2">Tokens Utilizados</p>
                  <p className="text-xs text-muted-foreground mt-1">Últimos 30 días</p>
                </div>

                <div className="text-center p-6 bg-muted rounded-lg">
                  <p className="text-4xl font-bold text-success">${metrics.costs.estimatedCost}</p>
                  <p className="text-sm text-muted-foreground mt-2">Costo Estimado</p>
                  <p className="text-xs text-muted-foreground mt-1">Basado en Gemini 2.5 Flash</p>
                </div>

                <div className="text-center p-6 bg-muted rounded-lg">
                  <p className="text-4xl font-bold text-warning">${metrics.costs.totalMonthly}</p>
                  <p className="text-sm text-muted-foreground mt-2">Proyección Mensual</p>
                  <p className="text-xs text-muted-foreground mt-1">Si se mantiene el ritmo</p>
                </div>
              </div>

              <div className="mt-6 p-4 bg-muted rounded-lg">
                <h4 className="font-semibold mb-2">Notas sobre Costos</h4>
                <ul className="text-sm space-y-2 list-disc list-inside text-muted-foreground">
                  <li>Los costos son estimaciones basadas en el uso de tokens reportado por Google Gemini</li>
                  <li>Precio aproximado: $0.0002 por 1,000 tokens (Gemini 2.5 Flash promedio)</li>
                  <li>Los costos reales pueden variar según el modelo utilizado en cada request</li>
                  <li>Monitorea el uso para optimizar y reducir costos innecesarios</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
