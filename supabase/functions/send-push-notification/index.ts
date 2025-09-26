import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PushNotificationPayload {
  title: string;
  body: string;
  data?: any;
  icon?: string;
  badge?: string;
  tag?: string;
  requireInteraction?: boolean;
  actions?: Array<{
    action: string;
    title: string;
    icon?: string;
  }>;
}

interface SendNotificationRequest {
  userId: string;
  notification: PushNotificationPayload;
}

// Map frontend notification types to database enum values
function mapNotificationType(frontendType?: string): string {
  const typeMap: Record<string, string> = {
    'poll_vote': 'vote',
    'poll_like': 'like', 
    'poll_comment': 'comment',
    'comment': 'comment',
    'global_poll': 'vote'
  };
  
  return typeMap[frontendType || ''] || 'vote';
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { userId, notification }: SendNotificationRequest = await req.json();

    if (!userId || !notification) {
      return new Response(
        JSON.stringify({ error: 'Missing userId or notification data' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Get all active push subscriptions for the user
    const { data: subscriptions, error: subscriptionsError } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true);

    if (subscriptionsError) {
      console.error('Error fetching subscriptions:', subscriptionsError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch subscriptions' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    if (!subscriptions || subscriptions.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No active subscriptions found',
          sent: 0 
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // VAPID keys (in production, these should be stored securely)
    const vapidPublicKey = 'BEl62iUYgUivxIkv69yViEuiBIa40HI80Y31l8XmrAGQ3g3U2-OvVb8AhCFhZ0VLz0FXW9xQrJ2G7Y4KJyKZlHY';
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY') || 'your-vapid-private-key';

    let successCount = 0;
    let failureCount = 0;

    // Send push notification to each subscription
    for (const subscription of subscriptions) {
      try {
        const pushSubscription = {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.p256dh_key,
            auth: subscription.auth_key,
          },
        };

        // Prepare the notification payload
        const payload = JSON.stringify({
          title: notification.title,
          body: notification.body,
          icon: notification.icon || '/logo.png',
          badge: notification.badge || '/logo.png',
          tag: notification.tag || 'flashpolls-notification',
          data: notification.data || {},
          requireInteraction: notification.requireInteraction || false,
          actions: notification.actions || [],
          timestamp: Date.now(),
        });

        // For this demo, we'll use a simple fetch approach
        // In production, you'd want to use a proper Web Push library
        const response = await fetch(subscription.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'TTL': '86400',
            'Urgency': 'normal',
            // Add VAPID headers here if using proper Web Push
          },
          body: payload,
        });

        if (response.ok) {
          successCount++;
          console.log(`Push notification sent successfully to ${subscription.endpoint}`);
        } else {
          failureCount++;
          console.error(`Failed to send push notification: ${response.status} ${response.statusText}`);
          
          // If subscription is invalid, mark as inactive
          if (response.status === 410 || response.status === 413) {
            await supabase
              .from('push_subscriptions')
              .update({ is_active: false })
              .eq('id', subscription.id);
          }
        }
      } catch (error) {
        failureCount++;
        console.error('Error sending push notification:', error);
      }
    }

    // Also create a notification record in the database
    const { error: notificationError } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        type: mapNotificationType(notification.data?.type),
        title: notification.title,
        message: notification.body,
        related_poll_id: notification.data?.poll_id || null,
        related_user_id: notification.data?.from_user_id || null,
      });

    if (notificationError) {
      console.error('Error creating notification record:', notificationError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        sent: successCount,
        failed: failureCount,
        total: subscriptions.length,
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Edge function error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});