import { useState, useEffect } from 'react';
import { useConversations } from './useConversations';
import { useAuth } from '@/contexts/AuthContext';

export const useUnreadMessages = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const { conversations, loading } = useConversations();
  const { user } = useAuth();

  useEffect(() => {
    if (!user || loading || !conversations) {
      setUnreadCount(0);
      return;
    }

    const total = conversations.reduce((sum, conversation) => {
      // Get unread count for current user
      const userUnreadCount = conversation.user1_id === user.id 
        ? conversation.user1_unread_count 
        : conversation.user2_unread_count;
      
      return sum + (userUnreadCount || 0);
    }, 0);

    setUnreadCount(total);
  }, [conversations, user, loading]);

  return {
    unreadCount,
    loading
  };
};