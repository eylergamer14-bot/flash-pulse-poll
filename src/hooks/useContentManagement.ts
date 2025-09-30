import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Poll {
  id: string;
  title: string;
  type: string;
  category: string;
  votes_count: number;
  is_active: boolean;
  created_at: string;
  username: string;
  display_name?: string;
  user_id: string;
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  username: string;
  display_name?: string;
  poll_title: string;
  poll_id: string;
  user_id: string;
  likes_count: number;
}

interface ContentStats {
  totalPolls: number;
  activePolls: number;
  totalComments: number;
  pollsByCategory: { category: string; count: number }[];
  topPolls: { title: string; votes: number }[];
}

export const useContentManagement = () => {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [stats, setStats] = useState<ContentStats | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchPolls = async (filters?: { category?: string; type?: string; status?: string; search?: string }) => {
    try {
      setLoading(true);
      let query = supabase
        .from('polls')
        .select(`
          id, title, type, category, votes_count, is_active, created_at, user_id,
          profiles!polls_user_id_fkey(username, display_name)
        `)
        .eq('is_global', false)
        .order('created_at', { ascending: false })
        .limit(50);

      if (filters?.category && filters.category !== '') {
        query = query.eq('category', filters.category as any);
      }
      if (filters?.type && filters.type !== '') {
        query = query.eq('type', filters.type as any);
      }
      if (filters?.status === 'active') {
        query = query.eq('is_active', true);
      } else if (filters?.status === 'inactive') {
        query = query.eq('is_active', false);
      }
      if (filters?.search) {
        query = query.ilike('title', `%${filters.search}%`);
      }

      const { data, error } = await query;

      if (error) throw error;

      const formattedPolls = (data || []).map((poll: any) => ({
        id: poll.id,
        title: poll.title,
        type: poll.type,
        category: poll.category,
        votes_count: poll.votes_count,
        is_active: poll.is_active,
        created_at: poll.created_at,
        user_id: poll.user_id,
        username: poll.profiles?.username || 'Unknown',
        display_name: poll.profiles?.display_name
      }));

      setPolls(formattedPolls);
    } catch (error) {
      console.error('Error fetching polls:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar las encuestas',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async (filters?: { search?: string; pollId?: string }) => {
    try {
      setLoading(true);
      let query = supabase
        .from('comments')
        .select(`
          id, content, created_at, user_id, poll_id, likes_count,
          profiles!comments_user_id_fkey(username, display_name),
          polls!comments_poll_id_fkey(title)
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      if (filters?.search) {
        query = query.ilike('content', `%${filters.search}%`);
      }
      if (filters?.pollId) {
        query = query.eq('poll_id', filters.pollId);
      }

      const { data, error } = await query;

      if (error) throw error;

      const formattedComments = (data || []).map((comment: any) => ({
        id: comment.id,
        content: comment.content,
        created_at: comment.created_at,
        user_id: comment.user_id,
        poll_id: comment.poll_id,
        likes_count: comment.likes_count,
        username: comment.profiles?.username || 'Unknown',
        display_name: comment.profiles?.display_name,
        poll_title: comment.polls?.title || 'Unknown Poll'
      }));

      setComments(formattedComments);
    } catch (error) {
      console.error('Error fetching comments:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los comentarios',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      // Total polls
      const { count: totalPolls } = await supabase
        .from('polls')
        .select('*', { count: 'exact', head: true })
        .eq('is_global', false);

      // Active polls
      const { count: activePolls } = await supabase
        .from('polls')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true)
        .eq('is_global', false);

      // Total comments
      const { count: totalComments } = await supabase
        .from('comments')
        .select('*', { count: 'exact', head: true });

      // Polls by category
      const { data: categoryData } = await supabase
        .from('polls')
        .select('category')
        .eq('is_global', false);

      const pollsByCategory = categoryData?.reduce((acc: any[], poll: any) => {
        const existing = acc.find(item => item.category === poll.category);
        if (existing) {
          existing.count++;
        } else {
          acc.push({ category: poll.category, count: 1 });
        }
        return acc;
      }, []) || [];

      // Top polls
      const { data: topPollsData } = await supabase
        .from('polls')
        .select('title, votes_count')
        .eq('is_global', false)
        .order('votes_count', { ascending: false })
        .limit(5);

      const topPolls = (topPollsData || []).map(poll => ({
        title: poll.title,
        votes: poll.votes_count
      }));

      setStats({
        totalPolls: totalPolls || 0,
        activePolls: activePolls || 0,
        totalComments: totalComments || 0,
        pollsByCategory,
        topPolls
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const togglePollStatus = async (pollId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('polls')
        .update({ is_active: !currentStatus })
        .eq('id', pollId);

      if (error) throw error;

      toast({
        title: 'Estado actualizado',
        description: `La encuesta ha sido ${!currentStatus ? 'activada' : 'desactivada'}`
      });

      fetchPolls();
    } catch (error) {
      console.error('Error toggling poll status:', error);
      toast({
        title: 'Error',
        description: 'No se pudo actualizar el estado',
        variant: 'destructive'
      });
    }
  };

  const deletePoll = async (pollId: string) => {
    try {
      const { error } = await supabase
        .from('polls')
        .delete()
        .eq('id', pollId);

      if (error) throw error;

      toast({
        title: 'Encuesta eliminada',
        description: 'La encuesta ha sido eliminada correctamente'
      });

      fetchPolls();
    } catch (error) {
      console.error('Error deleting poll:', error);
      toast({
        title: 'Error',
        description: 'No se pudo eliminar la encuesta',
        variant: 'destructive'
      });
    }
  };

  const deleteComment = async (commentId: string) => {
    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;

      toast({
        title: 'Comentario eliminado',
        description: 'El comentario ha sido eliminado correctamente'
      });

      fetchComments();
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast({
        title: 'Error',
        description: 'No se pudo eliminar el comentario',
        variant: 'destructive'
      });
    }
  };

  useEffect(() => {
    fetchPolls();
    fetchComments();
    fetchStats();
  }, []);

  return {
    polls,
    comments,
    stats,
    loading,
    fetchPolls,
    fetchComments,
    fetchStats,
    togglePollStatus,
    deletePoll,
    deleteComment
  };
};
