import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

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

  // Get presence for specific users
  const fetchPresences = useCallback(async (userIds: string[]) => {
    if (userIds.length === 0) return;

    try {
      setLoading(true);
      console.log('🔍 Fetching presences for users:', userIds);
      
      const { data, error } = await supabase
        .from('user_presence')
        .select('*')
        .in('user_id', userIds);

      if (error) {
        console.error('❌ Error fetching presences:', error);
        throw error;
      }

      const presenceMap: Record<string, UserPresence> = {};
      (data || []).forEach((presence) => {
        presenceMap[presence.user_id] = {
          ...presence,
          status: presence.status as PresenceStatus
        };
      });

      console.log('✅ Fetched presences:', presenceMap);
      setUserPresences(prev => ({ ...prev, ...presenceMap }));
    } catch (err) {
      console.error('💥 Error in fetchPresences:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Get presence status for a specific user
  const getPresenceStatus = useCallback((userId: string): PresenceStatus => {
    const presence = userPresences[userId];
    if (!presence) {
      console.log(`❌ No presence data for user ${userId}`);
      return 'offline';
    }

    // Check if user should be considered offline due to inactivity
    const lastSeen = new Date(presence.last_seen_at);
    const now = new Date();
    const minutesSinceLastSeen = (now.getTime() - lastSeen.getTime()) / (1000 * 60);

    console.log(`👤 User ${userId} presence:`, {
      status: presence.status,
      lastSeen: lastSeen.toLocaleTimeString(),
      minutesAgo: Math.round(minutesSinceLastSeen)
    });

    // If last seen more than 3 minutes ago, consider offline (más estricto)
    if (minutesSinceLastSeen > 3) {
      console.log(`🔴 User ${userId} considered offline (${Math.round(minutesSinceLastSeen)} minutes ago)`);
      return 'offline';
    }

    return presence.status;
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