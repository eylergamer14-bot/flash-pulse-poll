// Service Worker for Push Notifications
// Supports both Web (PWA) and Capacitor (Native)
const CACHE_NAME = 'flashpolls-v2';
const RUNTIME_CACHE = 'flashpolls-runtime-v2';

// Detect if running in Capacitor
const isCapacitor = () => {
  return self.location.protocol === 'capacitor:' || 
         self.location.protocol === 'ionic:' ||
         self.clients && self.clients.matchAll && 
         self.location.href.includes('capacitor://');
};

const STATIC_CACHE = [
  '/',
  '/manifest.json',
  '/logo.png'
];

// Install event
self.addEventListener('install', (event) => {
  console.log('Service Worker installing');
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_CACHE)),
      caches.open(RUNTIME_CACHE)
    ])
  );
  self.skipWaiting();
});

// Activate event
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== RUNTIME_CACHE) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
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

// Sync votes when back online
async function syncVotes() {
  try {
    // Implementation for syncing offline votes
    console.log('Syncing offline votes...');
  } catch (error) {
    console.error('Error syncing votes:', error);
  }
}

// Handle fetch events (intelligent caching strategy)
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Skip fetch handling in Capacitor (native handles it)
  if (isCapacitor()) {
    return;
  }
  
  // Only cache GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip caching for Supabase API calls
  if (url.href.includes('supabase.co')) {
    return;
  }

  // Skip capacitor:// and ionic:// protocols
  if (url.protocol === 'capacitor:' || url.protocol === 'ionic:') {
    return;
  }

  // Network-first for API, cache-first for static assets
  if (url.pathname.startsWith('/api/') || url.pathname.includes('rpc')) {
    event.respondWith(networkFirstStrategy(request));
  } else {
    event.respondWith(cacheFirstStrategy(request));
  }
});

// Network-first strategy with 3s timeout
async function networkFirstStrategy(request) {
  try {
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Network timeout')), 3000)
    );
    
    const response = await Promise.race([fetch(request), timeoutPromise]);
    
    // Cache successful responses
    if (response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      cache.put(request, response.clone());
    }
    
    return response;
  } catch (error) {
    // Fallback to cache
    const cachedResponse = await caches.match(request);
    return cachedResponse || new Response('Offline', { status: 503 });
  }
}

// Cache-first with background refresh
async function cacheFirstStrategy(request) {
  const cachedResponse = await caches.match(request);
  
  if (cachedResponse) {
    // Refresh cache in background
    fetch(request).then(response => {
      if (response.ok) {
        caches.open(CACHE_NAME).then(cache => cache.put(request, response));
      }
    }).catch(() => {});
    
    return cachedResponse;
  }
  
  // No cache - fetch from network
  try {
    const response = await fetch(request);
    
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    
    return response;
  } catch (error) {
    // Fallback for offline documents
    if (request.destination === 'document') {
      return caches.match('/');
    }
    throw error;
  }
}

// Handle message events from the main thread
self.addEventListener('message', (event) => {
  console.log('SW received message:', event.data);
  
  if (event.data && event.data.type === 'skip-waiting') {
    self.skipWaiting();
  }
});