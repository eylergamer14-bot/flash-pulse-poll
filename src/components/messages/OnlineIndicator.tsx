import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { useUserPresence, PresenceStatus } from '@/hooks/useUserPresence';

interface OnlineIndicatorProps {
  userId: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export const OnlineIndicator: React.FC<OnlineIndicatorProps> = ({
  userId,
  size = 'sm',
  showText = false,
  className
}) => {
  const { getPresenceStatus, userPresences } = useUserPresence();
  
  // Memoize calculations to avoid unnecessary re-renders
  const presenceInfo = useMemo(() => {
    const status = getPresenceStatus(userId);
    const presence = userPresences[userId];
    
    console.log(`🔍 OnlineIndicator for user ${userId}:`, {
      status,
      presence,
      presenceExists: !!presence,
      lastSeenAt: presence?.last_seen_at,
      currentTime: new Date().toISOString()
    });
    
    return { status, presence };
  }, [getPresenceStatus, userId, userPresences]);

  // Size classes
  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4'
  };

  // Status colors and labels
  const statusConfig = {
    online: {
      color: 'bg-success',
      label: 'En línea',
      textColor: 'text-success'
    },
    away: {
      color: 'bg-warning',
      label: 'Ausente',
      textColor: 'text-warning'
    },
    offline: {
      color: 'bg-muted-foreground',
      label: 'Desconectado',
      textColor: 'text-muted-foreground'
    }
  };

  const config = statusConfig[presenceInfo.status];

  // Format last seen time with better debugging
  const getLastSeenText = useMemo(() => {
    const { status, presence } = presenceInfo;
    
    if (!presence || status === 'online') return null;
    
    const lastSeen = new Date(presence.last_seen_at);
    const now = new Date();
    const diffMs = now.getTime() - lastSeen.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    
    console.log(`⏰ Time calculation for user ${userId}:`, {
      lastSeenAt: presence.last_seen_at,
      lastSeenDate: lastSeen.toISOString(),
      nowDate: now.toISOString(),
      diffMs,
      diffMinutes,
      status
    });
    
    if (diffMinutes < 1) return 'Hace un momento';
    if (diffMinutes < 60) return `Hace ${diffMinutes}m`;
    
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `Hace ${diffHours}h`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `Hace ${diffDays}d`;
  }, [presenceInfo, userId]);

  if (showText) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <div
          className={cn(
            "rounded-full flex-shrink-0",
            sizeClasses[size],
            config.color
          )}
        />
        <div className="flex flex-col">
          <span className={cn("text-xs font-medium", config.textColor)}>
            {config.label}
          </span>
          {presenceInfo.status !== 'online' && (
            <span className="text-xs text-muted-foreground">
              {getLastSeenText}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-full flex-shrink-0",
        sizeClasses[size],
        config.color,
        className
      )}
      title={`${config.label}${presenceInfo.status !== 'online' && getLastSeenText ? ` - ${getLastSeenText}` : ''}`}
    />
  );
};