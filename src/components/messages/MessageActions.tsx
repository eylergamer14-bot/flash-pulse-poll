import React, { useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MoreVertical, Edit3, Trash2 } from 'lucide-react';
import { useMessageActions } from '@/hooks/useMessageActions';
import { toast } from 'sonner';
import type { Message } from '@/hooks/useMessages';

interface MessageActionsProps {
  message: Message;
  isCurrentUser: boolean;
}

export const MessageActions: React.FC<MessageActionsProps> = ({
  message,
  isCurrentUser,
}) => {
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const { loading, canEditMessage, canDeleteMessage, editMessage, deleteMessage } = useMessageActions();

  if (!isCurrentUser) return null;

  const handleEdit = async () => {
    try {
      await editMessage(message.id, editContent);
      setShowEditDialog(false);
      toast.success('Mensaje editado exitosamente');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al editar mensaje');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMessage(message.id);
      setShowDeleteDialog(false);
      toast.success('Mensaje eliminado exitosamente');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al eliminar mensaje');
    }
  };

  const canEdit = canEditMessage(message.created_at, message.sender_id);
  const canDelete = canDeleteMessage(message.created_at, message.sender_id);

  if (!canEdit && !canDelete) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <MoreVertical className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-32">
          {canEdit && (
            <DropdownMenuItem 
              onClick={() => {
                setEditContent(message.content);
                setShowEditDialog(true);
              }}
            >
              <Edit3 className="h-3 w-3 mr-2" />
              Editar
            </DropdownMenuItem>
          )}
          {canDelete && (
            <DropdownMenuItem 
              onClick={() => setShowDeleteDialog(true)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="h-3 w-3 mr-2" />
              Eliminar
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent aria-describedby="edit-message-description">
          <DialogHeader>
            <DialogTitle>Editar mensaje</DialogTitle>
            <DialogDescription id="edit-message-description">
              Puedes editar este mensaje dentro de los primeros 5 minutos.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              placeholder="Escribe tu mensaje..."
              className="min-h-[80px]"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowEditDialog(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleEdit}
              disabled={loading || !editContent.trim()}
            >
              {loading ? 'Guardando...' : 'Guardar cambios'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent aria-describedby="delete-message-description">
          <DialogHeader>
            <DialogTitle>Eliminar mensaje</DialogTitle>
            <DialogDescription id="delete-message-description">
              ¿Estás seguro de que quieres eliminar este mensaje? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={loading}
            >
              {loading ? 'Eliminando...' : 'Eliminar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};