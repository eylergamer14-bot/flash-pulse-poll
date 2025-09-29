import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { 
  Download, 
  Play, 
  Pause, 
  Calendar, 
  Database, 
  FileText, 
  Shield, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Plus,
  Trash2,
  Settings
} from 'lucide-react';
import { useBackups } from '@/hooks/useBackups';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

const BackupsPanel: React.FC = () => {
  const {
    backups,
    schedules,
    statistics,
    loading,
    refreshBackups,
    initiateBackup,
    createSchedule,
    updateSchedule,
    deleteSchedule,
    exportComplianceData
  } = useBackups();

  const [newSchedule, setNewSchedule] = useState<{
    name: string;
    description: string;
    backup_scope: 'full' | 'users' | 'polls' | 'analytics' | 'configuration';
    cron_expression: string;
    retention_days: number;
  }>({
    name: '',
    description: '',
    backup_scope: 'full',
    cron_expression: '0 2 * * *',
    retention_days: 30
  });

  const [exportType, setExportType] = useState('user_activity');
  const [exportDateFrom, setExportDateFrom] = useState('');
  const [exportDateTo, setExportDateTo] = useState('');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'failed': return 'bg-red-500';
      case 'in_progress': return 'bg-blue-500';
      case 'pending': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      case 'failed': return <XCircle className="h-4 w-4" />;
      case 'in_progress': return <Clock className="h-4 w-4 animate-spin" />;
      case 'pending': return <AlertTriangle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getScopeIcon = (scope: string) => {
    switch (scope) {
      case 'full': return <Database className="h-4 w-4" />;
      case 'users': return <Shield className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const formatBytes = (bytes?: number) => {
    if (!bytes) return 'N/A';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  };

  const handleCreateSchedule = async () => {
    await createSchedule(newSchedule);
    setNewSchedule({
      name: '',
      description: '',
      backup_scope: 'full',
      cron_expression: '0 2 * * *',
      retention_days: 30
    });
  };

  const handleInitiateBackup = async (scope: string) => {
    await initiateBackup('manual', scope);
  };

  const handleExport = async () => {
    await exportComplianceData(exportType, exportDateFrom, exportDateTo);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      {statistics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Database className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Total Backups</p>
                  <p className="text-2xl font-bold">{statistics.total_backups}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <div>
                  <p className="text-sm font-medium">Tasa de Éxito</p>
                  <p className="text-2xl font-bold">{statistics.success_rate}%</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Tamaño Total</p>
                  <p className="text-2xl font-bold">{statistics.total_backup_size_mb} MB</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Clock className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Último Backup</p>
                  <p className="text-sm">
                    {statistics.last_successful_backup 
                      ? formatDistanceToNow(new Date(statistics.last_successful_backup), { 
                          addSuffix: true, 
                          locale: es 
                        })
                      : 'Nunca'
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="backups" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="backups">Backups</TabsTrigger>
          <TabsTrigger value="schedules">Programaciones</TabsTrigger>
          <TabsTrigger value="manual">Backup Manual</TabsTrigger>
          <TabsTrigger value="export">Exportar Datos</TabsTrigger>
        </TabsList>

        <TabsContent value="backups" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Historial de Backups</CardTitle>
                  <CardDescription>
                    Lista de todos los backups realizados
                  </CardDescription>
                </div>
                <Button onClick={refreshBackups} variant="outline" size="sm">
                  Actualizar
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {backups.map((backup) => (
                  <div 
                    key={backup.id} 
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(backup.status)}
                        {getScopeIcon(backup.backup_scope)}
                      </div>
                      <div>
                        <p className="font-medium">
                          Backup {backup.backup_scope} ({backup.backup_type})
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(backup.created_at), { 
                            addSuffix: true, 
                            locale: es 
                          })}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-sm font-medium">
                          {formatBytes(backup.file_size_bytes)}
                        </p>
                        {backup.records_count && (
                          <p className="text-xs text-muted-foreground">
                            {backup.records_count} registros
                          </p>
                        )}
                      </div>
                      <Badge className={getStatusColor(backup.status)}>
                        {backup.status}
                      </Badge>
                    </div>
                  </div>
                ))}
                
                {backups.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No hay backups disponibles
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="schedules" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Programaciones de Backup</CardTitle>
                  <CardDescription>
                    Gestiona las programaciones automáticas de backup
                  </CardDescription>
                </div>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Nueva Programación
                    </Button>
                  </DialogTrigger>
                  <DialogContent aria-describedby="backup-schedule-description">
                    <DialogHeader>
                      <DialogTitle>Crear Programación de Backup</DialogTitle>
                      <DialogDescription id="backup-schedule-description">
                        Configura backups automáticos para proteger tus datos de forma regular
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="schedule-name">Nombre</Label>
                        <Input
                          id="schedule-name"
                          value={newSchedule.name}
                          onChange={(e) => setNewSchedule({...newSchedule, name: e.target.value})}
                          placeholder="Backup diario completo"
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="schedule-scope">Alcance</Label>
                        <Select
                          value={newSchedule.backup_scope}
                          onValueChange={(value) => 
                            setNewSchedule({...newSchedule, backup_scope: value as 'full' | 'users' | 'polls' | 'analytics' | 'configuration'})
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="full">Completo</SelectItem>
                            <SelectItem value="users">Solo Usuarios</SelectItem>
                            <SelectItem value="polls">Solo Encuestas</SelectItem>
                            <SelectItem value="analytics">Solo Analytics</SelectItem>
                            <SelectItem value="configuration">Solo Configuración</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="schedule-cron">Expresión Cron</Label>
                        <Input
                          id="schedule-cron"
                          value={newSchedule.cron_expression}
                          onChange={(e) => setNewSchedule({...newSchedule, cron_expression: e.target.value})}
                          placeholder="0 2 * * *"
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="schedule-retention">Retención (días)</Label>
                        <Input
                          id="schedule-retention"
                          type="number"
                          value={newSchedule.retention_days}
                          onChange={(e) => setNewSchedule({...newSchedule, retention_days: parseInt(e.target.value)})}
                        />
                      </div>
                      
                      <Button onClick={handleCreateSchedule} className="w-full">
                        Crear Programación
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {schedules.map((schedule) => (
                  <div 
                    key={schedule.id} 
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4" />
                        {getScopeIcon(schedule.backup_scope)}
                      </div>
                      <div>
                        <p className="font-medium">{schedule.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {schedule.cron_expression} • Retención: {schedule.retention_days} días
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={schedule.is_active}
                        onCheckedChange={(checked) => updateSchedule(schedule.id, { is_active: checked })}
                      />
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>¿Eliminar programación?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta acción no se puede deshacer. Se eliminará permanentemente la programación "{schedule.name}".
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteSchedule(schedule.id)}>
                              Eliminar
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                ))}
                
                {schedules.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No hay programaciones configuradas
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manual" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Backup Manual</CardTitle>
              <CardDescription>
                Inicia un backup inmediato de los datos seleccionados
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Button 
                  onClick={() => handleInitiateBackup('full')}
                  className="h-24 flex-col"
                  variant="outline"
                >
                  <Database className="h-8 w-8 mb-2" />
                  Backup Completo
                </Button>
                
                <Button 
                  onClick={() => handleInitiateBackup('users')}
                  className="h-24 flex-col"
                  variant="outline"
                >
                  <Shield className="h-8 w-8 mb-2" />
                  Solo Usuarios
                </Button>
                
                <Button 
                  onClick={() => handleInitiateBackup('polls')}
                  className="h-24 flex-col"
                  variant="outline"
                >
                  <FileText className="h-8 w-8 mb-2" />
                  Solo Encuestas
                </Button>
                
                <Button 
                  onClick={() => handleInitiateBackup('analytics')}
                  className="h-24 flex-col"
                  variant="outline"
                >
                  <FileText className="h-8 w-8 mb-2" />
                  Solo Analytics
                </Button>
                
                <Button 
                  onClick={() => handleInitiateBackup('configuration')}
                  className="h-24 flex-col"
                  variant="outline"
                >
                  <Settings className="h-8 w-8 mb-2" />
                  Solo Configuración
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="export" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Exportar Datos de Compliance</CardTitle>
              <CardDescription>
                Exporta datos específicos para cumplimiento normativo
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="export-type">Tipo de Exportación</Label>
                  <Select value={exportType} onValueChange={setExportType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user_activity">Actividad de Usuarios</SelectItem>
                      <SelectItem value="content_reports">Reportes de Contenido</SelectItem>
                      <SelectItem value="security_events">Eventos de Seguridad</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="export-date-from">Fecha Desde</Label>
                    <Input
                      id="export-date-from"
                      type="date"
                      value={exportDateFrom}
                      onChange={(e) => setExportDateFrom(e.target.value)}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="export-date-to">Fecha Hasta</Label>
                    <Input
                      id="export-date-to"
                      type="date"
                      value={exportDateTo}
                      onChange={(e) => setExportDateTo(e.target.value)}
                    />
                  </div>
                </div>
                
                <Button onClick={handleExport} className="w-full">
                  <Download className="h-4 w-4 mr-2" />
                  Exportar Datos
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default BackupsPanel;