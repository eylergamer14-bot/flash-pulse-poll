import React, { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { AdminRoute } from "@/components/auth/AdminRoute";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import { Poll } from "./pages/Poll";
import UserProfile from "./pages/UserProfile";
import ProfileRedirect from "./components/profile/ProfileRedirect";
import SubscriptionSuccess from "./pages/SubscriptionSuccess";
import { AdminDashboardSkeleton, LoadingSkeleton } from "@/components/ui/skeletons";

// PWA Components
import { PWAInstallPrompt } from "@/components/pwa/PWAInstallPrompt";
import { OfflineIndicator } from "@/components/pwa/OfflineIndicator";

// Lazy load heavy components
const AdminPanel = lazy(() => import("@/components/admin/AdminPanel").then(module => ({ default: module.AdminPanel })));
const Settings = lazy(() => import("./pages/Settings"));
const Subscription = lazy(() => import("./pages/Subscription"));
const Terminos = lazy(() => import("./pages/legal/Terminos"));
const Privacidad = lazy(() => import("./pages/legal/Privacidad"));
const Licencia = lazy(() => import("./pages/legal/Licencia"));

const App = () => {
  // Create QueryClient inside component to ensure React is available
  const queryClient = React.useMemo(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5, // 5 minutes
        retry: 1,
      },
    },
  }), []);

  return (
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route 
                  path="/admin" 
                  element={
                    <AdminRoute>
                      <Suspense fallback={<AdminDashboardSkeleton />}>
                        <AdminPanel />
                      </Suspense>
                    </AdminRoute>
                  } 
                />
                <Route path="/poll/:pollId" element={<Poll />} />
                <Route path="/profile" element={<ProfileRedirect />} />
                <Route path="/profile/:username" element={<UserProfile />} />
                <Route 
                  path="/settings" 
                  element={
                    <Suspense fallback={<LoadingSkeleton type="form" itemCount={6} />}>
                      <Settings />
                    </Suspense>
                  } 
                />
                <Route 
                  path="/subscription" 
                  element={
                    <Suspense fallback={<LoadingSkeleton type="card" itemCount={3} />}>
                      <Subscription />
                    </Suspense>
                  } 
                />
                <Route path="/subscription/success" element={<SubscriptionSuccess />} />
                
                {/* Legal Pages */}
                <Route 
                  path="/legal/terminos" 
                  element={
                    <Suspense fallback={<LoadingSkeleton type="form" itemCount={4} />}>
                      <Terminos />
                    </Suspense>
                  } 
                />
                <Route 
                  path="/legal/privacidad" 
                  element={
                    <Suspense fallback={<LoadingSkeleton type="form" itemCount={4} />}>
                      <Privacidad />
                    </Suspense>
                  } 
                />
                <Route 
                  path="/legal/licencia" 
                  element={
                    <Suspense fallback={<LoadingSkeleton type="form" itemCount={4} />}>
                      <Licencia />
                    </Suspense>
                  } 
                />
                
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
              
              {/* PWA Components */}
              <PWAInstallPrompt />
              <OfflineIndicator />
            </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </React.StrictMode>
  );
};

export default App;