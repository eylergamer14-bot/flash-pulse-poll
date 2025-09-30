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

  // Return empty state immediately for guest users
  if (isGuest) {
    return {
      conversations: [],
      loading: false,
      error: null,
      refetch: async () => {},
      getUnreadCount: () => 0,
      markAsRead: async () => {}
    };
  }

  const fetchConversations = useRef(async () => {
    if (!user || fetchingRef.current) return;

    try {
      fetchingRef.current = true;
      setLoading(true);
      setError(null);
      
      // Get conversations where user participates
      const { data: conversationsData, error: conversationsError } = await supabase
        .from('conversations')
        .select('*')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .order('last_message_at', { ascending: false, nullsFirst: false });

      if (conversationsError) {
        console.error('Error fetching conversations:', conversationsError);
        throw conversationsError;
      }

      if (!conversationsData) {
        setConversations([]);
        return;
      }

      // Process each conversation
      const processedConversations = await Promise.all(
        conversationsData.map(async (conv) => {
          try {
            // Determine the other user ID
            const otherUserId = conv.user1_id === user.id ? conv.user2_id : conv.user1_id;
            
            // Fetch other user's profile with better error handling
            const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('user_id, username, display_name, avatar_url')
              .eq('user_id', otherUserId)
              .maybeSingle();

            if (profileError) {
              console.warn(`Error fetching profile for user ${otherUserId}:`, profileError);
            }

            // Fetch last message if exists
            let lastMessage = null;
            if (conv.last_message_id) {
              const { data: messageData, error: messageError } = await supabase
                .from('messages')
                .select('id, content, sender_id, created_at')
                .eq('id', conv.last_message_id)
                .maybeSingle();
              
              if (messageError) {
                console.warn(`Error fetching last message ${conv.last_message_id}:`, messageError);
              } else {
                lastMessage = messageData;
              }
            }

            // Build conversation object with fallback values
            return {
              id: conv.id,
              user1_id: conv.user1_id,
              user2_id: conv.user2_id,
              last_message_id: conv.last_message_id,
              last_message_at: conv.last_message_at,
              user1_unread_count: conv.user1_unread_count || 0,
              user2_unread_count: conv.user2_unread_count || 0,
              is_active: conv.is_active,
              created_at: conv.created_at,
              updated_at: conv.updated_at,
              other_user: {
                id: otherUserId,
                username: profile?.username || 'Usuario',
                display_name: profile?.display_name || profile?.username || 'Usuario',
                avatar_url: profile?.avatar_url || null,
              },
              last_message: lastMessage,
            };
          } catch (convError) {
            console.error(`Error processing conversation ${conv.id}:`, convError);
            // Return conversation with minimal data to avoid breaking the entire list
            const otherUserId = conv.user1_id === user.id ? conv.user2_id : conv.user1_id;
            return {
              id: conv.id,
              user1_id: conv.user1_id,
              user2_id: conv.user2_id,
              last_message_id: conv.last_message_id,
              last_message_at: conv.last_message_at,
              user1_unread_count: conv.user1_unread_count || 0,
              user2_unread_count: conv.user2_unread_count || 0,
              is_active: conv.is_active,
              created_at: conv.created_at,
              updated_at: conv.updated_at,
              other_user: {
                id: otherUserId,
                username: 'Usuario',
                display_name: 'Usuario',
                avatar_url: null,
              },
              last_message: null,
            };
          }
        })
      );

      setConversations(processedConversations);
    } catch (err) {
      console.error('Error fetching conversations:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch conversations');
      setConversations([]); // Set empty array to stop loading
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
    if (user) {
      fetchConversations();
    }
  }, [user?.id]);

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
  }, [user?.id]);

  return {
    conversations,
    loading,
    error,
    refetch: fetchConversations,
    getUnreadCount,
    markAsRead,
  };
};