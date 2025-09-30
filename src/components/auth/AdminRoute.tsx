import { ReactNode, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { AlertCircle, Shield, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AdminRouteProps {
  children: ReactNode;
}

export const AdminRoute = ({ children }: AdminRouteProps) => {
  const { user, isAdmin, loading, checkAdminStatus } = useAuth();
  const navigate = useNavigate();
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    // Re-verify admin status when accessing admin route
    if (user && !loading) {
      setVerifying(true);
      checkAdminStatus().finally(() => setVerifying(false));
    }
  }, [user, loading, checkAdminStatus]);

  // Show loading while checking auth or admin status
  if (loading || verifying) {
    return (
      <div className="flex items-center justify-center min-h-[100dvh]">
        <Card className="p-8 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Verificando permisos...</p>
        </Card>
      </div>
    );
  }

  // User not authenticated
  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[100dvh] p-4">
        <Card className="p-6 md:p-8 text-center max-w-md w-full">
          <AlertCircle className="w-10 h-10 md:w-12 md:h-12 text-destructive mx-auto mb-4" />
          <h2 className="text-lg md:text-xl font-semibold mb-2">Acceso Restringido</h2>
          <p className="text-sm md:text-base text-muted-foreground mb-4">
            Necesitas iniciar sesión para acceder al panel de administración
          </p>
          <Button onClick={() => navigate('/')} className="w-full">
            Ir al Inicio
          </Button>
        </Card>
      </div>
    );
  }

  // User authenticated but not admin
  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[100dvh] p-4">
        <Card className="p-6 md:p-8 text-center max-w-md w-full">
          <Shield className="w-10 h-10 md:w-12 md:h-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-lg md:text-xl font-semibold mb-2">Acceso Denegado</h2>
          <p className="text-sm md:text-base text-muted-foreground mb-4">
            No tienes permisos de administrador para acceder a esta sección
          </p>
          <Button onClick={() => navigate('/')} className="w-full">
            Volver al Inicio
          </Button>
        </Card>
      </div>
    );
  }

  // User is admin, render the protected content
  return <>{children}</>;
};