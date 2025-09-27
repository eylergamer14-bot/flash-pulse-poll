// Advanced Cache Strategies for FlashPolls PWA

export enum CacheStrategy {
  NETWORK_FIRST = 'network-first',
  CACHE_FIRST = 'cache-first',
  STALE_WHILE_REVALIDATE = 'stale-while-revalidate',
  NETWORK_ONLY = 'network-only',
  CACHE_ONLY = 'cache-only'
}

export interface CacheConfig {
  cacheName: string;
  strategy: CacheStrategy;
  maxAge?: number; // in seconds
  maxEntries?: number;
  networkTimeout?: number; // in milliseconds
}

export const CACHE_CONFIGS: Record<string, CacheConfig> = {
  // Static assets (JS, CSS, images)
  STATIC: {
    cacheName: 'flashpolls-static-v1',
    strategy: CacheStrategy.CACHE_FIRST,
    maxAge: 7 * 24 * 60 * 60, // 7 days
    maxEntries: 100
  },

  // API responses for polls
  POLLS: {
    cacheName: 'flashpolls-polls-v1',
    strategy: CacheStrategy.STALE_WHILE_REVALIDATE,
    maxAge: 5 * 60, // 5 minutes
    maxEntries: 50,
    networkTimeout: 3000
  },

  // User data and profiles
  USER_DATA: {
    cacheName: 'flashpolls-users-v1',
    strategy: CacheStrategy.NETWORK_FIRST,
    maxAge: 10 * 60, // 10 minutes
    maxEntries: 20,
    networkTimeout: 5000
  },

  // Images and media
  IMAGES: {
    cacheName: 'flashpolls-images-v1',
    strategy: CacheStrategy.CACHE_FIRST,
    maxAge: 30 * 24 * 60 * 60, // 30 days
    maxEntries: 200
  },

  // Analytics and logs (cache briefly)
  ANALYTICS: {
    cacheName: 'flashpolls-analytics-v1',
    strategy: CacheStrategy.NETWORK_FIRST,
    maxAge: 60, // 1 minute
    maxEntries: 10
  }
};

export class CacheManager {
  static async cleanupExpiredEntries(): Promise<void> {
    for (const config of Object.values(CACHE_CONFIGS)) {
      await this.cleanupCache(config);
    }
  }

  private static async cleanupCache(config: CacheConfig): Promise<void> {
    if (!config.maxAge && !config.maxEntries) return;

    const cache = await caches.open(config.cacheName);
    const keys = await cache.keys();
    const now = Date.now();

    // Clean by age
    if (config.maxAge) {
      const maxAgeMs = config.maxAge * 1000;
      
      for (const request of keys) {
        const response = await cache.match(request);
        if (!response) continue;

        const cachedTime = response.headers.get('cached-time');
        if (cachedTime && (now - parseInt(cachedTime)) > maxAgeMs) {
          await cache.delete(request);
        }
      }
    }

    // Clean by count
    if (config.maxEntries) {
      const remainingKeys = await cache.keys();
      if (remainingKeys.length > config.maxEntries) {
        // Sort by date and remove oldest
        const keyDates = await Promise.all(
          remainingKeys.map(async (key) => {
            const response = await cache.match(key);
            const cachedTime = response?.headers.get('cached-time');
            return {
              key,
              time: cachedTime ? parseInt(cachedTime) : 0
            };
          })
        );

        keyDates.sort((a, b) => a.time - b.time);
        const toDelete = keyDates.slice(0, remainingKeys.length - config.maxEntries);
        
        for (const { key } of toDelete) {
          await cache.delete(key);
        }
      }
    }
  }

  static async getCacheInfo(): Promise<{
    totalSize: number;
    caches: Array<{ name: string; size: number; entries: number }>;
  }> {
    const cacheNames = await caches.keys();
    const cacheInfos = [];
    let totalSize = 0;

    for (const cacheName of cacheNames) {
      const cache = await caches.open(cacheName);
      const keys = await cache.keys();
      let cacheSize = 0;

      // Estimate size (not precise but good enough)
      for (const key of keys) {
        const response = await cache.match(key);
        if (response) {
          const blob = await response.blob();
          cacheSize += blob.size;
        }
      }

      cacheInfos.push({
        name: cacheName,
        size: cacheSize,
        entries: keys.length
      });
      
      totalSize += cacheSize;
    }

    return {
      totalSize,
      caches: cacheInfos
    };
  }

  static formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

// Utility functions for SW implementation
export const NetworkStrategies = {
  async networkFirst(request: Request, config: CacheConfig): Promise<Response> {
    const cache = await caches.open(config.cacheName);
    
    try {
      const networkResponse = await fetch(request);
      if (networkResponse.ok) {
        const responseToCache = networkResponse.clone();
        responseToCache.headers.set('cached-time', Date.now().toString());
        await cache.put(request, responseToCache);
      }
      return networkResponse;
    } catch (error) {
      const cachedResponse = await cache.match(request);
      if (cachedResponse) {
        return cachedResponse;
      }
      throw error;
    }
  },

  async cacheFirst(request: Request, config: CacheConfig): Promise<Response> {
    const cache = await caches.open(config.cacheName);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const responseToCache = networkResponse.clone();
      responseToCache.headers.set('cached-time', Date.now().toString());
      await cache.put(request, responseToCache);
    }
    
    return networkResponse;
  },

  async staleWhileRevalidate(request: Request, config: CacheConfig): Promise<Response> {
    const cache = await caches.open(config.cacheName);
    const cachedResponse = await cache.match(request);
    
    // Always try to update in background
    const networkResponsePromise = fetch(request).then(async (networkResponse) => {
      if (networkResponse.ok) {
        const responseToCache = networkResponse.clone();
        responseToCache.headers.set('cached-time', Date.now().toString());
        await cache.put(request, responseToCache);
      }
      return networkResponse;
    }).catch(() => null);
    
    // Return cached response immediately if available
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // If no cached response, wait for network
    const networkResponse = await networkResponsePromise;
    if (networkResponse) {
      return networkResponse;
    }
    
    throw new Error('No cached response and network failed');
  }
};