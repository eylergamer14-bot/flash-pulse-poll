import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  message_type: string;
  poll_id?: string;
  image_url?: string;
  is_read: boolean;
  is_deleted: boolean;
  is_edited: boolean;
  edited_at?: string;
  original_content?: string;
  created_at: string;
  updated_at: string;
  sender?: {
    username: string;
    display_name: string;
    avatar_url?: string;
  };
}

export const useMessages = (conversationId?: string) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const fetchMessages = async () => {
    if (!conversationId || !user) return;

    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .limit(50);

      if (error) throw error;

      // For each message, fetch sender profile
      const messagesWithSender = await Promise.all(
        (data || []).map(async (msg) => {
          const { data: senderProfile } = await supabase
            .from('profiles')
            .select('username, display_name, avatar_url')
            .eq('user_id', msg.sender_id)
            .single();

          return {
            ...msg,
            sender: senderProfile || undefined,
          };
        })
      );

      setMessages(messagesWithSender);
    } catch (err) {
      console.error('Error fetching messages:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch messages');
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (
    recipientId: string, 
    content: string, 
    type: string = 'text',
    pollId?: string,
    imageUrl?: string
  ) => {
    console.log('=== SEND MESSAGE HOOK ===');
    console.log('user:', user);
    console.log('recipientId:', recipientId);
    console.log('content:', content);
    console.log('type:', type);
    
    // Enhanced validation
    if (!user) {
      console.error('User not authenticated in sendMessage');
      throw new Error('Debes iniciar sesión para enviar mensajes');
    }

    if (!recipientId) {
      console.error('No recipient ID provided');
      throw new Error('ID del destinatario es requerido');
    }

    if (!content.trim()) {
      console.error('No message content provided');
      throw new Error('El mensaje no puede estar vacío');
    }

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(recipientId)) {
      console.error('Invalid UUID format for recipientId:', recipientId);
      throw new Error('Formato de ID de destinatario inválido');
    }

    if (recipientId === user.id) {
      console.error('User trying to send message to themselves');
      throw new Error('No puedes enviarte un mensaje a ti mismo');
    }

    try {
      console.log('Calling RPC send_message with validated params:', {
        recipient_id: recipientId,
        message_content: content.trim(),
        msg_type: type,
        poll_ref_id: pollId,
        image_ref_url: imageUrl,
      });
      
      const { data, error } = await supabase.rpc('send_message', {
        recipient_id: recipientId,
        message_content: content.trim(),
        msg_type: type,
        poll_ref_id: pollId,
        image_ref_url: imageUrl,
      });

      console.log('RPC response:', { data, error });

      if (error) {
        console.error('RPC error details:', {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint
        });
        
        // Enhanced error handling with specific messages
        let errorMessage = error.message;
        
        if (error.code === '23505') {
          errorMessage = 'Ya existe una conversación con este usuario';
        } else if (error.code === '42501') {
          errorMessage = 'No tienes permisos para enviar este mensaje';
        } else if (error.message.includes('invalid input syntax for type uuid')) {
          errorMessage = 'Formato de ID de usuario inválido';
        } else if (error.message.includes('not authenticated')) {
          errorMessage = 'Debes iniciar sesión para enviar mensajes';
        }
        
        throw new Error(errorMessage);
      }

      console.log('Message sent successfully, message ID:', data);
      
      // The real-time subscription will handle adding the new message
      // No need to refresh here as it will be added via real-time
      console.log('Message will appear via real-time subscription');

      return data;
    } catch (err) {
      console.error('Error in sendMessage:', err);
      
      // Re-throw the error with preserved message
      if (err instanceof Error) {
        throw err;
      } else {
        throw new Error('Error desconocido al enviar el mensaje');
      }
    }
  };

  const loadMoreMessages = async () => {
    if (!conversationId || messages.length === 0) return;

    try {
      const oldestMessage = messages[0];
      
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .lt('created_at', oldestMessage.created_at)
        .order('created_at', { ascending: true })
        .limit(20);

      if (error) throw error;

      const olderMessages = await Promise.all(
        (data || []).map(async (msg) => {
          const { data: senderProfile } = await supabase
            .from('profiles')
            .select('username, display_name, avatar_url')
            .eq('user_id', msg.sender_id)
            .single();

          return {
            ...msg,
            sender: senderProfile || undefined,
          };
        })
      );

      setMessages(prev => [...olderMessages, ...prev]);
    } catch (err) {
      console.error('Error loading more messages:', err);
    }
  };

  useEffect(() => {
    if (conversationId) {
      fetchMessages();
    } else {
      setMessages([]);
    }
  }, [conversationId, user]);

  // Set up real-time subscriptions for new messages
  useEffect(() => {
    if (!conversationId || !user) return;

    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const newMessage = payload.new as Message;
          
          // Fetch sender info and add to messages with duplicate prevention
          const fetchSenderAndAddMessage = async () => {
            try {
              const { data: sender, error } = await supabase
                .from('profiles')
                .select('username, display_name, avatar_url')
                .eq('user_id', newMessage.sender_id)
                .single();
              
              if (error) {
                console.warn('Failed to fetch sender profile for real-time message:', error);
              }
              
              setMessages(prev => {
                // Prevent duplicates by checking message ID with timestamp
                const exists = prev.some(msg => msg.id === newMessage.id);
                if (exists) return prev;
                
                return [...prev, {
                  ...newMessage,
                  sender: sender || undefined,
                }];
              });
            } catch (err) {
              console.error('Error fetching sender profile for real-time message:', err);
              // Still add the message even if we can't get the profile
              setMessages(prev => {
                const exists = prev.some(msg => msg.id === newMessage.id);
                if (exists) return prev;
                
                return [...prev, {
                  ...newMessage,
                  sender: undefined,
                }];
              });
            }
          };
          
          fetchSenderAndAddMessage();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const updatedMessage = payload.new as Message;
          
          setMessages(prev => prev.map(msg => 
            msg.id === updatedMessage.id 
              ? { ...msg, ...updatedMessage }
              : msg
          ));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, user?.id]);

  return {
    messages,
    loading,
    error,
    sendMessage,
    loadMoreMessages,
    refetch: fetchMessages,
  };
};