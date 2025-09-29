import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Send, Loader2 } from 'lucide-react';
import { useMessages } from '@/hooks/useMessages';
import { useConversations } from '@/hooks/useConversations';
import { useTypingIndicator } from '@/hooks/useTypingIndicator';
import { useUserPresence } from '@/hooks/useUserPresence';
import { MessageBubble } from './MessageBubble';
import { OnlineIndicator } from './OnlineIndicator';
import { TypingIndicator } from './TypingIndicator';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface ChatWindowProps {
  conversationId?: string;
  recipientId?: string;
  onConversationCreated?: (conversationId: string) => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  conversationId,
  recipientId,
  onConversationCreated,
}) => {
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [recipientProfile, setRecipientProfile] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  
  const { messages, loading, sendMessage } = useMessages(conversationId);
  const { markAsRead } = useConversations();
  const { handleTypingActivity, stopTyping } = useTypingIndicator(conversationId);
  const { fetchPresences } = useUserPresence();

  // Fetch recipient profile if we have recipientId but no conversationId
  useEffect(() => {
    if (recipientId && !conversationId) {
      supabase
        .from('profiles')
        .select('user_id, username, display_name, avatar_url')
        .eq('user_id', recipientId)
        .single()
        .then(({ data }) => {
          setRecipientProfile(data);
          // Fetch presence for this user
          if (data) {
            fetchPresences([data.user_id]);
          }
        });
    }
  }, [recipientId, conversationId, fetchPresences]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Mark conversation as read when opening
  useEffect(() => {
    if (conversationId) {
      markAsRead(conversationId);
    }
  }, [conversationId, markAsRead]);

  // Memoize user IDs to prevent unnecessary fetchPresences calls
  const userIds = useMemo(() => {
    if (messages.length === 0) return [];
    return [...new Set(messages.map(m => m.sender_id))];
  }, [messages]);

  // Fetch user presences for message participants - memoized to prevent loops
  useEffect(() => {
    if (userIds.length > 0) {
      fetchPresences(userIds);
    }
  }, [userIds, fetchPresences]);

  // Helper function to validate UUID
  const isValidUUID = (uuid: string): boolean => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('=== DEBUGGING MESSAGE SEND ===');
    console.log('messageText:', messageText.trim());
    console.log('sending:', sending);
    console.log('user:', user);
    console.log('recipientId:', recipientId);
    console.log('conversationId:', conversationId);
    console.log('messages length:', messages.length);
    
    // Basic validation
    if (!messageText.trim() || sending || !user) {
      console.log('Returning early due to validation:', {
        hasText: !!messageText.trim(),
        sending,
        hasUser: !!user
      });
      return;
    }

    // Calculate target recipient ID
    const targetRecipientId = recipientId || (messages.length > 0 ? 
      (messages[0]?.sender_id === user.id ? messages[0]?.recipient_id : messages[0]?.sender_id) : 
      null);

    console.log('targetRecipientId calculated:', targetRecipientId);

    // Validate recipient ID exists
    if (!targetRecipientId) {
      console.log('No targetRecipientId found, cannot send message');
      toast({
        title: 'Error',
        description: 'No se puede determinar el destinatario del mensaje.',
        variant: 'destructive',
      });
      return;
    }

    // Validate that recipient ID is a valid UUID
    if (!isValidUUID(targetRecipientId)) {
      console.error('Invalid UUID format for targetRecipientId:', targetRecipientId);
      toast({
        title: 'Error de validación',
        description: 'El ID del destinatario no tiene un formato válido.',
        variant: 'destructive',
      });
      return;
    }

    // Validate that user is not trying to send to themselves
    if (targetRecipientId === user.id) {
      console.log('User trying to send message to themselves');
      toast({
        title: 'Error',
        description: 'No puedes enviarte un mensaje a ti mismo.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSending(true);
      console.log('Calling sendMessage with validated params:', {
        recipientId: targetRecipientId,
        content: messageText.trim(),
        userAuthenticated: !!user,
        userID: user.id
      });
      
      const result = await sendMessage(targetRecipientId, messageText.trim());
      console.log('sendMessage result:', result);
      
      // Clear message input on success
      setMessageText('');
      
      // Stop typing indicator
      stopTyping();

      // If this was a new conversation and we got a result, trigger conversation creation callback
      if (!conversationId && result && onConversationCreated) {
        // Note: The onConversationCreated should be called by useMessages hook after refetch
        console.log('New conversation should be created, waiting for refetch...');
      }
      
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Provide more specific error messages
      let errorMessage = 'Error desconocido';
      let errorTitle = 'Error al enviar mensaje';
      
      if (error instanceof Error) {
        errorMessage = error.message;
        
        // Handle specific error types
        if (error.message.includes('invalid input syntax for type uuid')) {
          errorTitle = 'Error de formato';
          errorMessage = 'Formato de ID de usuario inválido. Por favor, intenta de nuevo.';
        } else if (error.message.includes('not authenticated')) {
          errorTitle = 'Error de autenticación';
          errorMessage = 'Debes iniciar sesión para enviar mensajes.';
        } else if (error.message.includes('permission denied')) {
          errorTitle = 'Sin permisos';
          errorMessage = 'No tienes permisos para enviar este mensaje.';
        } else if (error.message.includes('violates row-level security')) {
          errorTitle = 'Error de seguridad';
          errorMessage = 'No tienes permisos para realizar esta acción.';
        }
      }
      
      toast({
        title: errorTitle,
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  // Get the recipient info for the header
  const getRecipientInfo = () => {
    if (recipientProfile) return recipientProfile;
    
    if (messages.length > 0 && user) {
      const firstMessage = messages[0];
      const isCurrentUserSender = firstMessage.sender_id === user.id;
      
      if (isCurrentUserSender) {
        // Find recipient info from any message where current user is sender
        return {
          username: 'Usuario',
          display_name: 'Usuario',
          avatar_url: null,
        };
      } else {
        return firstMessage.sender;
      }
    }
    
    return null;
  };

  const recipient = getRecipientInfo();

  if (loading && conversationId) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      {recipient && (
        <div className="p-4 border-b bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Avatar className="h-8 w-8">
                <AvatarImage src={recipient.avatar_url} alt={recipient.display_name || recipient.username} />
                <AvatarFallback>
                  {(recipient.display_name || recipient.username || 'U').charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              {/* Online indicator positioned at bottom-right of avatar */}
              <div className="absolute -bottom-0.5 -right-0.5 border-2 border-background rounded-full">
                <OnlineIndicator 
                  userId={recipientId || (messages.length > 0 && user ? 
                    (messages[0].sender_id === user.id ? messages[0].recipient_id : messages[0].sender_id) : 
                    '')} 
                  size="sm" 
                />
              </div>
            </div>
            <div className="flex-1">
              <h3 className="font-medium">
                {recipient.display_name || recipient.username || 'Usuario'}
              </h3>
              <div className="flex items-center gap-2">
                <p className="text-sm text-muted-foreground">
                  @{recipient.username || 'usuario'}
                </p>
                <OnlineIndicator 
                  userId={recipientId || (messages.length > 0 && user ? 
                    (messages[0].sender_id === user.id ? messages[0].recipient_id : messages[0].sender_id) : 
                    '')} 
                  showText 
                  size="sm"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && !recipientId ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <p>No hay mensajes aún. ¡Envía el primero!</p>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <MessageBubble 
                key={message.id} 
                message={message}
                isCurrentUser={message.sender_id === user?.id}
              />
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Typing Indicator */}
      {conversationId && (
        <TypingIndicator conversationId={conversationId} />
      )}

      {/* Message Input */}
      <form onSubmit={handleSendMessage} className="p-4 border-t bg-background">
        <div className="flex gap-2">
          <Input
            value={messageText}
            onChange={(e) => {
              setMessageText(e.target.value);
              // Trigger typing indicator when user types
              if (e.target.value.trim()) {
                handleTypingActivity();
              }
            }}
            onBlur={stopTyping}
            placeholder="Escribe tu mensaje..."
            disabled={sending}
            className="flex-1"
          />
          <Button 
            type="submit" 
            disabled={!messageText.trim() || sending}
            size="icon"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};