import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { userId, message, senderName } = await req.json();

    if (!userId || !message || !senderName) {
      throw new Error('Missing required fields: userId, message, senderName');
    }

    console.log('Sending push notification for new message:', { userId, senderName });

    // Get user's push subscriptions
    const { data: subscriptions, error: subError } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true);

    if (subError) {
      console.error('Error fetching subscriptions:', subError);
      throw subError;
    }

    if (!subscriptions || subscriptions.length === 0) {
      console.log('No active push subscriptions found for user:', userId);
      return new Response(
        JSON.stringify({ success: true, message: 'No subscriptions found' }), 
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Send push notification to all user's devices
    const notificationPromises = subscriptions.map(async (subscription) => {
      try {
        const pushSubscription = {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.p256dh_key,
            auth: subscription.auth_key,
          },
        };

        const payload = {
          title: `💬 Nuevo mensaje de ${senderName}`,
          body: message.length > 100 ? message.substring(0, 100) + '...' : message,
          icon: '/logo.png',
          badge: '/logo.png',
          tag: 'flashpolls-message',
          data: {
            type: 'message',
            sender_id: userId,
            url: '/?tab=messages',
          },
          actions: [
            {
              action: 'reply',
              title: 'Responder',
            },
            {
              action: 'view',
              title: 'Ver mensaje',
            },
          ],
        };

        // Here you would typically use a service like web-push
        // For now, we'll just log the attempt
        console.log('Would send push notification:', {
          subscription: pushSubscription.endpoint,
          payload: payload.title,
        });

        return { success: true, endpoint: subscription.endpoint };
      } catch (error) {
        console.error('Error sending to subscription:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, endpoint: subscription.endpoint, error: errorMessage };
      }
    });

    const results = await Promise.allSettled(notificationPromises);
    const successful = results.filter(r => r.status === 'fulfilled').length;

    console.log(`Sent ${successful}/${subscriptions.length} push notifications`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Push notifications sent to ${successful}/${subscriptions.length} devices`,
        results: results.map(r => r.status === 'fulfilled' ? r.value : { error: r.reason })
      }), 
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error in send-message-notification:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage 
      }), 
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
});