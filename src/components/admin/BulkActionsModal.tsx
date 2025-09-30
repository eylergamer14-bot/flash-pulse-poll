import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  Users, 
  ShieldCheck, 
  Shield, 
  Ban, 
  UserCheck,
  AlertTriangle
} from 'lucide-react';

interface BulkActionsModalProps {
  selectedUsers: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: () => void;
}

export function BulkActionsModal({
  selectedUsers,
  open,
  onOpenChange,
  onComplete
}: BulkActionsModalProps) {
  const [action, setAction] = useState<string>('');
  const [banDuration, setBanDuration] = useState('7');
  const [banReason, setBanReason] = useState('');
  const [role, setRole] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleBulkAction = async () => {
    if (!action) return;

    setLoading(true);
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const userId of selectedUsers) {
        try {
          switch (action) {
            case 'verify':
              await supabase
                .from('profiles')
                .update({ is_verified: true })
                .eq('user_id', userId);
              break;

            case 'ban':
              if (!banReason.trim()) {
                throw new Error('Se requiere una razón para el ban');
              }
              
              const banEndDate = banDuration === 'permanent' 
                ? null 
                : new Date(Date.now() + parseInt(banDuration) * 24 * 60 * 60 * 1000).toISOString();

              await supabase
                .from('profiles')
                .update({
                  is_banned: true,
                  ban_expires_at: banEndDate,
                  ban_reason: banReason,
                  account_status: 'banned'
                })
                .eq('user_id', userId);

              // Add to ban history
              await supabase
                .from('user_ban_history')
                .insert({
                  user_id: userId,
                  banned_by: (await supabase.auth.getUser()).data.user?.id,
                  ban_reason: banReason,
                  ban_duration: banDuration,
                  ban_end_date: banEndDate
                });
              break;

            case 'unban':
              await supabase
                .from('profiles')
                .update({
                  is_banned: false,
                  ban_expires_at: null,
                  ban_reason: null,
                  account_status: 'active'
                })
                .eq('user_id', userId);

              // Mark all active bans as inactive
              await supabase
                .from('user_ban_history')
                .update({ is_active: false })
                .eq('user_id', userId)
                .eq('is_active', true);
              break;

            case 'role':
              if (!role) {
                throw new Error('Se requiere seleccionar un rol');
              }
              
              await supabase.rpc('assign_user_role', {
                target_user_id: userId,
                new_role: role as 'admin' | 'moderator' | 'user'
              });
              break;

            case 'suspend':
              await supabase
                .from('profiles')
                .update({ account_status: 'suspended' })
                .eq('user_id', userId);
              break;

            case 'activate':
              await supabase
                .from('profiles')
                .update({ 
                  account_status: 'active',
                  is_banned: false,
                  ban_expires_at: null,
                  ban_reason: null
                })
                .eq('user_id', userId);
              break;
          }
          successCount++;
        } catch (err) {
          console.error(`Error processing user ${userId}:`, err);
          errorCount++;
        }
      }

      if (successCount > 0) {
        toast({
          title: "Acción completada",
          description: `Se procesaron ${successCount} usuarios exitosamente${errorCount > 0 ? ` (${errorCount} errores)` : ''}`
        });
      }

      if (errorCount > 0 && successCount === 0) {
        toast({
          variant: "destructive",
          title: "Error",
          description: `No se pudieron procesar ${errorCount} usuarios`
        });
      }

      onComplete();
    } catch (err) {
      console.error('Bulk action error:', err);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Error al ejecutar la acción masiva"
      });
    } finally {
      setLoading(false);
    }
  };

  const getActionDescription = () => {
    switch (action) {
      case 'verify':
        return `Verificar ${selectedUsers.length} usuarios seleccionados`;
      case 'ban':
        return `Banear ${selectedUsers.length} usuarios seleccionados`;
      case 'unban':
        return `Desbanear ${selectedUsers.length} usuarios seleccionados`;
      case 'role':
        return `Asignar rol "${role}" a ${selectedUsers.length} usuarios seleccionados`;
      case 'suspend':
        return `Suspender ${selectedUsers.length} usuarios seleccionados`;
      case 'activate':
        return `Activar ${selectedUsers.length} usuarios seleccionados`;
      default:
        return 'Selecciona una acción';
    }
  };

  const resetForm = () => {
    setAction('');
    setBanDuration('7');
    setBanReason('');
    setRole('');
  };

  return (
    <Dialog open={open} onOpenChange={(open) => {
      onOpenChange(open);
      if (!open) resetForm();
    }}>
      <DialogContent className="max-w-2xl" aria-describedby="bulk-actions-description">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Acciones Masivas
          </DialogTitle>
          <DialogDescription id="bulk-actions-description">
            Aplicar acciones a múltiples usuarios seleccionados
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Selected Users Info */}
          <div className="p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-4 h-4" />
              <span className="font-medium">Usuarios seleccionados</span>
              <Badge variant="secondary">{selectedUsers.length}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Las acciones se aplicarán a todos los usuarios seleccionados
            </p>
          </div>

          {/* Action Selection */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="action">Acción a realizar</Label>
              <Select value={action || undefined} onValueChange={setAction}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona una acción" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="verify" className="gap-2">
                    <UserCheck className="w-4 h-4" />
                    Verificar usuarios
                  </SelectItem>
                  <SelectItem value="role" className="gap-2">
                    <Shield className="w-4 h-4" />
                    Asignar rol
                  </SelectItem>
                  <SelectItem value="suspend" className="gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    Suspender usuarios
                  </SelectItem>
                  <SelectItem value="activate" className="gap-2">
                    <ShieldCheck className="w-4 h-4" />
                    Activar usuarios
                  </SelectItem>
                  <SelectItem value="ban" className="gap-2">
                    <Ban className="w-4 h-4" />
                    Banear usuarios
                  </SelectItem>
                  <SelectItem value="unban" className="gap-2">
                    <ShieldCheck className="w-4 h-4" />
                    Desbanear usuarios
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Role Selection */}
            {action === 'role' && (
              <div>
                <Label htmlFor="role">Rol a asignar</Label>
                <Select value={role || undefined} onValueChange={setRole}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un rol" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Administrador</SelectItem>
                    <SelectItem value="moderator">Moderador</SelectItem>
                    <SelectItem value="user">Usuario</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Ban Options */}
            {action === 'ban' && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="ban_duration">Duración del ban</Label>
                  <Select value={banDuration} onValueChange={setBanDuration}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 día</SelectItem>
                      <SelectItem value="3">3 días</SelectItem>
                      <SelectItem value="7">1 semana</SelectItem>
                      <SelectItem value="14">2 semanas</SelectItem>
                      <SelectItem value="30">1 mes</SelectItem>
                      <SelectItem value="permanent">Permanente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="ban_reason">Razón del ban</Label>
                  <Textarea
                    id="ban_reason"
                    value={banReason}
                    onChange={(e) => setBanReason(e.target.value)}
                    placeholder="Describe la razón del ban masivo..."
                    rows={3}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Action Preview */}
          {action && (
            <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
              <div className="font-medium text-primary mb-2">Vista previa de la acción</div>
              <p className="text-sm">{getActionDescription()}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleBulkAction}
              disabled={!action || loading || (action === 'ban' && !banReason.trim()) || (action === 'role' && !role)}
            >
              {loading ? 'Procesando...' : 'Ejecutar acción'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}