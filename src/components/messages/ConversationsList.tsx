import React, { useState, useEffect, useMemo } from 'react';
import { Search, Plus, MessageCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { SearchModal } from '@/components/search/SearchModal';
import { OnlineIndicator } from './OnlineIndicator';
import { useConversations } from '@/hooks/useConversations';
import { useUserPresence } from '@/hooks/useUserPresence';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface ConversationsListProps {
  onConversationSelect: (conversationId: string) => void;
  onNewConversation: (recipientId: string) => void;
}

export const ConversationsList: React.FC<ConversationsListProps> = ({
  onConversationSelect,
  onNewConversation,
}) => {
  const { conversations, loading, getUnreadCount } = useConversations();
  const { fetchPresences } = useUserPresence();
  const [searchTerm, setSearchTerm] = useState('');
  const [showUserSearch, setShowUserSearch] = useState(false);

  // Memoized filtered conversations to avoid unnecessary re-renders
  const filteredConversations = useMemo(() => {
    return conversations.filter(conv => 
      conv.other_user?.display_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.other_user?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.last_message?.content?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [conversations, searchTerm]);

  // Memoized user IDs to avoid unnecessary fetchPresences calls
  const userIds = useMemo(() => {
    return conversations
      .map(conv => conv.other_user?.id)
      .filter(Boolean) as string[];
  }, [conversations]);

  const formatMessagePreview = (content: string, maxLength: number = 50) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  const getUnreadCountForConversation = (conversation: any, userId: string) => {
    return conversation.user1_id === userId 
      ? conversation.user1_unread_count 
      : conversation.user2_unread_count;
  };

  const handleUserMessage = (userId: string) => {
    onNewConversation(userId);
    setShowUserSearch(false);
  };

  // Optimized presence fetching with memoized user IDs
  useEffect(() => {
    if (userIds.length > 0) {
      console.log('🔄 ConversationsList fetching presences for:', userIds);
      fetchPresences(userIds);
    }
  }, [userIds, fetchPresences]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Search and New Chat Header */}
      <div className="p-4 border-b space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar conversaciones..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <Button 
          className="w-full" 
          onClick={() => setShowUserSearch(true)}
        >
          <Plus className="h-4 w-4 mr-2" />
          Nueva conversación
        </Button>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto">
        {filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <MessageCircle className="h-12 w-12 mb-4" />
            <p className="text-lg font-medium">No hay conversaciones</p>
            <p className="text-sm">Inicia una nueva conversación para comenzar</p>
          </div>
        ) : (
          <div className="divide-y">
            {filteredConversations.map((conversation) => {
              const unreadCount = getUnreadCountForConversation(
                conversation, 
                conversation.user1_id // This should be current user's ID
              );
              
              return (
                <div
                  key={conversation.id}
                  className="p-4 hover:bg-muted/50 cursor-pointer transition-colors"
                  onClick={() => onConversationSelect(conversation.id)}
                >
                  <div className="flex items-start gap-3">
                    <div className="relative">
                      <Avatar className="h-10 w-10">
                        <AvatarImage 
                          src={conversation.other_user?.avatar_url} 
                          alt={conversation.other_user?.display_name || conversation.other_user?.username} 
                        />
                        <AvatarFallback>
                          {(conversation.other_user?.display_name || conversation.other_user?.username || 'U').charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      {/* Online indicator positioned at bottom-right of avatar */}
                      {conversation.other_user?.id && (
                        <div className="absolute -bottom-0.5 -right-0.5 border-2 border-background rounded-full">
                          <OnlineIndicator 
                            userId={conversation.other_user.id} 
                            size="sm" 
                          />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium truncate">
                          {conversation.other_user?.display_name || conversation.other_user?.username || 'Usuario desconocido'}
                        </h3>
                        <div className="flex items-center gap-2">
                          {conversation.last_message_at && (
                            <span className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(conversation.last_message_at), {
                                addSuffix: true,
                                locale: es,
                              })}
                            </span>
                          )}
                          {unreadCount > 0 && (
                            <Badge variant="default" className="h-5 px-1.5 text-xs">
                              {unreadCount}
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      {conversation.last_message && (
                        <p className="text-sm text-muted-foreground truncate mt-1">
                          {formatMessagePreview(conversation.last_message.content)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* User Search Modal */}
      <SearchModal
        open={showUserSearch}
        onClose={() => setShowUserSearch(false)}
        onUserMessage={handleUserMessage}
        initialTab="users"
        onVote={() => {}}
        onLike={() => {}}
        onComment={() => {}}
        onShare={() => {}}
      />
    </div>
  );
};