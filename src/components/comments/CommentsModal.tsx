import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MessageCircle, Send, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface Comment {
  id: string;
  content: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  poll_id: string;
  profiles?: {
    username: string;
    display_name?: string;
    avatar_url?: string;
    is_verified: boolean;
  };
}

interface CommentsModalProps {
  pollId: string;
  commentsCount: number;
  onCommentAdded?: () => void;
}

export const CommentsModal: React.FC<CommentsModalProps> = ({ 
  pollId, 
  commentsCount, 
  onCommentAdded 
}) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();

  const fetchComments = async () => {
    try {
      const { data: commentsData, error } = await supabase
        .from('comments')
        .select('*')
        .eq('poll_id', pollId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Fetch user profiles for each comment
      if (commentsData && commentsData.length > 0) {
        const userIds = [...new Set(commentsData.map(c => c.user_id))];
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, username, display_name, avatar_url, is_verified')
          .in('user_id', userIds);

        if (profilesError) throw profilesError;

        // Combine comments with profiles
        const commentsWithProfiles = commentsData.map(comment => ({
          ...comment,
          profiles: profilesData?.find(p => p.user_id === comment.user_id)
        }));

        setComments(commentsWithProfiles);
      } else {
        setComments([]);
      }
    } catch (error) {
      console.error('Error fetching comments:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los comentarios",
        variant: "destructive"
      });
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newComment.trim()) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('comments')
        .insert({
          poll_id: pollId,
          user_id: user.id,
          content: newComment.trim()
        });

      if (error) throw error;

      // Send push notification to poll owner
      try {
        const { data: pollData } = await supabase
          .from('polls')
          .select('user_id, title')
          .eq('id', pollId)
          .single();

        if (pollData && pollData.user_id !== user.id) {
          const { notifyPollComment } = await import('@/utils/pushNotifications');
          notifyPollComment(pollId, pollData.title, user.id, pollData.user_id, newComment.trim());
        }
      } catch (notificationError) {
        console.error('Error sending comment notification:', notificationError);
      }

      setNewComment('');
      await fetchComments();
      onCommentAdded?.();
      
      toast({
        title: "¡Comentario añadido!",
        description: "Tu comentario se ha publicado correctamente"
      });
    } catch (error) {
      console.error('Error adding comment:', error);
      toast({
        title: "Error",
        description: "No se pudo añadir el comentario",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId)
        .eq('user_id', user.id);

      if (error) throw error;

      await fetchComments();
      onCommentAdded?.();
      
      toast({
        title: "Comentario eliminado",
        description: "El comentario se ha eliminado correctamente"
      });
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast({
        title: "Error",
        description: "No se pudo eliminar el comentario",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchComments();
    }
  }, [isOpen, pollId]);

  // Real-time subscription for comments
  useEffect(() => {
    if (!isOpen) return;

    const channel = supabase
      .channel('comments-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comments',
          filter: `poll_id=eq.${pollId}`
        },
        () => {
          fetchComments();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isOpen, pollId]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
          <MessageCircle className="w-4 h-4 mr-1" />
          {commentsCount > 0 && <span>{commentsCount}</span>}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col" aria-describedby="comments-description">
        <DialogHeader>
          <DialogTitle>Comentarios ({commentsCount})</DialogTitle>
        </DialogHeader>
        <div id="comments-description" className="sr-only">
          Sección de comentarios para interactuar con otros usuarios sobre esta encuesta
        </div>
        
        <div className="flex-1 overflow-y-auto space-y-4 py-4">
          {comments.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No hay comentarios aún</p>
              <p className="text-sm">¡Sé el primero en comentar!</p>
            </div>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="flex space-x-3">
                <Avatar className="w-8 h-8 flex-shrink-0">
                  <AvatarImage src={comment.profiles?.avatar_url} />
                  <AvatarFallback>
                    {comment.profiles?.display_name?.[0] || comment.profiles?.username?.[0] || '?'}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-medium text-sm text-foreground">
                      {comment.profiles?.display_name || comment.profiles?.username}
                    </span>
                    {comment.profiles?.is_verified && (
                      <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-content">
                        <span className="text-white text-xs">✓</span>
                      </div>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(comment.created_at), { 
                        addSuffix: true, 
                        locale: es 
                      })}
                    </span>
                  </div>
                  
                  <p className="text-sm text-foreground leading-relaxed">
                    {comment.content}
                  </p>
                  
                  {user?.id === comment.user_id && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteComment(comment.id)}
                      className="mt-2 text-xs text-muted-foreground hover:text-red-500 h-6 px-2"
                    >
                      <Trash2 className="w-3 h-3 mr-1" />
                      Eliminar
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
        
        {user ? (
          <form onSubmit={handleSubmitComment} className="flex space-x-2 pt-4 border-t">
            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Escribe un comentario..."
              className="flex-1 min-h-[60px] resize-none"
              maxLength={500}
            />
            <Button 
              type="submit" 
              disabled={loading || !newComment.trim()}
              size="sm"
              className="self-end"
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        ) : (
          <div className="text-center text-muted-foreground py-4 border-t">
            <p>Inicia sesión para comentar</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};