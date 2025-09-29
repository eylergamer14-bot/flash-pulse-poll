import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { sendPushNotification } from '@/utils/pushNotifications';

export const useMessageNotifications = () => {
  const [pendingNotifications, setPendingNotifications] = useState<number>(0);
  const { user } = useAuth();

  useEffect(() => {  
    if (!user) return;

    // Listen for new messages in real-time
    const channel = supabase
      .channel('message-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `recipient_id=eq.${user.id}`,
        },
        async (payload) => {
          const newMessage = payload.new as any;
          
          // Don't notify if the message is from the current user
          if (newMessage.sender_id === user.id) return;

          // Get sender information
          const { data: senderProfile } = await supabase
            .from('profiles')
            .select('display_name, username')
            .eq('user_id', newMessage.sender_id)
            .single();

          const senderName = senderProfile?.display_name || senderProfile?.username || 'Usuario';

          // Send push notification
          try {
            await supabase.functions.invoke('send-message-notification', {
              body: {
                userId: user.id,
                message: newMessage.content,
                senderName: senderName,
              }
            });
          } catch (error) {
            console.error('Error sending message push notification:', error);
          }

          // Update pending notifications count
          setPendingNotifications(prev => prev + 1);

          // Also try to send browser notification if permission is granted
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(`💬 Nuevo mensaje de ${senderName}`, {
              body: newMessage.content.length > 100 
                ? newMessage.content.substring(0, 100) + '...' 
                : newMessage.content,
              icon: '/logo.png',
              tag: 'flashpolls-message',
              data: {
                type: 'message',
                sender_id: newMessage.sender_id,
              }
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const clearNotifications = () => {
    setPendingNotifications(0);
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return Notification.permission === 'granted';
  };

  return {
    pendingNotifications,
    clearNotifications,
    requestNotificationPermission,
  };
};