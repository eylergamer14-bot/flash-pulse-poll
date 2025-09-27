import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, X } from 'lucide-react';

interface ChatInputProps {
  onSendMessage: (content: string, replyToId?: string) => void;
  replyTo?: {
    id: string;
    username: string;
    content: string;
  };
  onCancelReply?: () => void;
  disabled?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  replyTo,
  onCancelReply,
  disabled = false
}) => {
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || disabled) return;

    onSendMessage(message.trim(), replyTo?.id);
    setMessage('');
    if (onCancelReply) {
      onCancelReply();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="border-t bg-background p-4">
      {replyTo && (
        <div className="mb-3 p-2 bg-muted/50 rounded border-l-2 border-primary/50 flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <div className="text-xs text-muted-foreground mb-1">
              Respondiendo a @{replyTo.username}
            </div>
            <div className="text-sm text-muted-foreground line-clamp-2">
              {replyTo.content}
            </div>
          </div>
          {onCancelReply && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 ml-2 flex-shrink-0"
              onClick={onCancelReply}
            >
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Escribe tu mensaje..."
          className="min-h-[40px] max-h-[120px] resize-none"
          disabled={disabled}
        />
        <Button 
          type="submit" 
          size="icon"
          disabled={!message.trim() || disabled}
          className="h-10 w-10 flex-shrink-0"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
};