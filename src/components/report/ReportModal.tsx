import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useReports } from '@/hooks/useReports';
import { Flag, AlertTriangle } from 'lucide-react';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  pollId?: string;
  commentId?: string;
  profileId?: string;
  reportedUserId?: string;
}

// Nota: Este componente actualmente no se usa en el código
// La interfaz se mantiene para compatibilidad pero debería actualizarse
// para usar poll_id, comment_id, profile_id en lugar de las props actuales

const reportReasons = {
  poll: [
    { value: 'spam', label: 'Spam o contenido repetitivo' },
    { value: 'inappropriate', label: 'Contenido inapropiado' },
    { value: 'misleading', label: 'Información falsa o engañosa' },
    { value: 'harassment', label: 'Acoso o bullying' },
    { value: 'copyright', label: 'Violación de derechos de autor' },
    { value: 'other', label: 'Otro motivo' }
  ],
  comment: [
    { value: 'spam', label: 'Spam o contenido repetitivo' },
    { value: 'offensive', label: 'Lenguaje ofensivo' },
    { value: 'harassment', label: 'Acoso o bullying' },
    { value: 'inappropriate', label: 'Contenido inapropiado' },
    { value: 'other', label: 'Otro motivo' }
  ],
  profile: [
    { value: 'fake', label: 'Perfil falso o suplantación' },
    { value: 'spam', label: 'Spam o comportamiento sospechoso' },
    { value: 'harassment', label: 'Acoso o bullying' },
    { value: 'inappropriate', label: 'Contenido inapropiado' },
    { value: 'other', label: 'Otro motivo' }
  ]
};

export function ReportModal({ 
  isOpen, 
  onClose, 
  pollId,
  commentId,
  profileId,
  reportedUserId 
}: ReportModalProps) {
  const [selectedReason, setSelectedReason] = useState('');
  const [description, setDescription] = useState('');
  const { submitReport, loading } = useReports();

  const handleSubmit = async () => {
    if (!selectedReason) return;

    const success = await submitReport({
      pollId,
      commentId,
      profileId,
      reportedUserId,
      reason: selectedReason,
      description: description.trim() || undefined
    });

    if (success) {
      handleClose();
    }
  };

  const handleClose = () => {
    setSelectedReason('');
    setDescription('');
    onClose();
  };

  // Determinar tipo de contenido basado en qué ID está presente
  const contentType = pollId ? 'poll' : commentId ? 'comment' : 'profile';
  const reasons = reportReasons[contentType] || reportReasons.poll;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md" aria-describedby="report-modal-description">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="h-5 w-5 text-destructive" />
            Reportar contenido
          </DialogTitle>
          <DialogDescription id="report-modal-description">
            Ayúdanos a mantener una comunidad segura reportando contenido inapropiado.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="text-sm font-medium">
              ¿Por qué estás reportando este contenido?
            </Label>
            <RadioGroup
              value={selectedReason}
              onValueChange={setSelectedReason}
              className="mt-2 space-y-2"
            >
              {reasons.map((reason) => (
                <div key={reason.value} className="flex items-center space-x-2">
                  <RadioGroupItem value={reason.value} id={reason.value} />
                  <Label 
                    htmlFor={reason.value} 
                    className="text-sm font-normal cursor-pointer"
                  >
                    {reason.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div>
            <Label htmlFor="description" className="text-sm font-medium">
              Detalles adicionales (opcional)
            </Label>
            <Textarea
              id="description"
              placeholder="Proporciona más información sobre el problema..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1"
              rows={3}
            />
          </div>

          <div className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
            <AlertTriangle className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
            <p className="text-xs text-muted-foreground">
              Tu reporte será revisado por nuestro equipo. Los reportes falsos pueden resultar en restricciones en tu cuenta.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={handleClose} disabled={loading}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={!selectedReason || loading}
            variant="destructive"
          >
            {loading ? 'Enviando...' : 'Enviar reporte'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}