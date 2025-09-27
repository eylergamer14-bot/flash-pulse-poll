import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';
import { ChatWindow } from './ChatWindow';

interface ChatModalProps {
  pollId: string;
  pollTitle: string;
  children?: React.ReactNode;
}

export const ChatModal: React.FC<ChatModalProps> = ({
  pollId,
  pollTitle,
  children
}) => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children || (
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
            <MessageCircle className="w-4 h-4 mr-1" />
            Chat
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] p-0">
        <DialogHeader className="px-6 py-4 border-b">
          <DialogTitle className="text-lg">
            Chat - {pollTitle}
          </DialogTitle>
        </DialogHeader>
        <div className="p-0">
          <ChatWindow 
            pollId={pollId} 
            pollTitle={pollTitle}
            className="border-0 shadow-none"
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};