import { useState, useEffect, useCallback, useRef } from 'react';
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
  const { user, isGuest } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchingRef = useRef(false);

  const fetchConversations = useRef(async () => {
    // Skip fetching for guest users
    if (isGuest || !user || fetchingRef.current) return;
    if (!user || fetchingRef.current) return;

    fetchingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const { data: conversationsData, error: conversationsError } = await supabase
        .from('conversations')
        .select(`
          id,
          user1_id,
          user2_id,
          last_message_id,
          created_at,
          updated_at,
          unread_count_user1,
          unread_count_user2,
          user1:profiles!conversations_user1_id_fkey(
            id,
            username,
            full_name,
            avatar_url
          ),
          user2:profiles!conversations_user2_id_fkey(
            id,
            username,
            full_name,
            avatar_url
          ),
          last_message:messages!conversations_last_message_id_fkey(
            id,
            content,
            created_at,
            sender_id,
            message_type
          )
        `)
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .order('updated_at', { ascending: false });

      if (conversationsError) {
        console.error('Error fetching conversations:', conversationsError);
        setError(conversationsError.message);
        return;
      }

      const typedConversations = conversationsData?.map((conv: any) => {
        const isUser1 = conv.user1_id === user.id;
        const otherUser = isUser1 ? conv.user2 : conv.user1;

        return {
          id: conv.id,
          user1_id: conv.user1_id,
          user2_id: conv.user2_id,
          last_message_id: conv.last_message_id,
          created_at: conv.created_at,
          updated_at: conv.updated_at,
          user1_unread_count: conv.unread_count_user1 || 0,
          user2_unread_count: conv.unread_count_user2 || 0,
          is_active: true,
          other_user: otherUser,
          last_message: conv.last_message,
        } as Conversation;
      }) || [];

      setConversations(typedConversations);
    } catch (err: any) {
      console.error('Error in fetchConversations:', err);
      setError(err.message || 'Failed to fetch conversations');
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }).current;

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
    if (user && !isGuest) {
      fetchConversations();
    }
  }, [user?.id, isGuest]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user || isGuest) return;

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
          const conversation = payload.new || payload.old;
          if (conversation && 'user1_id' in conversation && 'user2_id' in conversation) {
            if (conversation.user1_id === user.id || conversation.user2_id === user.id) {
              if (payload.eventType === 'DELETE' && 'id' in conversation) {
                setConversations(prev => prev.filter(conv => conv.id !== (conversation as any).id));
              } else if (payload.eventType === 'INSERT' && 'id' in conversation) {
                // Only refetch for new conversations to get full data
                const conversationId = (conversation as any).id;
                setConversations(prev => {
                  const exists = prev.some(conv => conv.id === conversationId);
                  if (!exists && !fetchingRef.current) {
                    fetchConversations();
                  }
                  return prev;
                });
              } else if (payload.eventType === 'UPDATE' && 'id' in conversation) {
                const updatedConv = conversation as Partial<Conversation>;
                setConversations(prev => prev.map(conv => 
                  conv.id === updatedConv.id ? { ...conv, ...updatedConv } : conv
                ));
              }
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          const message = payload.new;
          if (message && 'sender_id' in message && 'recipient_id' in message && 'conversation_id' in message) {
            if (message.sender_id === user.id || message.recipient_id === user.id) {
              setConversations(prev => prev.map(conv => {
                if (conv.id === (message as any).conversation_id) {
                  const updatedConv = { 
                    ...conv, 
                    last_message_at: (message as any).created_at,
                    last_message: {
                      id: (message as any).id,
                      content: (message as any).content,
                      sender_id: (message as any).sender_id,
                      created_at: (message as any).created_at,
                    }
                  };
                  
                  if ((message as any).sender_id !== user.id) {
                    if (conv.user1_id === user.id) {
                      updatedConv.user1_unread_count = (conv.user1_unread_count || 0) + 1;
                    } else {
                      updatedConv.user2_unread_count = (conv.user2_unread_count || 0) + 1;
                    }
                  }
                  
                  return updatedConv;
                }
                return conv;
              }));
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, isGuest]);

  return {
    conversations,
    loading,
    error,
    refetch: fetchConversations,
    getUnreadCount,
    markAsRead,
  };
};