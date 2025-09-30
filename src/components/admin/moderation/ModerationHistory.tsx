import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Ban, CheckCircle, Shield, Info, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface AuditEntry {
  id: string;
  admin_user_id: string;
  action_type: string;
  target_resource: string;
  target_id?: string;
  old_values?: any;
  new_values?: any;
  created_at: string;
}

export const ModerationHistory = () => {
  const [history, setHistory] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('audit_trail')
        .select('*')
        .in('action_type', ['user_banned', 'user_unbanned', 'user_verified', 'content_moderated'])
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setHistory(data || []);
    } catch (error) {
      console.error('Error fetching moderation history:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActionIcon = (actionType: string) => {
    switch (actionType) {
      case 'user_banned':
        return <Ban className="w-4 h-4 text-destructive" />;
      case 'user_unbanned':
        return <CheckCircle className="w-4 h-4 text-success" />;
      case 'user_verified':
        return <Shield className="w-4 h-4 text-primary" />;
      default:
        return <Info className="w-4 h-4" />;
    }
  };

  const getActionLabel = (actionType: string) => {
    const labels: Record<string, string> = {
      user_banned: 'Usuario Baneado',
      user_unbanned: 'Usuario Desbaneado',
      user_verified: 'Usuario Verificado',
      content_moderated: 'Contenido Moderado'
    };
    return labels[actionType] || actionType;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            <span className="ml-2 text-sm text-muted-foreground">Cargando historial...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (history.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              No hay historial de acciones de moderación recientes.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Historial de Acciones de Moderación</CardTitle>
        <CardDescription>Últimas 20 acciones realizadas por administradores</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {history.map((entry, index) => (
            <div key={entry.id} className="relative">
              {/* Línea de timeline */}
              {index < history.length - 1 && (
                <div className="absolute left-[11px] top-6 bottom-0 w-[2px] bg-border" />
              )}
              
              <div className="flex gap-4">
                {/* Icono */}
                <div className="relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-card">
                  {getActionIcon(entry.action_type)}
                </div>

                {/* Contenido */}
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">
                        {getActionLabel(entry.action_type)}
                      </Badge>
                      {entry.target_id && (
                        <span className="text-sm text-muted-foreground">
                          ID: {entry.target_id.slice(0, 8)}...
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      {format(new Date(entry.created_at), 'dd MMM yyyy HH:mm', { locale: es })}
                    </div>
                  </div>

                  {entry.new_values && (
                    <div className="rounded-lg bg-muted p-3 text-sm">
                      <p className="font-medium mb-1">Detalles:</p>
                      {entry.new_values.ban_reason && (
                        <p className="text-muted-foreground">Razón: {entry.new_values.ban_reason}</p>
                      )}
                      {entry.new_values.ban_duration && (
                        <p className="text-muted-foreground">Duración: {entry.new_values.ban_duration}</p>
                      )}
                      {entry.new_values.target_user_id && (
                        <p className="text-muted-foreground">Usuario: {entry.new_values.target_user_id.slice(0, 8)}...</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
