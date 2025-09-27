import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';
import { User, Settings, Shield, LogOut, Trash2, Bell, Crown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { SubscriptionStatus } from '@/components/subscription/SubscriptionStatus';
import { useProVerification } from '@/hooks/useProVerification';

interface ProfileMenuProps {
  onTabChange: (tab: string) => void;
  onAuthClick: () => void;
  children: React.ReactNode;
}

export function ProfileMenu({ onTabChange, onAuthClick, children }: ProfileMenuProps) {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { isProVerified, verificationText, verificationBadgeVariant } = useProVerification();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      await signOut();
      toast.success('Sesión cerrada');
    } catch (error) {
      toast.error('Error al cerrar sesión');
    }
  };

  const requestAccountDeletion = async () => {
    if (!user) return;
    
    try {
      // This would typically send a request to support or mark account for deletion
      toast.success('Solicitud de eliminación enviada. Recibirás un email de confirmación.');
    } catch (error) {
      toast.error('Error al solicitar eliminación de cuenta');
    }
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        {children}
      </SheetTrigger>
      <SheetContent side="bottom" className="h-[85vh] rounded-t-xl">
        <SheetHeader className="pb-4">
          <SheetTitle className="text-left">
            {user ? 'Mi Perfil' : 'Iniciar Sesión'}
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-4">
          {user ? (
            <>
              {/* User Info */}
              <div className="flex items-center space-x-3 p-4 bg-accent/50 rounded-lg">
                <Avatar>
                  <AvatarImage src={profile?.avatar_url} />
                  <AvatarFallback>
                    {profile?.display_name?.charAt(0) || profile?.username?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">
                    {profile?.display_name || profile?.username || 'Usuario'}
                  </h3>
                  <p className="text-sm text-muted-foreground truncate">
                    {user.email}
                  </p>
                  {profile?.is_verified && verificationText && (
                    <div className="flex items-center gap-1">
                      {isProVerified ? (
                        <Crown className="w-3 h-3 text-primary" />
                      ) : (
                        <span className="text-primary">✓</span>
                      )}
                      <span className="text-xs text-primary">{verificationText}</span>
                    </div>
                  )}
                </div>
                <SubscriptionStatus compact />
              </div>

              <Separator />

              {/* Subscription Status Card */}
              <div className="p-4 bg-gradient-to-r from-primary/10 to-accent/10 rounded-lg">
                <SubscriptionStatus />
              </div>

              <Separator />

              {/* Menu Options */}
              <div className="space-y-2">
                <Button
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={() => {
                    if (profile?.username) {
                      navigate(`/profile/${profile.username}`);
                    }
                  }}
                >
                  <User className="w-4 h-4 mr-2" />
                  Ver Perfil
                </Button>

                <Button
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={() => navigate('/settings')}
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Configuración
                </Button>

                {/* Admin Option - Only for admins */}
                {(profile?.is_admin || isAdmin) && (
                  <Button
                    variant="ghost"
                    className="w-full justify-start"
                    onClick={() => onTabChange('admin')}
                  >
                    <Shield className="w-4 h-4 mr-2" />
                    Panel Admin
                  </Button>
                )}

                <Separator />

                <Button
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={handleSignOut}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Cerrar Sesión
                </Button>

              </div>
            </>
          ) : (
            <div className="space-y-4">
              <p className="text-muted-foreground">
                Inicia sesión para acceder a todas las funciones de FlashPolls
              </p>
              <Button
                onClick={onAuthClick}
                className="w-full"
              >
                Iniciar Sesión
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}