import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

const HEARTBEAT_INTERVAL = 30000; // 30 seconds (reduced frequency)
const AWAY_TIMEOUT = 300000; // 5 minutes
  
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
  const cachedUserIds = useRef<Set<string>>(new Set());
  const lastFetchTime = useRef<number>(0);
  const CACHE_DURATION = 60000; // 1 minuto

  const updatePresence = useCallback(async (status: PresenceStatus) => {
    if (!user) return;

    try {
      // Only log in development
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔄 Updating presence to: ${status} for user ${user.id}`);
      }
      
      const { error } = await supabase.rpc('update_user_presence', {
        target_user_id: user.id,
        new_status: status
      });

      if (error) {
        console.error('❌ Error updating presence:', error);
      } else if (process.env.NODE_ENV === 'development') {
        console.log(`✅ Presence updated to: ${status}`);
      }
    } catch (err) {
      console.error('💥 Error in updatePresence:', err);
    }
  }, [user]);

  const goOnline = useCallback(async () => {
    if (process.env.NODE_ENV === 'development') {
      console.log('🟢 Going online...');
    }
    await updatePresence('online');
    
    // Clear any existing intervals/timeouts
    if (heartbeatInterval.current) {
      clearInterval(heartbeatInterval.current);
    }
    if (awayTimeout.current) {
      clearTimeout(awayTimeout.current);
    }

    // Send heartbeat with reduced frequency
    heartbeatInterval.current = setInterval(() => {
      if (process.env.NODE_ENV === 'development') {
        console.log('💗 Sending heartbeat...');
      }
      updatePresence('online');
    }, HEARTBEAT_INTERVAL);

    // Set away after 5 minutes of inactivity
    awayTimeout.current = setTimeout(() => {
      if (process.env.NODE_ENV === 'development') {
        console.log('🟡 Setting away due to inactivity...');
      }
      updatePresence('away');
    }, AWAY_TIMEOUT);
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

  const resetAwayTimer = useCallback(() => {
    if (awayTimeout.current) {
      clearTimeout(awayTimeout.current);
    }
    
    // Only log in development and reset presence less frequently
    if (process.env.NODE_ENV === 'development') {
      console.log('🔄 Resetting away timer due to user activity...');
    }
    updatePresence('online');
    
    // Set new away timer
    awayTimeout.current = setTimeout(() => {
      if (process.env.NODE_ENV === 'development') {
        console.log('🟡 Setting away due to inactivity after reset...');
      }
      updatePresence('away');
    }, AWAY_TIMEOUT);
  }, [updatePresence]);

  const debouncedFetchPresences = useCallback(
    debounce(async (userIds: string[]) => {
      if (userIds.length === 0) return;

      try {
        const { data, error } = await supabase
          .from('user_presence')
          .select('*')
          .in('user_id', userIds);

        if (error) {
          console.error('Error fetching presences:', error);
          return;
        }

        const presenceMap: Record<string, UserPresence> = {};
        (data || []).forEach((presence) => {
          presenceMap[presence.user_id] = {
            ...presence,
            status: presence.status as PresenceStatus
          };
        });

        setUserPresences(prev => ({ ...prev, ...presenceMap }));
      } catch (err) {
        console.error('Error in fetchPresences:', err);
      } finally {
        setLoading(false);
      }
    }, 2000), // Increased debounce to 2 seconds
    []
  );

  // Get presence for specific users (with caching)
  const fetchPresences = useCallback(async (userIds: string[]) => {
    if (userIds.length === 0) return;
    
    const now = Date.now();
    
    // Filter userIds that are not cached or cache expired
    const uncachedIds = userIds.filter(id => {
      if (!cachedUserIds.current.has(id)) return true;
      if (now - lastFetchTime.current > CACHE_DURATION) return true;
      return false;
    });
    
    if (uncachedIds.length === 0) {
      return; // All IDs are cached
    }
    
    console.log(`🔍 Fetching presence for ${uncachedIds.length} users (cached: ${userIds.length - uncachedIds.length})`);
    
    // Add to cache
    uncachedIds.forEach(id => cachedUserIds.current.add(id));
    lastFetchTime.current = now;
    
    debouncedFetchPresences(uncachedIds);
  }, [debouncedFetchPresences]);

  const getPresenceStatus = useCallback((userId: string): PresenceStatus => {
    const presence = userPresences[userId];
    
    // No presence data
    if (!presence || !presence.last_seen_at) {
      return 'offline';
    }

    try {
      const lastSeen = new Date(presence.last_seen_at);
      const now = new Date();
      
      // Validate date
      if (isNaN(lastSeen.getTime())) {
        return 'offline';
      }
      
      const minutesSinceLastSeen = (now.getTime() - lastSeen.getTime()) / (1000 * 60);

      // If marked as online and recently active (within 3 minutes), show online
      if (presence.status === 'online' && minutesSinceLastSeen <= 3) {
        return 'online';
      }
      
      // If recently active (within 10 minutes) but not online, show away
      if (minutesSinceLastSeen <= 10) {
        return 'away';
      }
      
      return 'offline';
    } catch (error) {
      console.error('Error calculating presence status:', error);
      return 'offline';
    }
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