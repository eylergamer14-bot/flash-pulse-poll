import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

interface Comment {
  id: string;
  content: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  poll_id: string;
  likes_count: number;
  user_has_liked?: boolean;
  profiles?: {
    user_id: string;
    username: string;
    display_name?: string;
    avatar_url?: string;
    is_verified: boolean;
  };
}

export const useComments = (pollId: string) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const fetchComments = async () => {
    setLoading(true);
    setError(null);
    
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

        // Check which comments the current user has liked
        let userLikes: string[] = [];
        if (user) {
          const { data: likesData, error: likesError } = await supabase
            .from('comment_likes')
            .select('comment_id')
            .eq('user_id', user.id)
            .in('comment_id', commentsData.map(c => c.id));

          if (!likesError && likesData) {
            userLikes = likesData.map(like => like.comment_id);
          }
        }

        // Combine comments with profiles and like status
        const commentsWithProfiles = commentsData.map(comment => ({
          ...comment,
          profiles: profilesData?.find(p => p.user_id === comment.user_id),
          user_has_liked: userLikes.includes(comment.id)
        }));

        setComments(commentsWithProfiles);
      } else {
        setComments([]);
      }
    } catch (err) {
      console.error('Error fetching comments:', err);
      setError('No se pudieron cargar los comentarios');
    } finally {
      setLoading(false);
    }
  };

  const addComment = async (content: string) => {
    if (!user || !content.trim()) return false;

    try {
      const { error } = await supabase
        .from('comments')
        .insert({
          poll_id: pollId,
          user_id: user.id,
          content: content.trim()
        });

      if (error) throw error;

      // The trigger will automatically update the comments_count
      await fetchComments();
      
      toast({
        title: "¡Comentario añadido!",
        description: "Tu comentario se ha publicado correctamente"
      });
      
      return true;
    } catch (err) {
      console.error('Error adding comment:', err);
      toast({
        title: "Error",
        description: "No se pudo añadir el comentario",
        variant: "destructive"
      });
      return false;
    }
  };

  const deleteComment = async (commentId: string) => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId)
        .eq('user_id', user.id);

      if (error) throw error;

      // The trigger will automatically update the comments_count
      await fetchComments();
      
      toast({
        title: "Comentario eliminado",
        description: "El comentario se ha eliminado correctamente"
      });
      
      return true;
    } catch (err) {
      console.error('Error deleting comment:', err);
      toast({
        title: "Error",
        description: "No se pudo eliminar el comentario",
        variant: "destructive"
      });
      return false;
    }
  };

  useEffect(() => {
    fetchComments();
  }, [pollId]);

  // Real-time subscription for comments and comment likes
  useEffect(() => {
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
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comment_likes'
        },
        () => {
          fetchComments();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [pollId]);

  const likeComment = async (commentId: string) => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('comment_likes')
        .insert({
          comment_id: commentId,
          user_id: user.id
        });

      if (error) throw error;

      // Optimistically update the local state
      setComments(prev => prev.map(comment => 
        comment.id === commentId 
          ? { 
              ...comment, 
              likes_count: comment.likes_count + 1,
              user_has_liked: true 
            }
          : comment
      ));

      return true;
    } catch (err) {
      console.error('Error liking comment:', err);
      toast({
        title: "Error",
        description: "No se pudo dar like al comentario",
        variant: "destructive"
      });
      return false;
    }
  };

  const unlikeComment = async (commentId: string) => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('comment_likes')
        .delete()
        .eq('comment_id', commentId)
        .eq('user_id', user.id);

      if (error) throw error;

      // Optimistically update the local state
      setComments(prev => prev.map(comment => 
        comment.id === commentId 
          ? { 
              ...comment, 
              likes_count: Math.max(0, comment.likes_count - 1),
              user_has_liked: false 
            }
          : comment
      ));

      return true;
    } catch (err) {
      console.error('Error unliking comment:', err);
      toast({
        title: "Error",
        description: "No se pudo quitar el like del comentario",
        variant: "destructive"
      });
      return false;
    }
  };

  return {
    comments,
    loading,
    error,
    addComment,
    deleteComment,
    likeComment,
    unlikeComment,
    refetch: fetchComments
  };
};