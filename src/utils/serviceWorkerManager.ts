// Service Worker Management Utilities

export class ServiceWorkerManager {
  private static instance: ServiceWorkerManager;
  private registration: ServiceWorkerRegistration | null = null;
  private updateAvailable = false;

  static getInstance(): ServiceWorkerManager {
    if (!ServiceWorkerManager.instance) {
      ServiceWorkerManager.instance = new ServiceWorkerManager();
    }
    return ServiceWorkerManager.instance;
  }

  async register(): Promise<ServiceWorkerRegistration | null> {
    if (!('serviceWorker' in navigator)) {
      console.log('Service Worker not supported');
      return null;
    }

    try {
      this.registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });

      console.log('SW registered:', this.registration);

      // Listen for updates
      this.registration.addEventListener('updatefound', () => {
        const newWorker = this.registration!.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              this.updateAvailable = true;
              this.notifyUpdateAvailable();
            }
          });
        }
      });

      // Listen for messages from SW
      navigator.serviceWorker.addEventListener('message', this.handleMessage);

      return this.registration;
    } catch (error) {
      console.error('SW registration failed:', error);
      return null;
    }
  }

  private handleMessage = (event: MessageEvent) => {
    const { type, data } = event.data;

    switch (type) {
      case 'CACHE_UPDATED':
        console.log('Cache updated:', data);
        this.notifyDataUpdate();
        break;
      case 'OFFLINE_VOTE_QUEUED':
        console.log('Vote queued for sync:', data);
        this.showOfflineMessage();
        break;
      case 'VOTES_SYNCED':
        console.log('Offline votes synced:', data);
        this.showSyncComplete();
        break;
      default:
        console.log('Unknown SW message:', event.data);
    }
  };

  async updateServiceWorker(): Promise<void> {
    if (!this.registration) return;

    const waiting = this.registration.waiting;
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
      window.location.reload();
    }
  }

  // Cache Management
  async clearCache(): Promise<void> {
    if (!this.registration) return;

    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames.map(cacheName => caches.delete(cacheName))
    );

    console.log('All caches cleared');
  }

  async getCacheSize(): Promise<number> {
    if (!('storage' in navigator) || !('estimate' in navigator.storage)) {
      return 0;
    }

    const estimate = await navigator.storage.estimate();
    return estimate.usage || 0;
  }

  // Offline Queue Management
  async getOfflineVotes(): Promise<any[]> {
    const db = await this.openOfflineDB();
    const transaction = db.transaction(['votes'], 'readonly');
    const store = transaction.objectStore('votes');
    
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async clearOfflineVotes(): Promise<void> {
    const db = await this.openOfflineDB();
    const transaction = db.transaction(['votes'], 'readwrite');
    const store = transaction.objectStore('votes');
    await store.clear();
  }

  private async openOfflineDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('flashpolls-offline', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('votes')) {
          const store = db.createObjectStore('votes', { keyPath: 'id', autoIncrement: true });
          store.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  // Notification helpers
  private notifyUpdateAvailable(): void {
    // You can integrate with your toast system here
    const event = new CustomEvent('sw-update-available');
    window.dispatchEvent(event);
  }

  private notifyDataUpdate(): void {
    const event = new CustomEvent('sw-data-updated');
    window.dispatchEvent(event);
  }

  private showOfflineMessage(): void {
    const event = new CustomEvent('sw-offline-vote');
    window.dispatchEvent(event);
  }

  private showSyncComplete(): void {
    const event = new CustomEvent('sw-sync-complete');
    window.dispatchEvent(event);
  }

  // Push Notifications
  async requestNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      return 'denied';
    }

    if (Notification.permission === 'default') {
      return await Notification.requestPermission();
    }

    return Notification.permission;
  }

  async subscribeToPush(): Promise<PushSubscription | null> {
    if (!this.registration) return null;

    try {
      const subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(
          // You'll need to add your VAPID public key here
          'your-vapid-public-key'
        )
      });

      console.log('Push subscription created:', subscription);
      return subscription;
    } catch (error) {
      console.error('Push subscription failed:', error);
      return null;
    }
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
}