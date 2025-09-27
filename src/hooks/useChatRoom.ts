import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface ChatMessage {
  id: string;
  chat_room_id: string;
  user_id: string;
  content: string;
  message_type: string;
  reply_to_id?: string;
  is_edited: boolean;
  edited_at?: string;
  created_at: string;
  updated_at: string;
  profiles?: {
    username: string;
    display_name?: string;
    avatar_url?: string;
  };
}

interface ChatRoom {
  id: string;
  poll_id: string;
  name: string;
  description?: string;
  is_active: boolean;
  max_participants: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export const useChatRoom = (pollId: string) => {
  const [chatRoom, setChatRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  // Fetch chat room for poll
  const fetchChatRoom = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('chat_rooms')
        .select('*')
        .eq('poll_id', pollId)
        .eq('is_active', true)
        .single();

      if (error) throw error;
      setChatRoom(data);
      return data;
    } catch (error) {
      console.error('Error fetching chat room:', error);
      setError('Error loading chat room');
      return null;
    }
  }, [pollId]);

  // Fetch messages for chat room
  const fetchMessages = useCallback(async (roomId: string) => {
    try {
      const { data: messagesData, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('chat_room_id', roomId)
        .order('created_at', { ascending: true })
        .limit(50);

      if (error) throw error;

      // Fetch profile data separately
      const userIds = [...new Set(messagesData?.map(msg => msg.user_id) || [])];
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('user_id, username, display_name, avatar_url')
        .in('user_id', userIds);

      // Combine messages with profile data
      const messagesWithProfiles = messagesData?.map(message => ({
        ...message,
        profiles: profilesData?.find(profile => profile.user_id === message.user_id)
      })) || [];

      setMessages(messagesWithProfiles);
    } catch (error) {
      console.error('Error fetching messages:', error);
      setError('Error loading messages');
    }
  }, []);

  // Send message
  const sendMessage = useCallback(async (content: string, replyToId?: string) => {
    if (!user || !chatRoom || !content.trim()) return;

    try {
      const { error } = await supabase
        .from('chat_messages')
        .insert({
          chat_room_id: chatRoom.id,
          user_id: user.id,
          content: content.trim(),
          reply_to_id: replyToId || null
        });

      if (error) throw error;

      toast({
        title: 'Mensaje enviado',
        description: 'Tu mensaje ha sido enviado correctamente.',
      });
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: 'Error',
        description: 'No se pudo enviar el mensaje. Inténtalo de nuevo.',
        variant: 'destructive',
      });
    }
  }, [user, chatRoom, toast]);

  // Delete message (only own messages)
  const deleteMessage = useCallback(async (messageId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('chat_messages')
        .delete()
        .eq('id', messageId)
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: 'Mensaje eliminado',
        description: 'El mensaje ha sido eliminado correctamente.',
      });
    } catch (error) {
      console.error('Error deleting message:', error);
      toast({
        title: 'Error',
        description: 'No se pudo eliminar el mensaje.',
        variant: 'destructive',
      });
    }
  }, [user, toast]);

  // Initialize chat room and messages
  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      const room = await fetchChatRoom();
      if (room) {
        await fetchMessages(room.id);
      }
      setLoading(false);
    };

    initialize();
  }, [pollId, fetchChatRoom, fetchMessages]);

  // Set up real-time subscription
  useEffect(() => {
    if (!chatRoom) return;

    const channel = supabase
      .channel(`chat_room_${chatRoom.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `chat_room_id=eq.${chatRoom.id}`
        },
        async (payload) => {
          // Fetch the new message with profile data
          const { data: messageData } = await supabase
            .from('chat_messages')
            .select('*')
            .eq('id', payload.new.id)
            .single();

          if (messageData) {
            // Fetch profile data separately
            const { data: profileData } = await supabase
              .from('profiles')
              .select('user_id, username, display_name, avatar_url')
              .eq('user_id', messageData.user_id)
              .single();

            const messageWithProfile = {
              ...messageData,
              profiles: profileData
            };

            setMessages(prev => [...prev, messageWithProfile]);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'chat_messages',
          filter: `chat_room_id=eq.${chatRoom.id}`
        },
        (payload) => {
          setMessages(prev => prev.filter(msg => msg.id !== payload.old.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [chatRoom]);

  return {
    chatRoom,
    messages,
    loading,
    error,
    sendMessage,
    deleteMessage,
    refetch: fetchChatRoom
  };
};