import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MessageCircle, X } from 'lucide-react';

interface MessageNotificationBadgeProps {
  count: number;
  onClick: () => void;
  onDismiss?: () => void;
  showDismiss?: boolean;
}

export const MessageNotificationBadge: React.FC<MessageNotificationBadgeProps> = ({
  count,
  onClick,
  onDismiss,
  showDismiss = false
}) => {
  if (count === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-4">
      <div className="bg-primary text-primary-foreground rounded-lg shadow-lg p-3 flex items-center gap-3 max-w-sm">
        <MessageCircle className="w-5 h-5" />
        <div className="flex-1">
          <p className="text-sm font-medium">
            {count === 1 ? 'Nuevo message' : `${count} nuevos mensajes`}
          </p>
          <p className="text-xs opacity-90">
            Toca para ver tus conversaciones
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="secondary"
            onClick={onClick}
            className="h-8 text-xs"
          >
            Ver
          </Button>
          {showDismiss && onDismiss && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onDismiss}
              className="h-8 w-8 p-0 text-primary-foreground hover:bg-primary-foreground/20"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};