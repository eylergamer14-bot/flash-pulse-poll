import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { Message } from '@/hooks/useMessages';

interface MessageBubbleProps {
  message: Message;
  isCurrentUser: boolean;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isCurrentUser,
}) => {
  const formatTime = (timestamp: string) => {
    return formatDistanceToNow(new Date(timestamp), {
      addSuffix: true,
      locale: es,
    });
  };

  return (
    <div className={cn(
      "flex gap-3 max-w-[80%]",
      isCurrentUser ? "ml-auto flex-row-reverse" : "mr-auto"
    )}>
      {/* Avatar - Only show for other users */}
      {!isCurrentUser && (
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarImage 
            src={message.sender?.avatar_url} 
            alt={message.sender?.display_name || message.sender?.username}
          />
          <AvatarFallback>
            {(message.sender?.display_name || message.sender?.username || 'U').charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      )}

      <div className={cn(
        "flex flex-col gap-1",
        isCurrentUser ? "items-end" : "items-start"
      )}>
        {/* Sender name - Only for other users */}
        {!isCurrentUser && (
          <span className="text-xs text-muted-foreground font-medium">
            {message.sender?.display_name || message.sender?.username || 'Usuario'}
          </span>
        )}

        {/* Message content */}
        <div className={cn(
          "relative px-3 py-2 rounded-lg max-w-full break-words",
          isCurrentUser 
            ? "bg-primary text-primary-foreground rounded-br-sm" 
            : "bg-muted text-muted-foreground rounded-bl-sm"
        )}>
          {/* Special message types */}
          {message.message_type === 'poll_reference' && message.poll_id && (
            <Badge variant="secondary" className="mb-2">
              📊 Encuesta compartida
            </Badge>
          )}
          
          {message.image_url && (
            <div className="mb-2">
              <img 
                src={message.image_url} 
                alt="Imagen adjunta" 
                className="rounded max-w-full h-auto max-h-64 object-cover"
              />
            </div>
          )}

          {/* Text content */}
          <p className="text-sm leading-relaxed">
            {message.content}
          </p>

          {/* Read indicator */}
          {isCurrentUser && (
            <div className="flex justify-end mt-1">
              <span className={cn(
                "text-xs",
                message.is_read 
                  ? "text-primary-foreground/70" 
                  : "text-primary-foreground/50"
              )}>
                {message.is_read ? '✓✓' : '✓'}
              </span>
            </div>
          )}
        </div>

        {/* Timestamp */}
        <span className="text-xs text-muted-foreground">
          {formatTime(message.created_at)}
        </span>
      </div>
    </div>
  );
};