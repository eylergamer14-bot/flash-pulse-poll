import { useState, useEffect } from 'react';
import { useSubscription } from './useSubscription';
import { useAuth } from '@/contexts/AuthContext';

export interface ProVerificationStatus {
  isProVerified: boolean;
  isPro: boolean;
  isVerified: boolean;
  verificationText: string;
  verificationBadgeVariant: 'default' | 'secondary';
}

export function useProVerification() {
  const { user, profile } = useAuth();
  const { isPro, currentPlan } = useSubscription();
  const [status, setStatus] = useState<ProVerificationStatus>({
    isProVerified: false,
    isPro: false,
    isVerified: false,
    verificationText: '',
    verificationBadgeVariant: 'secondary'
  });

  useEffect(() => {
    if (!profile) {
      setStatus({
        isProVerified: false,
        isPro: false,
        isVerified: false,
        verificationText: '',
        verificationBadgeVariant: 'secondary'
      });
      return;
    }

    // Check if user is Pro and verified
    const isProVerified = isPro && profile.is_verified;
    
    // Determine verification text and style
    let verificationText = '';
    let verificationBadgeVariant: 'default' | 'secondary' = 'secondary';
    
    if (isProVerified) {
      verificationText = 'Pro';
      verificationBadgeVariant = 'default'; // Use primary styling for Pro badge
    } else if (profile.is_verified && profile.is_admin) {
      verificationText = 'Verificado';
      verificationBadgeVariant = 'secondary'; // Keep admin manual verifications with secondary styling
    }

    setStatus({
      isProVerified,
      isPro,
      isVerified: profile.is_verified,
      verificationText,
      verificationBadgeVariant
    });
  }, [profile, isPro, currentPlan]);

  return status;
}