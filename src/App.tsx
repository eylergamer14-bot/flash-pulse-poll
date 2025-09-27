import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { AdminRoute } from "@/components/auth/AdminRoute";
import { AdminPanel } from "@/components/admin/AdminPanel";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import { Poll } from "./pages/Poll";
import UserProfile from "./pages/UserProfile";
import ProfileRedirect from "./components/profile/ProfileRedirect";
import Terminos from "./pages/legal/Terminos";
import Privacidad from "./pages/legal/Privacidad";
import Licencia from "./pages/legal/Licencia";
import Settings from "./pages/Settings";
import Subscription from "./pages/Subscription";
import SubscriptionSuccess from "./pages/SubscriptionSuccess";

const queryClient = new QueryClient();

const App = () => (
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
                  <AdminPanel />
                </AdminRoute>
              } 
            />
            <Route path="/poll/:pollId" element={<Poll />} />
            <Route path="/profile" element={<ProfileRedirect />} />
            <Route path="/profile/:username" element={<UserProfile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/subscription" element={<Subscription />} />
            <Route path="/subscription/success" element={<SubscriptionSuccess />} />
            
            {/* Legal Pages */}
            <Route path="/legal/terminos" element={<Terminos />} />
            <Route path="/legal/privacidad" element={<Privacidad />} />
            <Route path="/legal/licencia" element={<Licencia />} />
            
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
