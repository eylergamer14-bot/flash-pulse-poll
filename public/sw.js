// Advanced Service Worker for FlashPolls PWA
const VERSION = '1.2.0';
const CACHE_PREFIX = 'flashpolls';

// Cache configurations
const CACHES = {
  STATIC: `${CACHE_PREFIX}-static-v${VERSION}`,
  RUNTIME: `${CACHE_PREFIX}-runtime-v${VERSION}`,
  POLLS: `${CACHE_PREFIX}-polls-v${VERSION}`,
  IMAGES: `${CACHE_PREFIX}-images-v${VERSION}`,
  OFFLINE: `${CACHE_PREFIX}-offline-v${VERSION}`
};

// Static resources to cache immediately
const STATIC_RESOURCES = [
  '/',
  '/manifest.json',
  '/logo.png',
  '/assets/hero-polls.jpg'
];

// API endpoints to cache
const API_CACHE_PATTERNS = [
  /\/rest\/v1\/polls/,
  /\/rest\/v1\/profiles/,
  /\/rest\/v1\/global_daily_questions/
];

// Offline fallbacks
const OFFLINE_FALLBACKS = {
  document: '/',
  image: '/logo.png'
};

// Install event - Cache static resources
self.addEventListener('install', (event) => {
  console.log('SW installing version:', VERSION);
  
  event.waitUntil(
    (async () => {
      try {
        // Cache static resources
        const staticCache = await caches.open(CACHES.STATIC);
        await staticCache.addAll(STATIC_RESOURCES);
        
        // Initialize offline database
        await initOfflineDB();
        
        console.log('SW installation complete');
      } catch (error) {
        console.error('SW installation failed:', error);
      }
    })()
  );
  
  // Take control immediately
  self.skipWaiting();
});

// Activate event - Clean old caches
self.addEventListener('activate', (event) => {
  console.log('SW activating version:', VERSION);
  
  event.waitUntil(
    (async () => {
      try {
        // Clean up old caches
        const cacheNames = await caches.keys();
        const validCaches = Object.values(CACHES);
        
        await Promise.all(
          cacheNames.map((cacheName) => {
            if (!validCaches.includes(cacheName) && cacheName.startsWith(CACHE_PREFIX)) {
              console.log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
        
        // Clean up expired entries
        await cleanupExpiredEntries();
        
        console.log('SW activation complete');
      } catch (error) {
        console.error('SW activation failed:', error);
      }
    })()
  );
  
  // Take control of all clients
  self.clients.claim();
});

// Push event - Handle incoming push notifications
self.addEventListener('push', (event) => {
  console.log('Push event received:', event);
  
  if (!event.data) {
    console.log('Push event but no data');
    return;
  }

  let data;
  try {
    data = event.data.json();
  } catch (e) {
    console.error('Error parsing push data:', e);
    data = {
      title: 'FlashPolls',
      body: event.data.text() || 'Nueva notificación',
      icon: '/logo.png',
      badge: '/logo.png'
    };
  }

  const options = {
    body: data.body || 'Nueva notificación',
    icon: data.icon || '/logo.png',
    badge: data.badge || '/logo.png',
    tag: data.tag || 'flashpolls-notification',
    data: data.data || {},
    requireInteraction: data.requireInteraction || false,
    actions: data.actions || [],
    silent: data.silent || false,
    vibrate: data.vibrate || [200, 100, 200],
    timestamp: Date.now(),
    renotify: true
  };

  // Add custom actions based on notification type
  if (data.type === 'poll_vote' || data.type === 'poll_like') {
    options.actions = [
      {
        action: 'view',
        title: 'Ver encuesta',
        icon: '/logo.png'
      },
      {
        action: 'dismiss',
        title: 'Descartar'
      }
    ];
  } else if (data.type === 'comment') {
    options.actions = [
      {
        action: 'reply',
        title: 'Responder',
        icon: '/logo.png'
      },
      {
        action: 'view',
        title: 'Ver'
      }
    ];
  }

  event.waitUntil(
    self.registration.showNotification(data.title || 'FlashPolls', options)
  );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event);
  
  event.notification.close();

  const action = event.action;
  const data = event.notification.data;

  let url = '/';
  
  // Determine URL based on notification data
  if (data.poll_id) {
    url = `/poll/${data.poll_id}`;
  } else if (data.url) {
    url = data.url;
  }

  // Handle different actions
  if (action === 'view' || !action) {
    // Open the app to the relevant page
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        // Check if app is already open
        for (const client of clientList) {
          if (client.url.includes(url) && 'focus' in client) {
            return client.focus();
          }
        }
        
        // Open new window
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      })
    );
  } else if (action === 'dismiss') {
    // Just close the notification (already done above)
    return;
  } else if (action === 'reply') {
    // Open to comment/reply interface
    event.waitUntil(
      clients.openWindow(`${url}#comment`)
    );
  }
});

// Background sync (for offline functionality)
self.addEventListener('sync', (event) => {
  console.log('Background sync:', event.tag);
  
  if (event.tag === 'background-vote') {
    event.waitUntil(syncVotes());
  }
});

