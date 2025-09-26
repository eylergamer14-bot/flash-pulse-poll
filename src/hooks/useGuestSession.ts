import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';

interface GuestSession {
  deviceId: string;
  visitCount: number;
  firstVisit: string;
  lastActivity: string;
  preferences: {
    theme?: string;
    seenOnboarding: boolean;
    seenWelcome: boolean;
  };
}

const GUEST_SESSION_KEY = 'guest_session';

export function useGuestSession() {
  const { isGuest } = useAuth();
  const [guestSession, setGuestSession] = useState<GuestSession | null>(null);

  const generateDeviceId = () => {
    return `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const initializeGuestSession = () => {
    if (!isGuest) return null;

    const stored = localStorage.getItem(GUEST_SESSION_KEY);
    const now = new Date().toISOString();

    if (stored) {
      try {
        const session = JSON.parse(stored) as GuestSession;
        // Update visit count and last activity
        const updatedSession = {
          ...session,
          visitCount: session.visitCount + 1,
          lastActivity: now
        };
        localStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(updatedSession));
        return updatedSession;
      } catch (error) {
        console.error('Error parsing guest session:', error);
      }
    }

    // Create new guest session
    const newSession: GuestSession = {
      deviceId: generateDeviceId(),
      visitCount: 1,
      firstVisit: now,
      lastActivity: now,
      preferences: {
        seenOnboarding: false,
        seenWelcome: false
      }
    };

    localStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(newSession));
    return newSession;
  };

  const updateGuestSession = (updates: Partial<GuestSession>) => {
    if (!isGuest || !guestSession) return;

    const updatedSession = {
      ...guestSession,
      ...updates,
      lastActivity: new Date().toISOString()
    };

    setGuestSession(updatedSession);
    localStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(updatedSession));
  };

  const markOnboardingSeen = () => {
    updateGuestSession({
      preferences: {
        ...guestSession?.preferences,
        seenOnboarding: true
      }
    });
  };

  const markWelcomeSeen = () => {
    updateGuestSession({
      preferences: {
        ...guestSession?.preferences,
        seenWelcome: true
      }
    });
  };

  const clearGuestSession = () => {
    localStorage.removeItem(GUEST_SESSION_KEY);
    setGuestSession(null);
  };

  useEffect(() => {
    if (isGuest) {
      const session = initializeGuestSession();
      setGuestSession(session);
    } else {
      // Clear guest session when user logs in
      clearGuestSession();
    }
  }, [isGuest]);

  return {
    guestSession,
    updateGuestSession,
    markOnboardingSeen,
    markWelcomeSeen,
    clearGuestSession
  };
}