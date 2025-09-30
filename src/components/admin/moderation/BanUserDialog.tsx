import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, Ban, UserX } from 'lucide-react';

interface AdminUser {
  id: string;
  username: string;
  display_name?: string;
  is_banned?: boolean;
}

interface BanUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: AdminUser | null;
  banType: 'temporary' | 'permanent';
  onBan: (userId: string, duration: 'temporary' | 'permanent', reason: string) => void;
}

export const BanUserDialog = ({ open, onOpenChange, user, banType, onBan }: BanUserDialogProps) => {
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConfirm = async () => {
    if (!user) return;
    
    if (banType === 'permanent' && !reason.trim()) {
      return;
    }

    setIsSubmitting(true);
    await onBan(user.id, banType, reason || 'Violación de las normas de la comunidad');
    setIsSubmitting(false);
    setReason('');
    onOpenChange(false);
  };

  const handleCancel = () => {
    setReason('');
    onOpenChange(false);
  };

  if (!user) return null;

  const isTemporary = banType === 'temporary';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isTemporary ? (
              <>
                <Ban className="w-5 h-5 text-warning" />
                Ban Temporal (24 horas)
              </>
            ) : (
              <>
                <UserX className="w-5 h-5 text-destructive" />
                Ban Permanente
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {isTemporary
              ? 'El usuario será suspendido por 24 horas y podrá volver a acceder después.'
              : 'El usuario será baneado permanentemente y no podrá acceder nunca más.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Alert variant={isTemporary ? 'default' : 'destructive'}>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Estás a punto de banear a <strong>{user.username}</strong>
              {user.display_name && ` (${user.display_name})`}
            </AlertDescription>
          </Alert>

          {isTemporary ? (
            <div className="space-y-2">
              <Label htmlFor="reason">Razón (opcional)</Label>
              <Input
                id="reason"
                placeholder="Ej: Spam, contenido inapropiado..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="reason">
                Razón <span className="text-destructive">*</span>
              </Label>
              <Input
                id="reason"
                placeholder="Debes especificar la razón del ban permanente"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
              <p className="text-sm text-muted-foreground">
                El ban permanente requiere una justificación clara.
              </p>
            </div>
          )}

          <div className="rounded-lg bg-muted p-4 space-y-2">
            <p className="text-sm font-medium">Información del usuario:</p>
            <div className="text-sm space-y-1">
              <p><span className="text-muted-foreground">Usuario:</span> {user.username}</p>
              {user.display_name && (
                <p><span className="text-muted-foreground">Nombre:</span> {user.display_name}</p>
              )}
              <p><span className="text-muted-foreground">ID:</span> {user.id.slice(0, 16)}...</p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            variant={isTemporary ? 'default' : 'destructive'}
            onClick={handleConfirm}
            disabled={isSubmitting || (!isTemporary && !reason.trim())}
          >
            {isSubmitting ? 'Baneando...' : `Confirmar Ban ${isTemporary ? 'Temporal' : 'Permanente'}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
