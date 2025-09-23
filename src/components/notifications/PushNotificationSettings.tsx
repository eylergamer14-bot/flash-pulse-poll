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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Bell className="w-5 h-5" />
          <span>Notificaciones Push</span>
          <Badge className={`${statusInfo.badge} text-white`}>
            {statusInfo.text}
          </Badge>
        </CardTitle>
        <CardDescription>
          Recibe notificaciones sobre tus encuestas en tiempo real
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Status Section */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <StatusIcon className={`w-5 h-5 ${statusInfo.color}`} />
            <div>
              <p className="font-medium">Estado actual</p>
              <p className="text-sm text-muted-foreground">
                {statusInfo.description}
              </p>
            </div>
          </div>
          
          <Switch
            checked={isSubscribed}
            onCheckedChange={handleToggleNotifications}
            disabled={loading || permission === 'denied'}
          />
        </div>

        <Separator />

        {/* Features Section */}
        <div className="space-y-4">
          <h4 className="font-medium">Recibirás notificaciones para:</h4>
          
          <div className="grid gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                <Zap className="w-4 h-4 text-blue-500" />
              </div>
              <div>
                <p className="font-medium text-sm">Nuevos votos</p>
                <p className="text-xs text-muted-foreground">
                  Cuando alguien vote en tus encuestas
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                <Bell className="w-4 h-4 text-green-500" />
              </div>
              <div>
                <p className="font-medium text-sm">Comentarios</p>
                <p className="text-xs text-muted-foreground">
                  Nuevos comentarios en tus encuestas
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center">
                <Bell className="w-4 h-4 text-red-500" />
              </div>
              <div>
                <p className="font-medium text-sm">Me gusta</p>
                <p className="text-xs text-muted-foreground">
                  Cuando alguien dé like a tus encuestas
                </p>
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Action Buttons */}
        <div className="flex flex-col space-y-3">
          {permission === 'denied' && (
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <Shield className="w-5 h-5 text-yellow-500 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium text-sm">Notificaciones bloqueadas</p>
                  <p className="text-xs text-muted-foreground mt-1">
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
              className="w-full"
            >
              <Smartphone className="w-4 h-4 mr-2" />
              {loading ? 'Solicitando...' : 'Activar notificaciones'}
            </Button>
          )}
          
          {permission === 'granted' && !isSubscribed && (
            <Button 
              onClick={subscribe}
              disabled={loading}
              className="w-full"
            >
              <Bell className="w-4 h-4 mr-2" />
              {loading ? 'Activando...' : 'Suscribirse a notificaciones'}
            </Button>
          )}
          
          {isSubscribed && (
            <div className="flex space-x-2">
              <Button 
                variant="outline"
                onClick={testNotification}
                className="flex-1"
              >
                <Zap className="w-4 h-4 mr-2" />
                Probar
              </Button>
              
              <Button 
                variant="destructive"
                onClick={unsubscribe}
                disabled={loading}
                className="flex-1"
              >
                <BellOff className="w-4 h-4 mr-2" />
                {loading ? 'Desactivando...' : 'Desactivar'}
              </Button>
            </div>
          )}
        </div>

        {/* Privacy Note */}
        <div className="bg-muted/30 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <Shield className="w-4 h-4 text-muted-foreground mt-0.5" />
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">
                <strong>Privacidad:</strong> Solo recibirás notificaciones de tu propia actividad. 
                Puedes desactivar estas notificaciones en cualquier momento.
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};