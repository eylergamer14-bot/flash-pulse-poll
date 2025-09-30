import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { ConversationsList } from './ConversationsList';
import { ChatWindow } from './ChatWindow';
import { useConversations } from '@/hooks/useConversations';
import { usePresence } from '@/contexts/PresenceContext';
import { useAuth } from '@/contexts/AuthContext';

interface MessagesModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialConversationId?: string;
  initialRecipientId?: string;
}

export const MessagesModal: React.FC<MessagesModalProps> = ({
  isOpen,
  onClose,
  initialConversationId,
  initialRecipientId,
}) => {
  const { isGuest } = useAuth();
  const [selectedConversationId, setSelectedConversationId] = useState<string | undefined>(
    initialConversationId
  );
  const [recipientId, setRecipientId] = useState<string | undefined>(initialRecipientId);
  const { conversations } = useConversations();
  const { goOnline } = usePresence();

  const selectedConversation = selectedConversationId 
    ? conversations.find(c => c.id === selectedConversationId)
    : undefined;

  const handleConversationSelect = (conversationId: string) => {
    setSelectedConversationId(conversationId);
    setRecipientId(undefined); // Clear recipient when selecting existing conversation
  };

  const handleBackToList = () => {
    setSelectedConversationId(undefined);
    setRecipientId(undefined);
  };

  const handleNewConversation = (newRecipientId: string) => {
    setRecipientId(newRecipientId);
    setSelectedConversationId(undefined);
  };

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedConversationId(undefined);
      setRecipientId(undefined);
    }
  }, [isOpen]);

  // Update presence when modal opens
  useEffect(() => {
    if (isOpen) {
      goOnline();
    }
  }, [isOpen, goOnline]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className="max-w-4xl h-[80vh] flex flex-col"
        aria-describedby="messages-modal-description"
      >
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            {(selectedConversationId || recipientId) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBackToList}
                className="mr-2"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <MessageCircle className="h-5 w-5" />
            {selectedConversation 
              ? `Chat con ${selectedConversation.other_user?.display_name || selectedConversation.other_user?.username}`
              : recipientId 
              ? 'Nueva conversación'
              : 'Mensajes'
            }
          </DialogTitle>
          <DialogDescription id="messages-modal-description">
            {isGuest 
              ? 'Debes registrarte para usar la función de mensajería' 
              : 'Visualiza y administra tus conversaciones, envía mensajes y mantente conectado'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          {isGuest ? (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center space-y-4">
              <MessageCircle className="h-16 w-16 text-muted-foreground" />
              <div>
                <h3 className="text-lg font-semibold mb-2">Mensajería no disponible</h3>
                <p className="text-muted-foreground">
                  Debes crear una cuenta para poder enviar y recibir mensajes con otros usuarios.
                </p>
              </div>
              <Button onClick={onClose} variant="default">
                Entendido
              </Button>
            </div>
          ) : selectedConversationId || recipientId ? (
            <ChatWindow 
              conversationId={selectedConversationId}
              recipientId={recipientId}
              onConversationCreated={(newConversationId) => {
                setSelectedConversationId(newConversationId);
                setRecipientId(undefined);
              }}
            />
          ) : (
            <ConversationsList 
              onConversationSelect={handleConversationSelect}
              onNewConversation={handleNewConversation}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};