import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

// Simple debounce utility
const debounce = (func: Function, wait: number) => {
  let timeout: NodeJS.Timeout;
  return function executedFunction(...args: any[]) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

export type PresenceStatus = 'online' | 'away' | 'offline';

export interface UserPresence {
  user_id: string;
  status: PresenceStatus;
  last_seen_at: string;
  updated_at: string;
}

export const useUserPresence = () => {
  const [userPresences, setUserPresences] = useState<Record<string, UserPresence>>({});
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const heartbeatInterval = useRef<NodeJS.Timeout | null>(null);
  const awayTimeout = useRef<NodeJS.Timeout | null>(null);

  // Update user's own presence status
  const updatePresence = useCallback(async (status: PresenceStatus) => {
    if (!user) {
      console.log('❌ No user found, cannot update presence');
      return;
    }

    try {
      console.log(`🔄 Updating presence to: ${status} for user ${user.id}`);
      const { error } = await supabase.rpc('update_user_presence', {
        target_user_id: user.id,
        new_status: status
      });

      if (error) {
        console.error('❌ Error updating presence:', error);
      } else {
        console.log(`✅ Presence updated to: ${status}`);
      }
    } catch (err) {
      console.error('💥 Error in updatePresence:', err);
    }
  }, [user]);

  // Set user as online and start heartbeat
  const goOnline = useCallback(async () => {
    console.log('🟢 Going online...');
    await updatePresence('online');
    
    // Clear any existing intervals/timeouts
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
    }
    if (awayTimeout.current) {
      clearTimeout(awayTimeout.current);
    }

    // Send heartbeat every 15 seconds (más frecuente)
    heartbeatInterval.current = setInterval(() => {
      console.log('💗 Sending heartbeat...');
      updatePresence('online');
    }, 15000);

    // Set away after 3 minutes of inactivity (más corto)
    awayTimeout.current = setTimeout(() => {
      console.log('🟡 Setting away due to inactivity...');
      updatePresence('away');
    }, 3 * 60 * 1000);
  }, [updatePresence]);

  // Set user as offline
  const goOffline = useCallback(async () => {
    await updatePresence('offline');
    
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
      heartbeatInterval.current = null;
    }
    if (awayTimeout.current) {
      clearTimeout(awayTimeout.current);
      awayTimeout.current = null;
    }
  }, [updatePresence]);

  // Reset away timer (call this on user activity)
  const resetAwayTimer = useCallback(() => {
    if (awayTimeout.current) {
      clearTimeout(awayTimeout.current);
    }
    
    console.log('🔄 Resetting away timer due to user activity...');
    // Reset to online if currently away
    updatePresence('online');
    
    // Set new away timer (3 minutos)
    awayTimeout.current = setTimeout(() => {
      console.log('🟡 Setting away due to inactivity after reset...');
      updatePresence('away');
    }, 3 * 60 * 1000);
  }, [updatePresence]);

  // Debounced fetch function to avoid multiple calls
  const debouncedFetchPresences = useCallback(
    debounce(async (userIds: string[]) => {
      if (userIds.length === 0) {
        console.log('📭 No user IDs to fetch presences for');
        return;
      }

      console.log('🔄 Fetching presences for users:', userIds);
      setLoading(true);

      try {
        const { data, error } = await supabase
          .from('user_presence')
          .select('*')
          .in('user_id', userIds);

        if (error) {
          console.error('❌ Error fetching presences:', error);
          return;
        }

        console.log('✅ Fetched presences raw data:', data);

        const presenceMap: Record<string, UserPresence> = {};
        (data || []).forEach((presence) => {
          presenceMap[presence.user_id] = {
            ...presence,
            status: presence.status as PresenceStatus
          };
          
          // Enhanced debugging for each user
          const lastSeen = new Date(presence.last_seen_at);
          const now = new Date();
          const minutesSinceLastSeen = (now.getTime() - lastSeen.getTime()) / (1000 * 60);
          
          console.log(`📊 User ${presence.user_id} presence details:`, {
            dbStatus: presence.status,
            lastSeenAt: presence.last_seen_at,
            lastSeenDate: lastSeen.toISOString(),
            currentTime: now.toISOString(),
            minutesSinceLastSeen: minutesSinceLastSeen.toFixed(2),
            shouldShowOnline: presence.status === 'online' && minutesSinceLastSeen <= 3
          });
        });

        setUserPresences(prev => {
          const updated = { ...prev, ...presenceMap };
          console.log('🔄 Updated presences state:', updated);
          return updated;
        });
      } catch (err) {
        console.error('💥 Error in fetchPresences:', err);
      } finally {
        setLoading(false);
      }
    }, 500), // 500ms debounce
    []
  );

  // Get presence for specific users
  const fetchPresences = useCallback(async (userIds: string[]) => {
    debouncedFetchPresences(userIds);
  }, [debouncedFetchPresences]);

  // Get presence status for a specific user
  const getPresenceStatus = useCallback((userId: string): PresenceStatus => {
    const presence = userPresences[userId];
    
    if (!presence) {
      console.log(`❌ No presence data for user ${userId}`);
      return 'offline';
    }

    const lastSeen = new Date(presence.last_seen_at);
    const now = new Date();
    const minutesSinceLastSeen = (now.getTime() - lastSeen.getTime()) / (1000 * 60);
    
    console.log(`🔍 Status check for user ${userId}:`, {
      dbStatus: presence.status,
      lastSeenAt: presence.last_seen_at,
      lastSeenISO: lastSeen.toISOString(),
      currentISO: now.toISOString(),
      minutesSinceLastSeen: minutesSinceLastSeen.toFixed(2),
      isRecentlyActive: minutesSinceLastSeen <= 3,
      finalStatus: presence.status === 'online' && minutesSinceLastSeen <= 3 ? 'online' : 
                  minutesSinceLastSeen <= 10 ? 'away' : 'offline'
    });

    // If marked as online and recently active (within 3 minutes), show online
    if (presence.status === 'online' && minutesSinceLastSeen <= 3) {
      return 'online';
    }
    
    // If recently active (within 10 minutes) but not online, show away
    if (minutesSinceLastSeen <= 10) {
      return 'away';
    }
    
    // Otherwise offline
    return 'offline';
  }, [userPresences]);

  // Set up real-time subscriptions for presence updates
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('user-presence')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_presence',
        },
        (payload) => {
          const presence = payload.new as any;
          if (presence) {
            setUserPresences(prev => ({
              ...prev,
              [presence.user_id]: {
                ...presence,
                status: presence.status as PresenceStatus
              }
            }));
          }

          // Handle deletions
          if (payload.eventType === 'DELETE' && payload.old) {
            const oldPresence = payload.old as UserPresence;
            setUserPresences(prev => {
              const updated = { ...prev };
              delete updated[oldPresence.user_id];
              return updated;
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Set up activity listeners
  useEffect(() => {
    if (!user) return;

    const handleActivity = () => {
      resetAwayTimer();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        console.log('📱 Tab hidden, setting away...');
        updatePresence('away');
      } else {
        console.log('👀 Tab visible, going online...');
        goOnline();
      }
    };

    const handleBeforeUnload = () => {
      console.log('🚪 Page unloading, setting offline...');
      // Simplified offline handling - remove problematic sendBeacon
      updatePresence('offline');
    };

    // Activity events
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    events.forEach(event => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    // Visibility change
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Page unload
    window.addEventListener('beforeunload', handleBeforeUnload);

    // Go online when component mounts
    goOnline();

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleActivity);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      
      // Clean up intervals/timeouts
      if (heartbeatInterval.current) {
        clearInterval(heartbeatInterval.current);
      }
      if (awayTimeout.current) {
        clearTimeout(awayTimeout.current);
      }
    };
  }, [user, goOnline, updatePresence, resetAwayTimer]);

  return {
    userPresences,
    loading,
    fetchPresences,
    getPresenceStatus,
    updatePresence,
    goOnline,
    goOffline,
    resetAwayTimer
  };
};