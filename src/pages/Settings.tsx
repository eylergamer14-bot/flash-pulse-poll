import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTheme } from 'next-themes';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Download, Trash2, Bell, Shield, User, Eye, Monitor, Sun, Moon, Palette } from 'lucide-react';
import { PushNotificationSettings } from '@/components/notifications/PushNotificationSettings';
import { exportUserData, requestAccountDeletion, getUserConsents, updateConsents } from '@/utils/legalHelpers';
import { toast } from 'sonner';
import { useIsMobile } from '@/hooks/use-mobile';

export default function Settings() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { theme, setTheme } = useTheme();
  const [privacySettings, setPrivacySettings] = useState({
    marketingOptIn: false,
    notificationsOptIn: true,
    profileVisible: true,
    statsVisible: true,
  });
  const [isLoadingConsents, setIsLoadingConsents] = useState(true);

  const handleExportData = async (format: 'json' | 'csv') => {
    try {
      await exportUserData(format);
      toast.success(`Datos exportados en formato ${format.toUpperCase()}`);
    } catch (error) {
      toast.error('Error al exportar los datos');
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('¿Estás seguro? Esta acción eliminará permanentemente tu cuenta y todos tus datos.')) {
      return;
    }
    
    try {
      await requestAccountDeletion();
      toast.success('Solicitud de eliminación enviada. Recibirás un email de confirmación.');
    } catch (error) {
      toast.error('Error al procesar la solicitud');
    }
  };

  const handlePrivacySettingChange = async (setting: string, value: boolean) => {
    setPrivacySettings(prev => ({ ...prev, [setting]: value }));
    
    try {
      await updateConsents({ [setting]: value });
    } catch (error) {
      // Revert on error
      setPrivacySettings(prev => ({ ...prev, [setting]: !value }));
      toast.error('Error al actualizar configuración');
    }
  };

  // Load privacy settings on mount
  useEffect(() => {
    const loadPrivacySettings = async () => {
      try {
        const consents = await getUserConsents();
        if (consents) {
          setPrivacySettings({
            marketingOptIn: consents.marketingOptIn || false,
            notificationsOptIn: consents.notificationsOptIn !== false,
            profileVisible: true, // This would come from profile settings
            statsVisible: true,   // This would come from profile settings
          });
        }
      } catch (error) {
        console.error('Error loading privacy settings:', error);
      } finally {
        setIsLoadingConsents(false);
      }
    };

    if (user) {
      loadPrivacySettings();
    }
  }, [user]);

  if (!user) {
    navigate('/');
    return null;
  }

  return (
    <div className={`min-h-[100dvh] bg-background ${isMobile ? 'pt-16 pb-20' : ''}`}>
      {/* Header */}
      <div className={`border-b bg-card/50 backdrop-blur-sm sticky ${isMobile ? 'top-16' : 'top-0'} z-10`}>
        <div className="max-w-4xl mx-auto px-4 py-3 md:py-4">
          <div className="flex items-center gap-3 md:gap-4">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver
            </Button>
            <div>
              <h1 className="text-xl md:text-2xl font-bold">Configuración</h1>
              <p className="text-xs md:text-sm text-muted-foreground">
                Gestiona tu cuenta y preferencias
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6 md:space-y-8">
        {/* Account Settings */}
        <Card className="glass-card">
          <CardHeader className="pb-3 md:pb-6">
            <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
              <User className="w-4 h-4 md:w-5 md:h-5" />
              Información de Cuenta
            </CardTitle>
            <CardDescription className="text-xs md:text-sm">
              Ver y gestionar la información de tu perfil
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button
              variant="outline"
              className="w-full justify-start text-sm md:text-base"
              onClick={() => navigate(`/profile/${profile?.username}`)}
            >
              <Eye className="w-4 h-4 mr-2" />
              Ver mi perfil público
            </Button>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card className="glass-card">
          <CardHeader className="pb-3 md:pb-6">
            <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
              <Palette className="w-4 h-4 md:w-5 md:h-5" />
              Apariencia
            </CardTitle>
            <CardDescription className="text-xs md:text-sm">
              Personaliza el tema de la aplicación
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Tema</Label>
                <p className="text-xs text-muted-foreground">
                  Selecciona cómo quieres que se vea la aplicación
                </p>
              </div>
              
              <div className="grid grid-cols-3 gap-2">
                <Button
                  variant={theme === 'system' ? 'default' : 'outline'}
                  className="flex flex-col items-center gap-2 h-auto py-3"
                  onClick={() => setTheme('system')}
                >
                  <Monitor className="w-5 h-5" />
                  <span className="text-xs">Sistema</span>
                </Button>
                
                <Button
                  variant={theme === 'light' ? 'default' : 'outline'}
                  className="flex flex-col items-center gap-2 h-auto py-3"
                  onClick={() => setTheme('light')}
                >
                  <Sun className="w-5 h-5" />
                  <span className="text-xs">Claro</span>
                </Button>
                
                <Button
                  variant={theme === 'dark' ? 'default' : 'outline'}
                  className="flex flex-col items-center gap-2 h-auto py-3"
                  onClick={() => setTheme('dark')}
                >
                  <Moon className="w-5 h-5" />
                  <span className="text-xs">Oscuro</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="glass-card">
          <CardHeader className="pb-3 md:pb-6">
            <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
              <Bell className="w-4 h-4 md:w-5 md:h-5" />
              Notificaciones
            </CardTitle>
            <CardDescription className="text-xs md:text-sm">
              Configura cómo y cuándo recibir notificaciones
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <PushNotificationSettings />
          </CardContent>
        </Card>

        {/* Privacy & Data */}
        <Card className="glass-card">
          <CardHeader className="pb-3 md:pb-6">
            <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
              <Shield className="w-4 h-4 md:w-5 md:h-5" />
              Privacidad y Datos
            </CardTitle>
            <CardDescription className="text-xs md:text-sm">
              Gestiona tus datos personales y configuración de privacidad
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 md:space-y-4 pt-0">
            <div className="space-y-2">
              <h4 className="font-medium text-sm md:text-base">Exportar datos</h4>
              <p className="text-xs md:text-sm text-muted-foreground">
                Descarga una copia de todos tus datos almacenados
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  variant="outline"
                  className="flex-1 text-sm"
                  onClick={() => handleExportData('json')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Descargar JSON
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 text-sm"
                  onClick={() => handleExportData('csv')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Descargar CSV
                </Button>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-border/20">
              <h4 className="font-medium text-sm md:text-base">Configuraciones de Privacidad</h4>
              <p className="text-xs md:text-sm text-muted-foreground">
                Gestiona cómo otros pueden interactuar contigo y ver tu información
              </p>

              {isLoadingConsents ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="h-4 w-32 bg-muted rounded animate-pulse" />
                      <div className="h-3 w-48 bg-muted rounded animate-pulse" />
                    </div>
                    <div className="h-6 w-10 bg-muted rounded animate-pulse" />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-sm font-medium">
                        Emails de marketing
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Recibir noticias y promociones por email
                      </p>
                    </div>
                    <Switch
                      checked={privacySettings.marketingOptIn}
                      onCheckedChange={(checked) => 
                        handlePrivacySettingChange('marketingOptIn', checked)
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-sm font-medium">
                        Notificaciones por email
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Recibir notificaciones importantes por email
                      </p>
                    </div>
                    <Switch
                      checked={privacySettings.notificationsOptIn}
                      onCheckedChange={(checked) => 
                        handlePrivacySettingChange('notificationsOptIn', checked)
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-sm font-medium">
                        Perfil público visible
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Permitir que otros vean tu perfil público
                      </p>
                    </div>
                    <Switch
                      checked={privacySettings.profileVisible}
                      onCheckedChange={(checked) => 
                        handlePrivacySettingChange('profileVisible', checked)
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-sm font-medium">
                        Estadísticas públicas
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Mostrar tus estadísticas en tu perfil público
                      </p>
                    </div>
                    <Switch
                      checked={privacySettings.statsVisible}
                      onCheckedChange={(checked) => 
                        handlePrivacySettingChange('statsVisible', checked)
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="glass-card border-destructive/20">
          <CardHeader className="pb-3 md:pb-6">
            <CardTitle className="flex items-center gap-2 text-destructive text-lg md:text-xl">
              <Trash2 className="w-4 h-4 md:w-5 md:h-5" />
              Zona de Peligro
            </CardTitle>
            <CardDescription className="text-xs md:text-sm">
              Acciones irreversibles que afectan tu cuenta
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              <h4 className="font-medium text-sm md:text-base">Eliminar cuenta</h4>
              <p className="text-xs md:text-sm text-muted-foreground">
                Esta acción eliminará permanentemente tu cuenta y todos los datos asociados.
                No podrás recuperar tu cuenta después de este proceso.
              </p>
              <Button
                variant="destructive"
                className="text-sm"
                onClick={handleDeleteAccount}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Eliminar mi cuenta
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}