import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, AlertTriangle, Info, AlertOctagon } from 'lucide-react';
import { useAdvancedSecurity } from '@/hooks/useAdvancedSecurity';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface SuspiciousActivity {
  id: string;
  user_id?: string;
  event_type: string;
  description: string;
  created_at: string;
  severity: 'info' | 'warning' | 'high' | 'critical';
}

interface SuspiciousActivitiesTableProps {
  activities: SuspiciousActivity[];
  loading: boolean;
  onRefresh: () => void;
}

export const SuspiciousActivitiesTable = ({ activities, loading, onRefresh }: SuspiciousActivitiesTableProps) => {
  const { resolveSecurityEvent } = useAdvancedSecurity();
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: any; color: string }> = {
      info: { variant: 'outline', icon: Info, color: 'text-blue-500' },
      warning: { variant: 'secondary', icon: AlertTriangle, color: 'text-yellow-500' },
      high: { variant: 'default', icon: AlertTriangle, color: 'text-orange-500' },
      critical: { variant: 'destructive', icon: AlertOctagon, color: 'text-red-500' }
    };

    const config = variants[severity] || variants.info;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1 w-fit">
        <Icon className={`w-3 h-3 ${config.color}`} />
        <span className="capitalize">{severity}</span>
      </Badge>
    );
  };

  const handleResolve = async (eventId: string) => {
    setResolvingId(eventId);
    await resolveSecurityEvent(eventId);
    setResolvingId(null);
    onRefresh();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          No se han detectado actividades sospechosas en las últimas 24 horas.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Severidad</TableHead>
            <TableHead>Tipo de Evento</TableHead>
            <TableHead>Descripción</TableHead>
            <TableHead>Usuario</TableHead>
            <TableHead>Fecha</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {activities.map((activity) => (
            <TableRow key={activity.id}>
              <TableCell>{getSeverityBadge(activity.severity)}</TableCell>
              <TableCell className="font-medium">{activity.event_type}</TableCell>
              <TableCell className="max-w-xs truncate">{activity.description}</TableCell>
              <TableCell>
                {activity.user_id ? (
                  <span className="text-sm text-muted-foreground">{activity.user_id.slice(0, 8)}...</span>
                ) : (
                  <span className="text-sm text-muted-foreground">Sistema</span>
                )}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {format(new Date(activity.created_at), 'dd MMM yyyy HH:mm', { locale: es })}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleResolve(activity.id)}
                  disabled={resolvingId === activity.id}
                >
                  <CheckCircle className="w-4 h-4 mr-1" />
                  {resolvingId === activity.id ? 'Resolviendo...' : 'Resolver'}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
