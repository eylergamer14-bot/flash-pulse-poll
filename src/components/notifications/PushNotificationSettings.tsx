import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Bell, 
  BellOff, 
  Smartphone, 
  Shield, 
  Zap,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useIsMobile } from '@/hooks/use-mobile';

export const PushNotificationSettings: React.FC = () => {
  const {
    isSupported,
    isSubscribed,
    permission,
    loading,
    requestPermission,
    subscribe,
    unsubscribe,
    testNotification
  } = usePushNotifications();
  const isMobile = useIsMobile();

  const getPermissionStatus = () => {
    switch (permission) {
      case 'granted':
        return {
          icon: CheckCircle,
          color: 'text-green-500',
          badge: 'bg-green-500',
          text: 'Activadas',
          description: 'Las notificaciones están permitidas'
        };
      case 'denied':
        return {
          icon: XCircle,
          color: 'text-red-500',
          badge: 'bg-red-500',
          text: 'Bloqueadas',
          description: 'Las notificaciones están bloqueadas'
        };
      default:
        return {
          icon: AlertCircle,
          color: 'text-yellow-500',
          badge: 'bg-yellow-500',
          text: 'Pendiente',
          description: 'Permiso no solicitado'
        };
    }
  };

  const handleToggleNotifications = async () => {
    if (isSubscribed) {
      await unsubscribe();
    } else {
      if (permission !== 'granted') {
        const granted = await requestPermission();
        if (granted) {
          await subscribe();
        }
      } else {
        await subscribe();
      }
    }
  };

  if (!isSupported) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <BellOff className="w-5 h-5" />
            <span>Notificaciones Push</span>
          </CardTitle>
          <CardDescription>
            Las notificaciones push no están disponibles en este navegador
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-3 text-muted-foreground">
            <XCircle className="w-5 h-5 text-red-500" />
            <div>
              <p className="font-medium">No soportado</p>
              <p className="text-sm">
                Tu navegador no soporta notificaciones push
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const statusInfo = getPermissionStatus();
  const StatusIcon = statusInfo.icon;

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Bell className="w-5 h-5 md:w-6 md:h-6" />
          <span className="font-medium text-base md:text-lg">Notificaciones Push</span>
          <Badge className={`${statusInfo.badge} text-white text-sm px-3 py-1`}>
            {statusInfo.text}
          </Badge>
        </div>
      </div>

      {/* Status Section */}
      <div className="flex items-center justify-between p-4 rounded-lg bg-card/50">
        <div className="flex items-center space-x-4">
          <StatusIcon className={`w-6 h-6 ${statusInfo.color}`} />
          <div>
            <p className="font-medium text-base">Estado actual</p>
            <p className="text-sm text-muted-foreground mt-1">
              {statusInfo.description}
            </p>
          </div>
        </div>
        
        <Switch
          checked={isSubscribed}
          onCheckedChange={handleToggleNotifications}
          disabled={loading || permission === 'denied'}
          className="scale-110"
        />
      </div>

      <Separator />

      {/* Features Section */}
      <div className="space-y-5">
        <h4 className="font-medium text-base">Recibirás notificaciones para:</h4>
        
        <div className="grid gap-4">
          <div className="flex items-center space-x-4 p-3 rounded-lg bg-muted/20">
            <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 text-blue-500" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">Nuevos votos</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                Cuando alguien vote en tus encuestas
              </p>
            </div>
            {isSubscribed && <Switch defaultChecked />}
          </div>
          
          <div className="flex items-center space-x-4 p-3 rounded-lg bg-muted/20">
            <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 text-green-500" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">Comentarios</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                Nuevos comentarios en tus encuestas
              </p>
            </div>
            {isSubscribed && <Switch defaultChecked />}
          </div>
          
          <div className="flex items-center space-x-4 p-3 rounded-lg bg-muted/20">
            <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 text-red-500" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">Me gusta</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                Cuando alguien dé like a tus encuestas
              </p>
            </div>
            {isSubscribed && <Switch defaultChecked />}
          </div>

          <div className="flex items-center space-x-4 p-3 rounded-lg bg-muted/20">
            <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 text-purple-500" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">Encuestas globales</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                Nueva encuesta global del día
              </p>
            </div>
            {isSubscribed && <Switch defaultChecked />}
          </div>
        </div>

        {/* Granular Settings Hint */}
        {isSubscribed && (
          <div className="bg-muted/30 rounded-lg p-3 mt-4 border border-border/20">
            <p className="text-xs text-muted-foreground">
              💡 <strong>Tip:</strong> Personaliza qué notificaciones recibir con los toggles de arriba
            </p>
          </div>
        )}
      </div>

      <Separator />

      {/* Action Buttons */}
      <div className="flex flex-col space-y-4">
        {permission === 'denied' && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <Shield className="w-5 h-5 text-yellow-500 mt-1 shrink-0" />
              <div className="flex-1">
                <p className="font-medium text-sm">Notificaciones bloqueadas</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Para activar las notificaciones, ve a la configuración de tu navegador 
                  y permite las notificaciones para este sitio.
                </p>
              </div>
            </div>
          </div>
        )}
        
        {permission === 'default' && (
          <Button 
            onClick={requestPermission}
            disabled={loading}
            className="w-full text-base py-6"
          >
            <Smartphone className="w-5 h-5 mr-2" />
            {loading ? 'Solicitando...' : 'Activar notificaciones'}
          </Button>
        )}
        
        {permission === 'granted' && !isSubscribed && (
          <Button 
            onClick={subscribe}
            disabled={loading}
            className="w-full text-base py-6"
          >
            <Bell className="w-5 h-5 mr-2" />
            {loading ? 'Activando...' : 'Suscribirse a notificaciones'}
          </Button>
        )}
        
        {isSubscribed && (
          <div className={`flex ${isMobile ? 'flex-col' : 'flex-row'} gap-3`}>
            <Button 
              variant="outline"
              onClick={testNotification}
              className="flex-1 text-base py-6"
            >
              <Zap className="w-5 h-5 mr-2" />
              Probar
            </Button>
            
            <Button 
              variant="destructive"
              onClick={unsubscribe}
              disabled={loading}
              className="flex-1 text-base py-6"
            >
              <BellOff className="w-5 h-5 mr-2" />
              {loading ? 'Desactivando...' : 'Desactivar'}
            </Button>
          </div>
        )}
      </div>

      {/* Privacy Note */}
      <div className="bg-muted/30 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <Shield className="w-4 h-4 text-muted-foreground mt-1 shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-muted-foreground leading-relaxed">
              <strong>Privacidad:</strong> Solo recibirás notificaciones de tu propia actividad. 
              Puedes desactivar estas notificaciones en cualquier momento.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};