import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, Users } from 'lucide-react';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { useChatRoom } from '@/hooks/useChatRoom';
import { useAuth } from '@/contexts/AuthContext';

interface ChatWindowProps {
  pollId: string;
  pollTitle: string;
  className?: string;
}

interface ReplyState {
  id: string;
  username: string;
  content: string;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  pollId,
  pollTitle,
  className = ''
}) => {
  const { user } = useAuth();
  const { chatRoom, messages, loading, sendMessage, deleteMessage } = useChatRoom(pollId);
  const [replyTo, setReplyTo] = useState<ReplyState | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages]);

  const handleSendMessage = (content: string, replyToId?: string) => {
    sendMessage(content, replyToId);
  };

  const handleReply = (messageId: string, username: string) => {
    const message = messages.find(m => m.id === messageId);
    if (message) {
      setReplyTo({
        id: messageId,
        username,
        content: message.content
      });
    }
  };

  const handleCancelReply = () => {
    setReplyTo(null);
  };

  const getReplyToMessage = (replyToId: string) => {
    return messages.find(m => m.id === replyToId);
  };

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-4">
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!chatRoom) {
    return (
      <Card className={className}>
        <CardContent className="p-4">
          <div className="flex items-center justify-center h-40 text-muted-foreground">
            <div className="text-center">
              <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>Chat no disponible</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <div className="border-b p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-sm">{chatRoom.name}</h3>
            <p className="text-xs text-muted-foreground">{chatRoom.description}</p>
          </div>
          <Badge variant="secondary" className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            {messages.filter((msg, index, self) => 
              index === self.findIndex(m => m.user_id === msg.user_id)
            ).length}
          </Badge>
        </div>
      </div>

      <div className="flex flex-col h-96">
        <ScrollArea className="flex-1" ref={scrollAreaRef}>
          <div className="p-2">
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-muted-foreground">
                <div className="text-center">
                  <MessageCircle className="h-6 w-6 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Sé el primero en comentar</p>
                </div>
              </div>
            ) : (
              messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  onReply={user ? handleReply : undefined}
                  onDelete={user ? deleteMessage : undefined}
                  replyToMessage={message.reply_to_id ? getReplyToMessage(message.reply_to_id) : undefined}
                />
              ))
            )}
          </div>
        </ScrollArea>

        {user ? (
          <ChatInput
            onSendMessage={handleSendMessage}
            replyTo={replyTo}
            onCancelReply={handleCancelReply}
          />
        ) : (
          <div className="border-t p-4 text-center text-sm text-muted-foreground">
            Inicia sesión para participar en el chat
          </div>
        )}
      </div>
    </Card>
  );
};