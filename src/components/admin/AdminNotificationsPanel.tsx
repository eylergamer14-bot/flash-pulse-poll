import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  Bell,
  User,
  Shield,
  AlertTriangle,
  FileText,
  Settings,
  Check,
  CheckCheck,
  Trash2,
  Filter,
  RefreshCw,
  Eye,
  EyeOff
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useAdminNotifications, type AdminNotification } from '@/hooks/useAdminNotifications';

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'new_user':
      return <User className="h-4 w-4 text-blue-500" />;
    case 'user_banned':
      return <Shield className="h-4 w-4 text-red-500" />;
    case 'new_report':
      return <FileText className="h-4 w-4 text-orange-500" />;
    case 'system_alert':
      return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    case 'system':
      return <Settings className="h-4 w-4 text-gray-500" />;
    default:
      return <Bell className="h-4 w-4 text-blue-500" />;
  }
};

const getPriorityColor = (priority: AdminNotification['priority']) => {
  switch (priority) {
    case 'critical':
      return 'destructive';
    case 'high':
      return 'destructive';
    case 'medium':
      return 'secondary';
    case 'low':
      return 'outline';
    default:
      return 'secondary';
  }
};

const getPriorityLabel = (priority: AdminNotification['priority']) => {
  switch (priority) {
    case 'critical':
      return 'Crítica';
    case 'high':
      return 'Alta';
    case 'medium':
      return 'Media';
    case 'low':
      return 'Baja';
    default:
      return 'Media';
  }
};

