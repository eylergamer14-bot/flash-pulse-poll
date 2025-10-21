import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, ...data } = await req.json();

    switch (action) {
      case 'create_payment_source':
        return await createPaymentSource(supabase, data);
      case 'create_subscription':
        return await createSubscription(supabase, data);
      case 'process_webhook':
        return await processWebhook(supabase, data);
      case 'cancel_subscription':
        return await cancelSubscription(supabase, data);
      case 'get_payment_methods':
        return await getPaymentMethods(supabase, data);
      default:
        throw new Error('Invalid action');
    }
  } catch (error) {
    console.error('Wompi payment error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }),
      { 
        status: 400, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

// Create payment source for subscription
async function createPaymentSource(supabase: any, data: any) {
  const { userId, planId, billingCycle = 'monthly' } = data;
  
  // Get plan details
  const { data: plan, error: planError } = await supabase
    .from('subscription_plans')
    .select('*')
    .eq('id', planId)
    .single();

  if (planError || !plan) {
    throw new Error('Plan not found');
  }

  const amount = billingCycle === 'yearly' ? plan.price_yearly_usd : plan.price_monthly_usd;
  const amountInCents = Math.round(amount * 100);

  // Create Wompi payment source
  const wompiResponse = await fetch('https://production.wompi.co/v1/payment_sources', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('WOMPI_PRIVATE_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'CARD',
      token: data.cardToken,
      customer_email: data.customerEmail,
      acceptance_token: data.acceptanceToken,
    }),
  });

  const paymentSource = await wompiResponse.json();

  if (!wompiResponse.ok) {
    throw new Error(paymentSource.error?.reason || 'Failed to create payment source');
  }

  // Create recurring payment
  const subscriptionResponse = await fetch('https://production.wompi.co/v1/transactions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('WOMPI_PRIVATE_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount_in_cents: amountInCents,
      currency: 'USD',
      customer_email: data.customerEmail,
      payment_method: {
        type: 'CARD',
        payment_source_id: paymentSource.data.id,
      },
      reference: `subscription-${userId}-${planId}-${Date.now()}`,
      redirect_url: `${Deno.env.get('SITE_URL')}/subscription/success`,
    }),
  });

  const transaction = await subscriptionResponse.json();

  if (!subscriptionResponse.ok) {
    throw new Error(transaction.error?.reason || 'Failed to create subscription');
  }

  // Store subscription in database
  const expiresAt = new Date();
  if (billingCycle === 'yearly') {
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);
  } else {
    expiresAt.setMonth(expiresAt.getMonth() + 1);
  }

  const { error: subError } = await supabase
    .from('user_subscriptions')
    .insert({
      user_id: userId,
      plan_id: planId,
      status: 'pending',
      payment_provider: 'wompi',
      wompi_subscription_id: transaction.data.id,
      billing_cycle: billingCycle,
      amount_usd: amount,
      expires_at: expiresAt.toISOString(),
      next_billing_date: expiresAt.toISOString(),
    });

  if (subError) {
    console.error('Database error:', subError);
  }

  return new Response(
    JSON.stringify({
      success: true,
      transaction: transaction.data,
      payment_url: transaction.data.payment_link_url,
    }),
    { 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    }
  );
}

// Create one-time subscription payment
async function createSubscription(supabase: any, data: any) {
  const { userId, planId, billingCycle = 'monthly', customerEmail } = data;
  
  // Get plan details
  const { data: plan, error: planError } = await supabase
    .from('subscription_plans')
    .select('*')
    .eq('id', planId)
    .single();

  if (planError || !plan) {
    throw new Error('Plan not found');
  }

  const amount = billingCycle === 'yearly' ? plan.price_yearly_usd : plan.price_monthly_usd;
  const amountInCents = Math.round(amount * 100);

  // Create Wompi transaction
  const wompiResponse = await fetch('https://production.wompi.co/v1/transactions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${Deno.env.get('WOMPI_PRIVATE_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount_in_cents: amountInCents,
      currency: 'USD',
      customer_email: customerEmail,
      reference: `sub-${userId}-${planId}-${Date.now()}`,
      redirect_url: `${Deno.env.get('SITE_URL')}/subscription/success`,
    }),
  });

  const transaction = await wompiResponse.json();

  if (!wompiResponse.ok) {
    throw new Error(transaction.error?.reason || 'Failed to create transaction');
  }

  return new Response(
    JSON.stringify({
      success: true,
      transaction: transaction.data,
      payment_url: transaction.data.payment_link_url,
    }),
    { 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    }
  );
}

// Process Wompi webhooks
async function processWebhook(supabase: any, data: any) {
  const { event, signature } = data;
  
  // Verify webhook signature
  const expectedSignature = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify(event) + Deno.env.get('WOMPI_EVENTS_SECRET'))
  );
  
  const expectedArray = new Uint8Array(expectedSignature);
  const receivedSignature = new Uint8Array(
    signature.match(/.{1,2}/g).map((byte: string) => parseInt(byte, 16))
  );

  // Compare signatures using timing-safe comparison
  if (!crypto.timingSafeEqual(expectedArray, receivedSignature)) {
    console.error('Invalid webhook signature - potential attack attempt');
    return new Response(
      JSON.stringify({ error: 'Invalid signature' }),
      { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Log successful webhook validation
  console.log('Webhook signature validated successfully:', event.event);

  // Process different event types
  switch (event.event) {
    case 'transaction.updated':
      await handleTransactionUpdate(supabase, event.data);
      break;
    case 'payment_source.created':
      await handlePaymentSourceCreated(supabase, event.data);
      break;
    default:
      console.log('Unhandled webhook event:', event.event);
  }

  return new Response(
    JSON.stringify({ success: true }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleTransactionUpdate(supabase: any, transaction: any) {
  const reference = transaction.reference;
  
  if (!reference.startsWith('sub-')) {
    return;
  }

  const status = transaction.status === 'APPROVED' ? 'active' : 
                transaction.status === 'DECLINED' ? 'cancelled' : 'pending';

  // Update subscription status
  const { error } = await supabase
    .from('user_subscriptions')
    .update({ 
      status,
      updated_at: new Date().toISOString()
    })
    .eq('wompi_subscription_id', transaction.id);

  if (error) {
    console.error('Error updating subscription:', error);
  }

  // Log transaction
  await supabase
    .from('system_logs')
    .insert({
      log_level: 'info',
      source: 'wompi_webhook',
      message: `Subscription ${status}: ${transaction.id}`,
      details: { transaction, reference }
    });
}

async function handlePaymentSourceCreated(supabase: any, paymentSource: any) {
  console.log('Payment source created:', paymentSource.id);
}

// Cancel subscription
async function cancelSubscription(supabase: any, data: any) {
  const { userId, subscriptionId } = data;

  // Update subscription status
  const { error } = await supabase
    .from('user_subscriptions')
    .update({ 
      status: 'cancelled',
      updated_at: new Date().toISOString()
    })
    .eq('id', subscriptionId)
    .eq('user_id', userId);

  if (error) {
    throw new Error('Failed to cancel subscription');
  }

  return new Response(
    JSON.stringify({ success: true }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// Get user payment methods
async function getPaymentMethods(supabase: any, data: any) {
  const { userId } = data;

  const { data: subscriptions, error } = await supabase
    .from('user_subscriptions')
    .select('*, subscription_plans(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error('Failed to get payment methods');
  }

  return new Response(
    JSON.stringify({ success: true, subscriptions }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}