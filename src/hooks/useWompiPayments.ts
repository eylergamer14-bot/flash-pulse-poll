import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface WompiPaymentData {
  planId: string;
  billingCycle: 'monthly' | 'yearly';
  customerEmail: string;
}

export function useWompiPayments() {
  const { user } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);

  const createSubscription = async (paymentData: WompiPaymentData) => {
    if (!user) {
      throw new Error('User must be authenticated');
    }

    setIsProcessing(true);

    try {
      const response = await supabase.functions.invoke('wompi-payments', {
        body: {
          action: 'create_subscription',
          userId: user.id,
          ...paymentData,
        }
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      return response.data;
    } finally {
      setIsProcessing(false);
    }
  };

  const cancelSubscription = async (subscriptionId: string) => {
    if (!user) {
      throw new Error('User must be authenticated');
    }

    setIsProcessing(true);

    try {
      const response = await supabase.functions.invoke('wompi-payments', {
        body: {
          action: 'cancel_subscription',
          userId: user.id,
          subscriptionId,
        }
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      toast.success('Suscripción cancelada exitosamente');
      return response.data;
    } finally {
      setIsProcessing(false);
    }
  };

  const getPaymentMethods = async () => {
    if (!user) {
      throw new Error('User must be authenticated');
    }

    const response = await supabase.functions.invoke('wompi-payments', {
      body: {
        action: 'get_payment_methods',
        userId: user.id,
      }
    });

    if (response.error) {
      throw new Error(response.error.message);
    }

    return response.data.subscriptions;
  };

  return {
    createSubscription,
    cancelSubscription,
    getPaymentMethods,
    isProcessing,
  };
}