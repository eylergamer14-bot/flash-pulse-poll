import React, { createContext, useContext, ReactNode, useMemo } from 'react';
import { useUserPresence } from '@/hooks/useUserPresence';
import type { PresenceStatus, UserPresence } from '@/hooks/useUserPresence';

interface PresenceContextType {
  userPresences: Record<string, UserPresence>;
  loading: boolean;
  fetchPresences: (userIds: string[]) => Promise<void>;
  getPresenceStatus: (userId: string) => PresenceStatus;
  updatePresence: (status: PresenceStatus) => Promise<void>;
  goOnline: () => Promise<void>;
  goOffline: () => Promise<void>;
  resetAwayTimer: () => void;
}

const PresenceContext = createContext<PresenceContextType | undefined>(undefined);

export const PresenceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const presenceHook = useUserPresence();

  const contextValue = useMemo(() => presenceHook, [presenceHook]);

  return (
    <PresenceContext.Provider value={contextValue}>
      {children}
    </PresenceContext.Provider>
  );
};

export const usePresence = (): PresenceContextType => {
  const context = useContext(PresenceContext);
  if (!context) {
    throw new Error('usePresence must be used within PresenceProvider');
  }
  return context;
};