export const AdminNotificationsPanel = () => {
  const {
    notifications,
    stats,
    isLoading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    getNotificationsByPriority,
    getUnreadNotifications,
    refetch
  } = useAdminNotifications();

  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  // Filter notifications based on current filters
  const filteredNotifications = notifications.filter(notification => {
    if (filterPriority !== 'all' && notification.priority !== filterPriority) {
      return false;
    }
    if (filterType !== 'all' && notification.notification_type !== filterType) {
      return false;
    }
    if (showUnreadOnly && notification.is_read) {
      return false;
    }
    return true;
  });

  const handleRefresh = () => {
    refetch();
  };

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-destructive">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
            <p>Error al cargar las notificaciones: {error}</p>
            <Button onClick={handleRefresh} className="mt-2">
              <RefreshCw className="h-4 w-4 mr-2" />
              Reintentar
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Notificaciones de Administrador</h2>
          <p className="text-muted-foreground">
            Gestiona las notificaciones automáticas del sistema
          </p>
        </div>
        <Button 
          onClick={handleRefresh} 
          disabled={isLoading}
          size="sm"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Actualizar
        </Button>
      </div>

      {/* Statistics Dashboard - 2 Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column - Main Metrics */}
        <div className="space-y-6">
          {/* Total and Unread - Main metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex flex-col items-center text-center space-y-3">
                  <div className="p-3 bg-primary/10 rounded-full">
                    <Bell className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold">{stats.total}</p>
                    <p className="text-sm text-muted-foreground">Total</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-6">
                <div className="flex flex-col items-center text-center space-y-3">
                  <div className="p-3 bg-primary/20 rounded-full">
                    <EyeOff className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-primary">{stats.unread}</p>
                    <p className="text-sm text-muted-foreground">Sin leer</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Time-based metrics */}
          <div>
            <h3 className="text-lg font-semibold mb-3 text-muted-foreground">Por tiempo</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card>
                <CardContent className="p-5">
                  <div className="flex flex-col items-center text-center space-y-2">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-full">
                      <Bell className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-blue-500">{stats.today}</p>
                      <p className="text-sm text-muted-foreground">Hoy</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5">
                  <div className="flex flex-col items-center text-center space-y-2">
                    <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-full">
                      <Bell className="h-5 w-5 text-green-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-green-500">{stats.this_week}</p>
                      <p className="text-sm text-muted-foreground">Esta semana</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Right Column - Priority Hierarchy */}
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-muted-foreground">Por prioridad</h3>
          
          {/* Critical - Largest, most prominent */}
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="p-6">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-4 bg-destructive/20 rounded-full">
                  <AlertTriangle className="h-8 w-8 text-destructive" />
                </div>
                <div>
                  <p className="text-4xl font-bold text-destructive">{stats.critical}</p>
                  <p className="text-base font-medium text-destructive/80">Críticas</p>
                  <p className="text-xs text-muted-foreground">Requieren atención inmediata</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* High and Medium - Side by side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="border-orange-200 dark:border-orange-900/50 bg-orange-50 dark:bg-orange-900/10">
              <CardContent className="p-5">
                <div className="flex flex-col items-center text-center space-y-2">
                  <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-full">
                    <AlertTriangle className="h-6 w-6 text-orange-500" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-orange-500">{stats.high}</p>
                    <p className="text-sm font-medium text-orange-600 dark:text-orange-400">Alta</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-yellow-200 dark:border-yellow-900/50 bg-yellow-50 dark:bg-yellow-900/10">
              <CardContent className="p-5">
                <div className="flex flex-col items-center text-center space-y-2">
                  <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-full">
                    <AlertTriangle className="h-6 w-6 text-yellow-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-yellow-500">{stats.medium}</p>
                    <p className="text-sm font-medium text-yellow-600 dark:text-yellow-400">Media</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Integrated Filters as Chips */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center space-x-6">
              <span className="text-sm font-medium text-muted-foreground">Filtros:</span>
              
              {/* Priority Filter Chips */}
              <div className="flex items-center space-x-2">
                <span className="text-xs text-muted-foreground">Prioridad:</span>
                <div className="flex flex-wrap gap-1">
                  {[
                    { value: 'all', label: 'Todas', color: 'secondary' },
                    { value: 'critical', label: 'Crítica', color: 'destructive' },
                    { value: 'high', label: 'Alta', color: 'default' },
                    { value: 'medium', label: 'Media', color: 'secondary' },
                  ].map(({ value, label, color }) => (
                    <Button
                      key={value}
                      variant={filterPriority === value ? color as any : 'outline'}
                      size="sm"
                      onClick={() => setFilterPriority(value)}
                      className="h-7 px-3 text-xs"
                    >
                      {label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Type Filter Chips */}
              <div className="flex items-center space-x-2">
                <span className="text-xs text-muted-foreground">Tipo:</span>
                <div className="flex flex-wrap gap-1">
                  {[
                    { value: 'all', label: 'Todos' },
                    { value: 'new_user', label: 'Usuarios' },
                    { value: 'user_banned', label: 'Baneados' },
                    { value: 'new_report', label: 'Reportes' },
                    { value: 'system_alert', label: 'Sistema' },
                  ].map(({ value, label }) => (
                    <Button
                      key={value}
                      variant={filterType === value ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setFilterType(value)}
                      className="h-7 px-3 text-xs"
                    >
                      {label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Unread Toggle */}
              <div className="flex items-center space-x-2">
                <Switch
                  id="unread-only"
                  checked={showUnreadOnly}
                  onCheckedChange={setShowUnreadOnly}
                  className="scale-90"
                />
                <Label htmlFor="unread-only" className="text-xs font-medium">Solo sin leer</Label>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-2">
              {stats.unread > 0 && (
                <Button
                  onClick={markAllAsRead}
                  size="sm"
                  variant="outline"
                >
                  <CheckCheck className="h-4 w-4 mr-2" />
                  Marcar todo como leído
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notifications List */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-2">
            <Bell className="h-5 w-5" />
            <span>Notificaciones ({filteredNotifications.length})</span>
          </CardTitle>
          <CardDescription>
            Lista de notificaciones automáticas del sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-12">
              <RefreshCw className="h-8 w-8 mx-auto mb-4 animate-spin" />
              <p className="text-muted-foreground">Cargando notificaciones...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="text-center py-12">
              <Bell className="h-8 w-8 mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground">No hay notificaciones que mostrar</p>
            </div>
          ) : (
            <ScrollArea className="h-[600px]">
              <div className="space-y-3">
                {filteredNotifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`flex items-start space-x-4 p-5 rounded-lg border transition-colors ${
                      !notification.is_read 
                        ? 'bg-primary/5 border-primary/20' 
                        : 'bg-muted/20 border-border'
                    }`}
                  >
                    <div className="flex-shrink-0 mt-1">
                      {getNotificationIcon(notification.notification_type)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h4 className={`text-sm font-medium ${
                              !notification.is_read ? 'text-foreground' : 'text-muted-foreground'
                            }`}>
                              {notification.title}
                            </h4>
                            <Badge 
                              variant={getPriorityColor(notification.priority)}
                              className="text-xs"
                            >
                              {getPriorityLabel(notification.priority)}
                            </Badge>
                          </div>
                          
                          <p className="text-sm text-muted-foreground mb-3">
                            {notification.message}
                          </p>
                          
                          <p className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(notification.created_at), {
                              addSuffix: true,
                              locale: es,
                            })}
                          </p>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          {!notification.is_read && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => markAsRead(notification.id)}
                              className="h-8 w-8 p-0"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          )}
                          
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>¿Eliminar notificación?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Esta acción no se puede deshacer. La notificación será eliminada permanentemente.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteNotification(notification.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Eliminar
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
};