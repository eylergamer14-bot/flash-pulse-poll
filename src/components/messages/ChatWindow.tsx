import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Send, Loader2 } from 'lucide-react';
import { useMessages } from '@/hooks/useMessages';
import { useConversations } from '@/hooks/useConversations';
import { MessageBubble } from './MessageBubble';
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
        });
    }
  }, [recipientId, conversationId]);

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

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('=== DEBUGGING MESSAGE SEND ===');
    console.log('messageText:', messageText.trim());
    console.log('sending:', sending);
    console.log('user:', user);
    console.log('recipientId:', recipientId);
    console.log('conversationId:', conversationId);
    console.log('messages length:', messages.length);
    
    if (!messageText.trim() || sending || !user) {
      console.log('Returning early due to validation:', {
        hasText: !!messageText.trim(),
        sending,
        hasUser: !!user
      });
      return;
    }

    const targetRecipientId = recipientId || (messages.length > 0 ? 
      (messages[0]?.sender_id === user.id ? messages[0]?.recipient_id : messages[0]?.sender_id) : 
      null);

    console.log('targetRecipientId calculated:', targetRecipientId);

    if (!targetRecipientId) {
      console.log('No targetRecipientId found, cannot send message');
      toast({
        title: 'Error',
        description: 'No se puede determinar el destinatario del mensaje.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSending(true);
      console.log('Calling sendMessage with:', {
        recipientId: targetRecipientId,
        content: messageText.trim()
      });
      
      const result = await sendMessage(targetRecipientId, messageText.trim());
      console.log('sendMessage result:', result);
      
      // If this was a new conversation, get the conversation ID
      if (!conversationId && result && typeof result === 'string') {
        // The result is the message ID, but we need to get the conversation from the message
        // This is handled by the useMessages hook refetch
      }
      
      setMessageText('');
      
      toast({
        title: 'Mensaje enviado',
        description: 'Tu mensaje ha sido enviado correctamente.',
      });
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: 'Error',
        description: `No se pudo enviar el mensaje: ${error instanceof Error ? error.message : 'Error desconocido'}`,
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
            <Avatar className="h-8 w-8">
              <AvatarImage src={recipient.avatar_url} alt={recipient.display_name || recipient.username} />
              <AvatarFallback>
                {(recipient.display_name || recipient.username || 'U').charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-medium">
                {recipient.display_name || recipient.username || 'Usuario'}
              </h3>
              <p className="text-sm text-muted-foreground">
                @{recipient.username || 'usuario'}
              </p>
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

      {/* Message Input */}
      <form onSubmit={handleSendMessage} className="p-4 border-t bg-background">
        <div className="flex gap-2">
          <Input
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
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