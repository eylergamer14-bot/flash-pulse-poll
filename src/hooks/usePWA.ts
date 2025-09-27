import { useState, useEffect } from 'react';
import { ServiceWorkerManager } from '@/utils/serviceWorkerManager';
import { toast } from 'sonner';

export function usePWA() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [swManager] = useState(() => ServiceWorkerManager.getInstance());

  useEffect(() => {
    // Initialize service worker
    swManager.register();

    // Listen for online/offline events
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Listen for SW update events
    const handleUpdateAvailable = () => {
      setUpdateAvailable(true);
      toast.info('Nueva versión disponible', {
        description: 'Toca para actualizar la aplicación',
        action: {
          label: 'Actualizar',
          onClick: handleUpdate
        },
        duration: 10000
      });
    };

    const handleOfflineVote = () => {
      toast.info('Voto guardado offline', {
        description: 'Se sincronizará automáticamente cuando vuelva la conexión'
      });
    };

    const handleSyncComplete = (event: any) => {
      const { count } = event.detail || {};
      if (count > 0) {
        toast.success(`${count} votos sincronizados`, {
          description: 'Todos los datos están actualizados'
        });
      }
    };

    window.addEventListener('sw-update-available', handleUpdateAvailable);
    window.addEventListener('sw-offline-vote', handleOfflineVote);
    window.addEventListener('sw-sync-complete', handleSyncComplete);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('sw-update-available', handleUpdateAvailable);
      window.removeEventListener('sw-offline-vote', handleOfflineVote);
      window.removeEventListener('sw-sync-complete', handleSyncComplete);
    };
  }, [swManager]);

  const handleUpdate = async () => {
    try {
      setInstalling(true);
      await swManager.updateServiceWorker();
    } catch (error) {
      console.error('Update failed:', error);
      toast.error('Error al actualizar', {
        description: 'Inténtalo de nuevo más tarde'
      });
    } finally {
      setInstalling(false);
    }
  };

  const requestNotificationPermission = async () => {
    try {
      const permission = await swManager.requestNotificationPermission();
      
      if (permission === 'granted') {
        toast.success('Notificaciones activadas', {
          description: 'Recibirás notificaciones sobre nuevas encuestas y respuestas'
        });
        return true;
      } else if (permission === 'denied') {
        toast.error('Notificaciones bloqueadas', {
          description: 'Puedes activarlas en configuración del navegador'
        });
      }
      
      return false;
    } catch (error) {
      console.error('Notification permission error:', error);
      return false;
    }
  };

  const getCacheInfo = async () => {
    try {
      return await swManager.getCacheSize();
    } catch (error) {
      console.error('Cache info error:', error);
      return 0;
    }
  };

  const clearCache = async () => {
    try {
      await swManager.clearCache();
      toast.success('Cache limpiado', {
        description: 'El almacenamiento local ha sido liberado'
      });
    } catch (error) {
      console.error('Clear cache error:', error);
      toast.error('Error al limpiar cache');
    }
  };

  return {
    isOffline,
    updateAvailable,
    installing,
    handleUpdate,
    requestNotificationPermission,
    getCacheInfo,
    clearCache
  };
}