import { supabase } from '@/integrations/supabase/client';

interface SendPushNotificationParams {
  userId: string;
  title: string;
  body: string;
  data?: {
    type?: string;
    poll_id?: string;
    from_user_id?: string;
    url?: string;
    [key: string]: any;
  };
}

export const sendPushNotification = async ({
  userId,
  title,
  body,
  data = {}
}: SendPushNotificationParams) => {
  try {
    const { data: result, error } = await supabase.functions.invoke('send-push-notification', {
      body: {
        userId,
        notification: {
          title,
          body,
          data,
          icon: '/logo.png',
          badge: '/logo.png',
          tag: `flashpolls-${data.type || 'notification'}`,
          requireInteraction: false
        }
      }
    });

    if (error) {
      console.error('Error sending push notification:', error);
      return false;
    }

    console.log('Push notification sent:', result);
    return true;
  } catch (error) {
    console.error('Error calling push notification function:', error);
    return false;
  }
};

// Helper functions for specific notification types
export const notifyPollVote = async (pollId: string, pollTitle: string, voterUserId: string, pollOwnerUserId: string) => {
  if (voterUserId === pollOwnerUserId) return; // Don't notify self

  return sendPushNotification({
    userId: pollOwnerUserId,
    title: '¡Nuevo voto en tu encuesta!',
    body: `Alguien votó en "${pollTitle}"`,
    data: {
      type: 'poll_vote',
      poll_id: pollId,
      from_user_id: voterUserId,
      url: `/poll/${pollId}`
    }
  });
};

export const notifyPollLike = async (pollId: string, pollTitle: string, likerUserId: string, pollOwnerUserId: string) => {
  if (likerUserId === pollOwnerUserId) return; // Don't notify self

  return sendPushNotification({
    userId: pollOwnerUserId,
    title: '¡Te dieron like!',
    body: `A alguien le gustó tu encuesta "${pollTitle}"`,
    data: {
      type: 'poll_like',
      poll_id: pollId,
      from_user_id: likerUserId,
      url: `/poll/${pollId}`
    }
  });
};

export const notifyPollComment = async (pollId: string, pollTitle: string, commenterUserId: string, pollOwnerUserId: string, commentText: string) => {
  if (commenterUserId === pollOwnerUserId) return; // Don't notify self

  return sendPushNotification({
    userId: pollOwnerUserId,
    title: '¡Nuevo comentario!',
    body: `"${commentText.substring(0, 50)}${commentText.length > 50 ? '...' : ''}"`,
    data: {
      type: 'comment',
      poll_id: pollId,
      from_user_id: commenterUserId,
      url: `/poll/${pollId}#comment`
    }
  });
};

export const notifyGlobalPollDaily = async (userIds: string[], pollTitle: string, pollId: string) => {
  const promises = userIds.map(userId =>
    sendPushNotification({
      userId,
      title: '🌍 Nueva encuesta global del día',
      body: pollTitle,
      data: {
        type: 'global_poll',
        poll_id: pollId,
        url: `/poll/${pollId}`
      }
    })
  );

  const results = await Promise.allSettled(promises);
  const successful = results.filter(r => r.status === 'fulfilled').length;
  
  console.log(`Global poll notifications sent: ${successful}/${userIds.length}`);
  return successful;
};