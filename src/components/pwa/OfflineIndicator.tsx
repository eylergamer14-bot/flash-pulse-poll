import { useState, useEffect } from 'react';
import { Wifi, WifiOff, CheckCircle, Clock } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showOfflineMessage, setShowOfflineMessage] = useState(false);
  const [showBackOnlineMessage, setShowBackOnlineMessage] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowOfflineMessage(false);
      setShowBackOnlineMessage(true);
      
      // Hide the "back online" message after 3 seconds
      setTimeout(() => {
        setShowBackOnlineMessage(false);
      }, 3000);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowOfflineMessage(true);
      setShowBackOnlineMessage(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Show offline message if starting offline
    if (!navigator.onLine) {
      setShowOfflineMessage(true);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Back online message
  if (showBackOnlineMessage) {
    return (
      <div className="fixed top-4 left-4 right-4 z-50 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-80">
        <Alert className="border-success bg-success/10 text-success-foreground animate-bounce-in">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription className="text-sm font-medium">
            ¡Conexión restaurada! Sincronizando datos...
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Offline message
  if (showOfflineMessage && !isOnline) {
    return (
      <div className="fixed top-4 left-4 right-4 z-50 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-80">
        <Alert className="border-warning bg-warning/10 text-warning-foreground animate-bounce-in">
          <WifiOff className="h-4 w-4" />
          <AlertDescription className="text-sm">
            <div className="font-medium">Sin conexión</div>
            <div className="text-xs mt-1 opacity-90">
              Puedes seguir navegando. Los votos se sincronizarán automáticamente.
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return null;
}

// Connection status hook for other components
export function useConnectionStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [connectionType, setConnectionType] = useState<string>('unknown');

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Get connection info if available
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      setConnectionType(connection.effectiveType || 'unknown');
      
      const handleConnectionChange = () => {
        setConnectionType(connection.effectiveType || 'unknown');
      };
      
      connection.addEventListener('change', handleConnectionChange);
      
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
        connection.removeEventListener('change', handleConnectionChange);
      };
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { 
    isOnline, 
    connectionType,
    isSlowConnection: connectionType === 'slow-2g' || connectionType === '2g'
  };
}