// Enhanced offline vote syncing
async function syncVotes() {
  try {
    console.log('Syncing offline votes...');
    
    const db = await openOfflineDB();
    const transaction = db.transaction(['votes'], 'readwrite');
    const store = transaction.objectStore('votes');
    const votes = await getAllFromStore(store);
    
    if (votes.length === 0) {
      console.log('No offline votes to sync');
      return;
    }
    
    let syncedCount = 0;
    
    for (const vote of votes) {
      try {
        // Attempt to sync vote to server
        const response = await fetch('/api/votes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(vote.data)
        });
        
        if (response.ok) {
          await store.delete(vote.id);
          syncedCount++;
        }
      } catch (error) {
        console.error('Failed to sync vote:', vote.id, error);
      }
    }
    
    console.log(`Synced ${syncedCount} offline votes`);
    
    // Notify clients about sync completion
    const clients = await self.clients.matchAll();
    clients.forEach(client => {
      client.postMessage({
        type: 'VOTES_SYNCED',
        data: { count: syncedCount }
      });
    });
    
  } catch (error) {
    console.error('Error syncing votes:', error);
  }
}

// Initialize IndexedDB for offline storage
async function initOfflineDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('flashpolls-offline', 2);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      
      // Votes store
      if (!db.objectStoreNames.contains('votes')) {
        const votesStore = db.createObjectStore('votes', { 
          keyPath: 'id', 
          autoIncrement: true 
        });
        votesStore.createIndex('timestamp', 'timestamp', { unique: false });
        votesStore.createIndex('pollId', 'data.poll_id', { unique: false });
      }
      
      // Cache metadata store
      if (!db.objectStoreNames.contains('cache_metadata')) {
        const metaStore = db.createObjectStore('cache_metadata', { keyPath: 'key' });
      }
    };
  });
}

// Open IndexedDB connection
async function openOfflineDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('flashpolls-offline', 2);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

// Helper to get all records from a store
function getAllFromStore(store) {
  return new Promise((resolve, reject) => {
    const request = store.getAll();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

// Advanced fetch handler with smart caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Only handle GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Route to appropriate cache strategy
  if (isStaticResource(url)) {
    event.respondWith(handleStaticResource(request));
  } else if (isAPIRequest(url)) {
    event.respondWith(handleAPIRequest(request));
  } else if (isImageRequest(url)) {
    event.respondWith(handleImageRequest(request));
  } else if (isDocumentRequest(request)) {
    event.respondWith(handleDocumentRequest(request));
  }
});

// Static resources: Cache First strategy
async function handleStaticResource(request) {
  const cache = await caches.open(CACHES.STATIC);
  const cached = await cache.match(request);
  
  if (cached) {
    return cached;
  }
  
  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    console.error('Static resource fetch failed:', error);
    throw error;
  }
}

// API requests: Stale While Revalidate
async function handleAPIRequest(request) {
  const cache = await caches.open(CACHES.RUNTIME);
  const cached = await cache.match(request);
  
  // Return cached response and update in background
  const networkResponsePromise = fetch(request).then(async (response) => {
    if (response.ok) {
      const responseClone = response.clone();
      responseClone.headers.set('cached-time', Date.now().toString());
      cache.put(request, responseClone);
    }
    return response;
  }).catch(() => null);
  
  if (cached) {
    // Return cached immediately, update in background
    networkResponsePromise;
    return cached;
  }
  
  // No cache, wait for network
  try {
    return await networkResponsePromise || cached;
  } catch (error) {
    if (cached) return cached;
    throw error;
  }
}

// Images: Cache First with long expiry
async function handleImageRequest(request) {
  const cache = await caches.open(CACHES.IMAGES);
  const cached = await cache.match(request);
  
  if (cached) {
    return cached;
  }
  
  try {
    const response = await fetch(request);
    if (response.ok) {
      const responseClone = response.clone();
      responseClone.headers.set('cached-time', Date.now().toString());
      cache.put(request, responseClone);
    }
    return response;
  } catch (error) {
    return await caches.match(OFFLINE_FALLBACKS.image) || Response.error();
  }
}

// Documents: Network First with offline fallback
async function handleDocumentRequest(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHES.RUNTIME);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cache = await caches.open(CACHES.STATIC);
    const cached = await cache.match(request);
    return cached || await cache.match(OFFLINE_FALLBACKS.document);
  }
}

// Helper functions
function isStaticResource(url) {
  return url.pathname.includes('/assets/') || 
         url.pathname.endsWith('.js') ||
         url.pathname.endsWith('.css') ||
         url.pathname.includes('/manifest.json');
}

function isAPIRequest(url) {
  return url.hostname.includes('supabase.co') &&
         API_CACHE_PATTERNS.some(pattern => pattern.test(url.pathname));
}

function isImageRequest(url) {
  return /\.(png|jpg|jpeg|gif|webp|svg|ico)$/i.test(url.pathname);
}

function isDocumentRequest(request) {
  return request.destination === 'document';
}

// Cache cleanup utility
async function cleanupExpiredEntries() {
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  const now = Date.now();
  
  for (const cacheName of Object.values(CACHES)) {
    try {
      const cache = await caches.open(cacheName);
      const keys = await cache.keys();
      
      for (const request of keys) {
        const response = await cache.match(request);
        const cachedTime = response?.headers.get('cached-time');
        
        if (cachedTime && (now - parseInt(cachedTime)) > maxAge) {
          await cache.delete(request);
        }
      }
    } catch (error) {
      console.error('Cache cleanup failed for', cacheName, error);
    }
  }
}

// Handle message events from the main thread
self.addEventListener('message', (event) => {
  console.log('SW received message:', event.data);
  
  if (event.data && event.data.type === 'skip-waiting') {
    self.skipWaiting();
  }
});