import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { useTypingIndicator } from '@/hooks/useTypingIndicator';
import { supabase } from '@/integrations/supabase/client';

interface TypingIndicatorProps {
  conversationId: string;
  className?: string;
}

export const TypingIndicator: React.FC<TypingIndicatorProps> = ({
  conversationId,
  className
}) => {
  const { getTypingUsers, isAnyoneTyping } = useTypingIndicator(conversationId);
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  const typingUsers = getTypingUsers();

  // Fetch usernames for typing users
  useEffect(() => {
    const fetchUsernames = async () => {
      const userIds = typingUsers.map(user => user.user_id);
      if (userIds.length === 0) return;

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('user_id, username, display_name')
          .in('user_id', userIds);

        if (error) throw error;

        const usernamesMap: Record<string, string> = {};
        (data || []).forEach(profile => {
          usernamesMap[profile.user_id] = profile.display_name || profile.username;
        });

        setUsernames(prev => ({ ...prev, ...usernamesMap }));
      } catch (err) {
        console.error('Error fetching usernames for typing indicator:', err);
      }
    };

    fetchUsernames();
  }, [typingUsers]);

  if (!isAnyoneTyping()) {
    return null;
  }

  // Create typing text based on number of users
  const getTypingText = (): string => {
    const names = typingUsers.map(user => 
      usernames[user.user_id] || 'Alguien'
    );

    if (names.length === 1) {
      return `${names[0]} está escribiendo...`;
    } else if (names.length === 2) {
      return `${names[0]} y ${names[1]} están escribiendo...`;
    } else {
      return `${names[0]} y ${names.length - 1} más están escribiendo...`;
    }
  };

  return (
    <div className={cn(
      "flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground",
      "animate-pulse",
      className
    )}>
      {/* Animated dots */}
      <div className="flex gap-1">
        <div className="w-1 h-1 bg-primary rounded-full animate-bounce" />
        <div className="w-1 h-1 bg-primary rounded-full animate-bounce delay-100" />
        <div className="w-1 h-1 bg-primary rounded-full animate-bounce delay-200" />
      </div>
      
      <span>{getTypingText()}</span>
    </div>
  );
};