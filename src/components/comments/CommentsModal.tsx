import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MessageCircle, Send, Trash2, Heart } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useComments } from '@/hooks/useComments';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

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
  const [newComment, setNewComment] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();
  const { 
    comments, 
    loading, 
    addComment, 
    deleteComment, 
    likeComment, 
    unlikeComment 
  } = useComments(pollId);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newComment.trim()) return;

    const success = await addComment(newComment.trim());
    if (success) {
      setNewComment('');
      onCommentAdded?.();
    }
  };

  const handleLikeToggle = async (comment: any) => {
    if (!user) return;
    
    if (comment.user_has_liked) {
      await unlikeComment(comment.id);
    } else {
      await likeComment(comment.id);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
          <MessageCircle className="w-4 h-4 mr-1" />
          {comments.length > 0 && <span>{comments.length}</span>}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col" aria-describedby="comments-description">
        <DialogHeader>
          <DialogTitle>Comentarios ({comments.length})</DialogTitle>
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
                      <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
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
                  
                  <div className="flex items-center gap-2 mt-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleLikeToggle(comment)}
                      className={`h-6 px-2 text-xs ${
                        comment.user_has_liked 
                          ? 'text-red-500 hover:text-red-600' 
                          : 'text-muted-foreground hover:text-red-500'
                      }`}
                      disabled={!user}
                    >
                      <Heart 
                        className={`h-3 w-3 mr-1 ${
                          comment.user_has_liked ? 'fill-current' : ''
                        }`} 
                      />
                      {comment.likes_count > 0 && comment.likes_count}
                    </Button>
                    
                    {user?.id === comment.user_id && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteComment(comment.id)}
                        className="h-6 px-2 text-xs text-muted-foreground hover:text-red-500"
                      >
                        <Trash2 className="w-3 h-3 mr-1" />
                        Eliminar
                      </Button>
                    )}
                  </div>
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