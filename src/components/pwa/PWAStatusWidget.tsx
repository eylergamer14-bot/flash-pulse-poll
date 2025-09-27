import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Smartphone, 
  Wifi, 
  WifiOff, 
  Download, 
  Trash2, 
  RefreshCw,
  Bell,
  BellOff
} from 'lucide-react';
import { usePWA } from '@/hooks/usePWA';
import { CacheManager } from '@/utils/cacheStrategies';

export function PWAStatusWidget() {
  const { 
    isOffline, 
    updateAvailable, 
    installing,
    handleUpdate, 
    requestNotificationPermission,
    getCacheInfo,
    clearCache 
  } = usePWA();
  
  const [cacheSize, setCacheSize] = useState(0);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if app is installed
    const checkInstalled = () => {
      const isStandaloneMode = window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone ||
        document.referrer.includes('android-app://');
      setIsInstalled(isStandaloneMode);
    };

    checkInstalled();
    
    // Get initial cache size
    updateCacheSize();
    
    // Check notification permission
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  const updateCacheSize = async () => {
    try {
      const size = await getCacheInfo();
      setCacheSize(size);
    } catch (error) {
      console.error('Failed to get cache size:', error);
    }
  };

  const handleClearCache = async () => {
    await clearCache();
    await updateCacheSize();
  };

  const handleNotificationToggle = async () => {
    if (notificationPermission === 'granted') {
      // Can't programmatically revoke, show instruction
      alert('Para desactivar notificaciones, ve a configuración del navegador');
    } else {
      const granted = await requestNotificationPermission();
      if (granted) {
        setNotificationPermission('granted');
      }
    }
  };

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Smartphone className="h-5 w-5" />
          Estado PWA
        </CardTitle>
        <CardDescription>
          Gestiona la configuración de la aplicación web progresiva
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Connection Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isOffline ? (
              <WifiOff className="h-4 w-4 text-warning" />
            ) : (
              <Wifi className="h-4 w-4 text-success" />
            )}
            <span className="text-sm">Conexión</span>
          </div>
          <Badge variant={isOffline ? "secondary" : "default"}>
            {isOffline ? 'Offline' : 'Online'}
          </Badge>
        </div>

        {/* Installation Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            <span className="text-sm">Instalación</span>
          </div>
          <Badge variant={isInstalled ? "default" : "secondary"}>
            {isInstalled ? 'Instalada' : 'No instalada'}
          </Badge>
        </div>

        {/* Notifications */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {notificationPermission === 'granted' ? (
              <Bell className="h-4 w-4 text-primary" />
            ) : (
              <BellOff className="h-4 w-4 text-muted-foreground" />
            )}
            <span className="text-sm">Notificaciones</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleNotificationToggle}
          >
            {notificationPermission === 'granted' ? 'Activadas' : 'Activar'}
          </Button>
        </div>

        {/* Cache Size */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 rounded bg-primary/20" />
            <span className="text-sm">Cache</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {CacheManager.formatBytes(cacheSize)}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearCache}
            >
              <Trash2 className="h-3 w-3 mr-1" />
              Limpiar
            </Button>
          </div>
        </div>

        {/* Update Available */}
        {updateAvailable && (
          <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-primary">
                  Actualización disponible
                </p>
                <p className="text-xs text-primary/80">
                  Nueva versión con mejoras y correcciones
                </p>
              </div>
              <Button
                size="sm"
                onClick={handleUpdate}
                disabled={installing}
                className="gradient-primary"
              >
                {installing ? (
                  <RefreshCw className="h-3 w-3 animate-spin mr-1" />
                ) : (
                  <Download className="h-3 w-3 mr-1" />
                )}
                {installing ? 'Actualizando...' : 'Actualizar'}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}