import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { ServiceWorkerManager } from "@/utils/serviceWorkerManager";

// Initialize PWA features
async function initializePWA() {
  if ('serviceWorker' in navigator) {
    try {
      const swManager = ServiceWorkerManager.getInstance();
      await swManager.register();
      console.log('PWA initialized successfully');
    } catch (error) {
      console.error('PWA initialization failed:', error);
    }
  }
}

// Initialize app
initializePWA();

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
