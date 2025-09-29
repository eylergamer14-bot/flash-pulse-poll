import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface TypingIndicator {
  id: string;
  conversation_id: string;
  user_id: string;
  is_typing: boolean;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export const useTypingIndicator = (conversationId?: string) => {
  const [typingUsers, setTypingUsers] = useState<Record<string, TypingIndicator>>({});
  const [isTyping, setIsTyping] = useState(false);
  const { user } = useAuth();
  const stopTypingTimeout = useRef<NodeJS.Timeout | null>(null);
  const cleanupInterval = useRef<NodeJS.Timeout | null>(null);

  // Update typing status in database
  const updateTypingStatus = useCallback(async (typing: boolean) => {
    if (!user || !conversationId) return;

    try {
      if (typing) {
        // Insert or update typing indicator
        const { error } = await supabase
          .from('typing_indicators')
          .upsert({
            conversation_id: conversationId,
            user_id: user.id,
            is_typing: true,
            expires_at: new Date(Date.now() + 10000).toISOString(), // Expires in 10 seconds
          });

        if (error) {
          console.error('Error setting typing indicator:', error);
        }
      } else {
        // Remove typing indicator
        const { error } = await supabase
          .from('typing_indicators')
          .delete()
          .eq('conversation_id', conversationId)
          .eq('user_id', user.id);

        if (error) {
          console.error('Error removing typing indicator:', error);
        }
      }
    } catch (err) {
      console.error('Error in updateTypingStatus:', err);
    }
  }, [user, conversationId]);

  // Start typing
  const startTyping = useCallback(() => {
    if (isTyping) return;

    setIsTyping(true);
    updateTypingStatus(true);

    // Clear any existing timeout
    if (stopTypingTimeout.current) {
      clearTimeout(stopTypingTimeout.current);
    }

    // Auto-stop typing after 3 seconds of inactivity
    stopTypingTimeout.current = setTimeout(() => {
      stopTyping();
    }, 3000);
  }, [isTyping, updateTypingStatus]);

  // Stop typing
  const stopTyping = useCallback(() => {
    if (!isTyping) return;

    setIsTyping(false);
    updateTypingStatus(false);

    if (stopTypingTimeout.current) {
      clearTimeout(stopTypingTimeout.current);
      stopTypingTimeout.current = null;
    }
  }, [isTyping, updateTypingStatus]);

  // Handle typing activity (call this on keypress)
  const handleTypingActivity = useCallback(() => {
    startTyping();

    // Reset the stop typing timeout
    if (stopTypingTimeout.current) {
      clearTimeout(stopTypingTimeout.current);
    }

    stopTypingTimeout.current = setTimeout(() => {
      stopTyping();
    }, 3000);
  }, [startTyping, stopTyping]);

  // Get list of users currently typing (excluding current user)
  const getTypingUsers = useCallback((): TypingIndicator[] => {
    return Object.values(typingUsers).filter(
      indicator => 
        indicator.user_id !== user?.id &&
        indicator.is_typing &&
        new Date(indicator.expires_at) > new Date()
    );
  }, [typingUsers, user?.id]);

  // Check if any user is typing
  const isAnyoneTyping = useCallback((): boolean => {
    return getTypingUsers().length > 0;
  }, [getTypingUsers]);

  // Cleanup expired typing indicators
  const cleanupExpiredIndicators = useCallback(() => {
    const now = new Date();
    setTypingUsers(prev => {
      const updated = { ...prev };
      let hasChanges = false;

      Object.keys(updated).forEach(key => {
        if (new Date(updated[key].expires_at) <= now) {
          delete updated[key];
          hasChanges = true;
        }
      });

      return hasChanges ? updated : prev;
    });
  }, []);

  // Set up real-time subscriptions for typing indicators
  useEffect(() => {
    if (!conversationId || !user) return;

    const channel = supabase
      .channel(`typing-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'typing_indicators',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const indicator = payload.new as TypingIndicator;
          if (indicator && indicator.user_id !== user.id) {
            setTypingUsers(prev => ({
              ...prev,
              [indicator.user_id]: indicator
            }));
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'typing_indicators',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const indicator = payload.new as TypingIndicator;
          if (indicator && indicator.user_id !== user.id) {
            setTypingUsers(prev => ({
              ...prev,
              [indicator.user_id]: indicator
            }));
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'typing_indicators',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const indicator = payload.old as TypingIndicator;
          if (indicator && indicator.user_id !== user.id) {
            setTypingUsers(prev => {
              const updated = { ...prev };
              delete updated[indicator.user_id];
              return updated;
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, user]);

  // Set up cleanup interval
  useEffect(() => {
    cleanupInterval.current = setInterval(cleanupExpiredIndicators, 5000);

    return () => {
      if (cleanupInterval.current) {
        clearInterval(cleanupInterval.current);
      }
    };
  }, [cleanupExpiredIndicators]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (stopTypingTimeout.current) {
        clearTimeout(stopTypingTimeout.current);
      }
      if (cleanupInterval.current) {
        clearInterval(cleanupInterval.current);
      }
      
      // Stop typing when component unmounts
      if (isTyping) {
        updateTypingStatus(false);
      }
    };
  }, [isTyping, updateTypingStatus]);

  return {
    isTyping,
    startTyping,
    stopTyping,
    handleTypingActivity,
    getTypingUsers,
    isAnyoneTyping,
    typingUsers
  };
};