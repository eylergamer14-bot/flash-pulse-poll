import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Conversation {
  id: string;
  user1_id: string;
  user2_id: string;
  last_message_id?: string;
  last_message_at?: string;
  user1_unread_count: number;
  user2_unread_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  other_user?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url?: string;
  };
  last_message?: {
    id: string;
    content: string;
    sender_id: string;
    created_at: string;
  };
}

export const useConversations = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const fetchConversations = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .order('last_message_at', { ascending: false });

      if (error) throw error;

      // For each conversation, fetch the other user's profile and last message
      const conversationsWithUsers = await Promise.all(
        (data || []).map(async (conv) => {
          const otherUserId = conv.user1_id === user.id ? conv.user2_id : conv.user1_id;
          
          // Fetch other user's profile
          const { data: profile } = await supabase
            .from('profiles')
            .select('user_id, username, display_name, avatar_url')
            .eq('user_id', otherUserId)
            .single();

          // Fetch last message if exists
          let lastMessage = null;
          if (conv.last_message_id) {
            const { data: messageData } = await supabase
              .from('messages')
              .select('id, content, sender_id, created_at')
              .eq('id', conv.last_message_id)
              .single();
            
            lastMessage = messageData;
          }

          return {
            ...conv,
            other_user: profile ? {
              id: profile.user_id,
              username: profile.username,
              display_name: profile.display_name,
              avatar_url: profile.avatar_url,
            } : undefined,
            last_message: lastMessage,
          };
        })
      );

      setConversations(conversationsWithUsers);
    } catch (err) {
      console.error('Error fetching conversations:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch conversations');
    } finally {
      setLoading(false);
    }
  };

  const getUnreadCount = () => {
    if (!user) return 0;
    
    return conversations.reduce((total, conv) => {
      const unreadCount = conv.user1_id === user.id 
        ? conv.user1_unread_count 
        : conv.user2_unread_count;
      return total + unreadCount;
    }, 0);
  };

  const markAsRead = async (conversationId: string) => {
    try {
      await supabase.rpc('mark_conversation_as_read', {
        conversation_id: conversationId
      });

      // Update local state
      setConversations(prev => prev.map(conv => 
        conv.id === conversationId 
          ? {
              ...conv,
              user1_unread_count: conv.user1_id === user?.id ? 0 : conv.user1_unread_count,
              user2_unread_count: conv.user2_id === user?.id ? 0 : conv.user2_unread_count,
            }
          : conv
      ));
    } catch (err) {
      console.error('Error marking conversation as read:', err);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, [user]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('conversations-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
        },
        (payload) => {
          // Only listen to conversations where current user participates
          const conversation = payload.new || payload.old;
          if (conversation && 'user1_id' in conversation && 'user2_id' in conversation) {
            if (conversation.user1_id === user.id || conversation.user2_id === user.id) {
              fetchConversations();
            }
          }
        }
      )
      // Also listen to messages table to update conversation timestamps
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          const message = payload.new;
          // If this is a message from or to current user, refresh conversations
          if (message && 'sender_id' in message && 'recipient_id' in message) {
            if (message.sender_id === user.id || message.recipient_id === user.id) {
              fetchConversations();
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return {
    conversations,
    loading,
    error,
    refetch: fetchConversations,
    getUnreadCount,
    markAsRead,
  };
};