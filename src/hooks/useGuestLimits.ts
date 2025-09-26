import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface GuestLimits {
  dailyVoteLimit: number;
  votesUsedToday: number;
  votesRemaining: number;
  resetTime: string;
  canVote: boolean;
  isNearLimit: boolean;
}

export function useGuestLimits() {
  const { isGuest } = useAuth();
  const [limits, setLimits] = useState<GuestLimits | null>(null);
  const [loading, setLoading] = useState(false);

  const checkVoteLimits = async (deviceId: string): Promise<GuestLimits | null> => {
    if (!isGuest || !deviceId) return null;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .rpc('check_guest_daily_votes', { guest_device_id: deviceId });

      if (error) throw error;

      const result = data as any;
      const dailyLimit = result.daily_limit || 10;
      const votesUsed = result.votes_used || 0;
      const votesRemaining = result.votes_remaining || 0;

      const limits: GuestLimits = {
        dailyVoteLimit: dailyLimit,
        votesUsedToday: votesUsed,
        votesRemaining: votesRemaining,
        resetTime: getNextMidnight(),
        canVote: result.can_vote || false,
        isNearLimit: votesRemaining <= 2
      };

      setLimits(limits);
      return limits;
    } catch (error) {
      console.error('Error checking vote limits:', error);
      toast.error('Error verificando límites de votación');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const validateVoteAttempt = async (deviceId: string): Promise<boolean> => {
    const currentLimits = await checkVoteLimits(deviceId);
    
    if (!currentLimits) return false;
    
    if (!currentLimits.canVote) {
      if (currentLimits.votesUsedToday >= currentLimits.dailyVoteLimit) {
        toast.error(`Límite diario alcanzado (${currentLimits.dailyVoteLimit} votos). ¡Regístrate para votar sin límites!`, {
          duration: 4000,
          action: {
            label: 'Registrarse',
            onClick: () => {
              // This will be handled by the parent component
              window.dispatchEvent(new CustomEvent('guest-conversion-needed'));
            }
          }
        });
      } else {
        toast.error('No puedes votar en este momento');
      }
      return false;
    }

    // Show warning when near limit
    if (currentLimits.isNearLimit && currentLimits.votesRemaining > 0) {
      toast.warning(`Solo te quedan ${currentLimits.votesRemaining} votos hoy. ¡Regístrate para votar sin límites!`, {
        duration: 3000,
        action: {
          label: 'Registrarse',
          onClick: () => {
            window.dispatchEvent(new CustomEvent('guest-conversion-needed'));
          }
        }
      });
    }

    return true;
  };

  const getNextMidnight = (): string => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow.toISOString();
  };

  const getTimeUntilReset = (): string => {
    if (!limits) return '';
    
    const now = new Date();
    const reset = new Date(limits.resetTime);
    const diff = reset.getTime() - now.getTime();
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const getLimitStatusMessage = (): string => {
    if (!limits) return '';
    
    const { votesUsedToday, votesRemaining, dailyVoteLimit } = limits;
    
    if (votesRemaining === 0) {
      return `Has usado todos tus votos hoy (${dailyVoteLimit}). Resetea en ${getTimeUntilReset()}`;
    }
    
    if (votesUsedToday === 0) {
      return `Puedes votar ${dailyVoteLimit} veces hoy como invitado`;
    }
    
    return `${votesRemaining} votos restantes de ${dailyVoteLimit} (resetea en ${getTimeUntilReset()})`;
  };

  const refreshLimits = async () => {
    const deviceId = localStorage.getItem('guest_device_id');
    if (deviceId) {
      await checkVoteLimits(deviceId);
    }
  };

  useEffect(() => {
    if (isGuest) {
      const deviceId = localStorage.getItem('guest_device_id');
      if (deviceId) {
        checkVoteLimits(deviceId);
      }
    } else {
      setLimits(null);
    }
  }, [isGuest]);

  return {
    limits,
    loading,
    checkVoteLimits,
    validateVoteAttempt,
    getLimitStatusMessage,
    getTimeUntilReset,
    refreshLimits
  };
}