import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Trash2, Reply } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';

interface ChatMessageProps {
  message: {
    id: string;
    content: string;
    created_at: string;
    user_id: string;
    reply_to_id?: string;
    profiles?: {
      username: string;
      display_name?: string;
      avatar_url?: string;
    };
  };
  onReply?: (messageId: string, username: string) => void;
  onDelete?: (messageId: string) => void;
  replyToMessage?: {
    content: string;
    profiles?: {
      username: string;
    };
  };
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  onReply,
  onDelete,
  replyToMessage
}) => {
  const { user } = useAuth();
  const isOwnMessage = user?.id === message.user_id;

  const formatTime = (dateString: string) => {
    return formatDistanceToNow(new Date(dateString), {
      addSuffix: true,
      locale: es
    });
  };

  return (
    <div className={`flex gap-3 p-3 hover:bg-muted/20 group ${isOwnMessage ? 'bg-primary/5' : ''}`}>
      <Avatar className="h-8 w-8 flex-shrink-0">
        <AvatarImage 
          src={message.profiles?.avatar_url} 
          alt={message.profiles?.display_name || message.profiles?.username} 
        />
        <AvatarFallback className="text-xs">
          {(message.profiles?.display_name || message.profiles?.username || 'U').charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-medium text-sm">
            {message.profiles?.display_name || message.profiles?.username || 'Usuario'}
          </span>
          <span className="text-xs text-muted-foreground">
            {formatTime(message.created_at)}
          </span>
        </div>

        {replyToMessage && (
          <div className="mb-2 p-2 bg-muted/30 rounded border-l-2 border-primary/50">
            <div className="text-xs text-muted-foreground mb-1">
              Respondiendo a @{replyToMessage.profiles?.username}
            </div>
            <div className="text-sm text-muted-foreground line-clamp-2">
              {replyToMessage.content}
            </div>
          </div>
        )}

        <div className="text-sm text-foreground break-words">
          {message.content}
        </div>

        <div className="flex items-center gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
          {onReply && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs"
              onClick={() => onReply(message.id, message.profiles?.username || 'Usuario')}
            >
              <Reply className="h-3 w-3 mr-1" />
              Responder
            </Button>
          )}
          
          {isOwnMessage && onDelete && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs text-destructive hover:text-destructive"
              onClick={() => onDelete(message.id)}
            >
              <Trash2 className="h-3 w-3 mr-1" />
              Eliminar
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};