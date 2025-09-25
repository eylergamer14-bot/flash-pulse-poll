import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Register service worker for push notifications
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { 
      scope: '/',
      type: 'classic'
    })
      .then((registration) => {
        console.log('SW registered successfully: ', registration);
        // Update service worker if available
        if (registration.waiting) {
          registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      })
      .catch((registrationError) => {
        console.warn('SW registration failed: ', registrationError);
        // Fallback - app still works without SW
      });
  });
} else {
  console.log('Service Worker not supported');
}

createRoot(document.getElementById("root")!).render(<App />);
