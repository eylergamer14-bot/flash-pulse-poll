import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  Bell,
  User,
  Shield,
  AlertTriangle,
  AlertCircle,
  ShieldAlert,
  Clock,
  Calendar,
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

  // Handlers for clickable cards
  const handleCardClick = (filterType: string, filterValue?: string) => {
    switch (filterType) {
      case 'priority':
        setFilterPriority(filterValue || 'all');
        setFilterType('all');
        setShowUnreadOnly(false);
        break;
      case 'unread':
        setShowUnreadOnly(true);
        setFilterPriority('all');
        setFilterType('all');
        break;
      case 'total':
        setFilterPriority('all');
        setFilterType('all');
        setShowUnreadOnly(false);
        break;
      case 'today':
        // For now, just reset filters - could implement date filtering later
        setFilterPriority('all');
        setFilterType('all');
        setShowUnreadOnly(false);
        break;
      case 'week':
        // For now, just reset filters - could implement date filtering later
        setFilterPriority('all');
        setFilterType('all');
        setShowUnreadOnly(false);
        break;
    }
  };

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

      {/* Statistics Dashboard - Improved Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Main Metrics */}
        <div className="space-y-6">
          {/* Total and Unread - Main metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card 
              className="cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02]"
              onClick={() => handleCardClick('total')}
            >
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="p-3 bg-primary/10 rounded-full flex-shrink-0">
                    <Bell className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-3xl font-bold text-foreground mb-1">{stats.total}</p>
                    <p className="text-sm text-muted-foreground font-medium leading-tight">Total de notificaciones</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card 
              className={`cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02] border-primary/20 bg-primary/5 ${showUnreadOnly ? 'ring-2 ring-primary/50' : ''}`}
              onClick={() => handleCardClick('unread')}
            >
              <CardContent className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="p-3 bg-primary/20 rounded-full flex-shrink-0">
                    <EyeOff className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-3xl font-bold text-primary mb-1">{stats.unread}</p>
                    <p className="text-sm text-muted-foreground font-medium leading-tight">Sin leer - requieren revisión</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Time-based metrics */}
          <div>
            <h3 className="text-lg font-semibold mb-4 text-muted-foreground">Por tiempo</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card 
                className="cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02]"
                onClick={() => handleCardClick('today')}
              >
                <CardContent className="p-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-full flex-shrink-0">
                      <Clock className="h-6 w-6 text-blue-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-3xl font-bold text-blue-500 mb-1">{stats.today}</p>
                      <p className="text-sm text-muted-foreground font-medium leading-tight">Hoy - últimas 24 horas</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card 
                className="cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02]"
                onClick={() => handleCardClick('week')}
              >
                <CardContent className="p-6">
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-full flex-shrink-0">
                      <Calendar className="h-6 w-6 text-green-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-3xl font-bold text-green-500 mb-1">{stats.this_week}</p>
                      <p className="text-sm text-muted-foreground font-medium leading-tight">Esta semana - últimos 7 días</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Right Column - Priority Hierarchy */}
        <div className="space-y-6">
          <h3 className="text-lg font-semibold mb-4 text-muted-foreground">Por prioridad</h3>
          
          {/* Critical - Largest, most prominent */}
          <Card 
            className={`cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02] border-destructive/30 bg-destructive/5 ${filterPriority === 'critical' ? 'ring-2 ring-destructive/50' : ''}`}
            onClick={() => handleCardClick('priority', 'critical')}
          >
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-destructive/20 rounded-full flex-shrink-0">
                  <ShieldAlert className="h-7 w-7 text-destructive" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-4xl font-bold text-destructive mb-1">{stats.critical}</p>
                  <p className="text-base font-semibold text-destructive/90 mb-1">Críticas</p>
                  <p className="text-xs text-muted-foreground leading-tight">Requieren atención inmediata</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* High and Medium - Side by side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card 
              className={`cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02] border-orange-200 dark:border-orange-900/50 bg-orange-50 dark:bg-orange-900/10 ${filterPriority === 'high' ? 'ring-2 ring-orange-500/50' : ''}`}
              onClick={() => handleCardClick('priority', 'high')}
            >
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-full flex-shrink-0">
                    <AlertTriangle className="h-6 w-6 text-orange-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-3xl font-bold text-orange-500 mb-1">{stats.high}</p>
                    <p className="text-sm font-semibold text-orange-600 dark:text-orange-400 mb-1">Alta</p>
                    <p className="text-xs text-muted-foreground leading-tight">Atención pronta</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card 
              className={`cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02] border-yellow-200 dark:border-yellow-900/50 bg-yellow-50 dark:bg-yellow-900/10 ${filterPriority === 'medium' ? 'ring-2 ring-yellow-500/50' : ''}`}
              onClick={() => handleCardClick('priority', 'medium')}
            >
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex-shrink-0">
                    <AlertCircle className="h-6 w-6 text-yellow-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-3xl font-bold text-yellow-500 mb-1">{stats.medium}</p>
                    <p className="text-sm font-semibold text-yellow-600 dark:text-yellow-400 mb-1">Media</p>
                    <p className="text-xs text-muted-foreground leading-tight">Revisión rutinaria</p>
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