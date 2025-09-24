import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Trash2, Bell, Shield, User, Eye } from 'lucide-react';
import { PushNotificationSettings } from '@/components/notifications/PushNotificationSettings';
import { exportUserData, requestAccountDeletion } from '@/utils/legalHelpers';
import { toast } from 'sonner';

export default function Settings() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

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

  if (!user) {
    navigate('/');
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Configuración</h1>
              <p className="text-sm text-muted-foreground">
                Gestiona tu cuenta y preferencias
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Account Settings */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Información de Cuenta
            </CardTitle>
            <CardDescription>
              Ver y gestionar la información de tu perfil
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => navigate('/profile')}
            >
              <Eye className="w-4 h-4 mr-2" />
              Ver mi perfil público
            </Button>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Notificaciones
            </CardTitle>
            <CardDescription>
              Configura cómo y cuándo recibir notificaciones
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PushNotificationSettings />
          </CardContent>
        </Card>

        {/* Privacy & Data */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Privacidad y Datos
            </CardTitle>
            <CardDescription>
              Gestiona tus datos personales y configuración de privacidad
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <h4 className="font-medium">Exportar datos</h4>
              <p className="text-sm text-muted-foreground">
                Descarga una copia de todos tus datos almacenados
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleExportData('json')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Descargar JSON
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleExportData('csv')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Descargar CSV
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="glass-card border-destructive/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="w-5 h-5" />
              Zona de Peligro
            </CardTitle>
            <CardDescription>
              Acciones irreversibles que afectan tu cuenta
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <h4 className="font-medium">Eliminar cuenta</h4>
              <p className="text-sm text-muted-foreground">
                Esta acción eliminará permanentemente tu cuenta y todos los datos asociados.
                No podrás recuperar tu cuenta después de este proceso.
              </p>
              <Button
                variant="destructive"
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