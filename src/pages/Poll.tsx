import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Heart, MessageCircle, Share2, Clock, Users, ArrowLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { PollContent } from '@/types/feedTypes';
import { CommentsModal } from '@/components/comments/CommentsModal';
import { ShareModal } from '@/components/share/ShareModal';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Link } from 'react-router-dom';

export function Poll() {
  const { pollId } = useParams<{ pollId: string }>();
  const [poll, setPoll] = useState<PollContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const { user } = useAuth();

  // Memoized fetch function
  const fetchPoll = useCallback(async () => {
    if (!pollId) return;

    try {
      // Fetch poll with options and user data
      const { data: pollData, error } = await supabase
        .from('polls')
        .select(`
          *,
          user:profiles (
            username,
            display_name,
            avatar_url,
            is_verified
          ),
          options:poll_options (
            id,
            text,
            image_url,
            votes_count,
            order_index
          )
        `)
        .eq('id', pollId)
        .single();

      if (error) throw error;

      // Check if user has voted
      if (user) {
        const { data: voteData } = await supabase
          .from('votes')
          .select('option_id')
          .eq('poll_id', pollId)
          .eq('user_id', user.id)
          .single();

        if (voteData) {
          setSelectedOption(voteData.option_id);
        }
      }

      setPoll(pollData as any);
    } catch (error) {
      console.error('Error fetching poll:', error);
      toast({
        title: "Error",
        description: "No se pudo cargar la encuesta",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [pollId, user]);

  useEffect(() => {
    fetchPoll();
  }, [fetchPoll]);

  // Memoized vote handler
  const handleVote = useCallback(async (optionId: string) => {
    if (!user || selectedOption) return;

    try {
      const { error } = await supabase
        .from('votes')
        .insert({
          poll_id: pollId!,
          option_id: optionId,
          user_id: user.id
        });

      if (error) throw error;

      setSelectedOption(optionId);
      await fetchPoll(); // Refresh poll data

      // Send push notification to poll owner
      if (poll && poll.user_id !== user.id) {
        const { notifyPollVote } = await import('@/utils/pushNotifications');
        notifyPollVote(poll.id, poll.title, user.id, poll.user_id);
      }

      toast({
        title: "¡Voto registrado!",
        description: "Tu voto se ha registrado correctamente"
      });
    } catch (error) {
      console.error('Error voting:', error);
      toast({
        title: "Error",
        description: "No se pudo registrar tu voto",
        variant: "destructive"
      });
    }
  }, [user, selectedOption, pollId, poll, fetchPoll]);

  // Memoized like handler
  const handleLike = useCallback(async () => {
    if (!user || !poll) return;

    try {
      if (poll.user_like) {
        // Unlike
        const { error } = await supabase
          .from('likes')
          .delete()
          .eq('poll_id', poll.id)
          .eq('user_id', user.id);

        if (error) throw error;
      } else {
        // Like
        const { error } = await supabase
          .from('likes')
          .insert({
            poll_id: poll.id,
            user_id: user.id
          });

        if (error) throw error;

        // Send push notification to poll owner
        if (poll.user_id !== user.id) {
          const { notifyPollLike } = await import('@/utils/pushNotifications');
          notifyPollLike(poll.id, poll.title, user.id, poll.user_id);
        }
      }

      await fetchPoll(); // Refresh poll data
    } catch (error) {
      console.error('Error toggling like:', error);
      toast({
        title: "Error",
        description: "No se pudo procesar tu reacción",
        variant: "destructive"
      });
    }
  }, [user, poll, fetchPoll]);

  // Memoized calculations
  const hasVoted = useMemo(() => selectedOption !== null, [selectedOption]);
  const totalVotes = useMemo(
    () => poll?.options.reduce((sum, option) => sum + option.votes_count, 0) || 0,
    [poll?.options]
  );

  const getVotePercentage = useCallback((votes: number) => {
    return totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
  }, [totalVotes]);

  const getCategoryColor = useCallback((category: string) => {
    const colors = {
      general: 'bg-blue-500/20 text-blue-700 border-blue-200',
      entertainment: 'bg-purple-500/20 text-purple-700 border-purple-200',
      sports: 'bg-green-500/20 text-green-700 border-green-200',
      tech: 'bg-cyan-500/20 text-cyan-700 border-cyan-200',
      lifestyle: 'bg-orange-500/20 text-orange-700 border-orange-200',
      politics: 'bg-red-500/20 text-red-700 border-red-200',
    };
    return colors[category as keyof typeof colors] || colors.general;
  }, []);

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-gradient-to-br from-background via-muted/30 to-background flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-sm text-muted-foreground">Cargando encuesta...</p>
        </div>
      </div>
    );
  }

  if (!poll) {
    return <Navigate to="/404" replace />;
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-background via-muted/30 to-background">
      <div className="max-w-2xl mx-auto px-3 md:px-4 py-6 md:py-8">
        {/* Back Button */}
        <Link 
          to="/" 
          className="inline-flex items-center space-x-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al feed</span>
        </Link>

        <Card className="glass-card hover:shadow-lg transition-all duration-300">
          <CardHeader className="pb-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-3">
                <Avatar className="w-12 h-12">
                  <AvatarImage src={poll.user?.avatar_url} />
                  <AvatarFallback>
                    {poll.user?.username?.[0]?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center space-x-2">
                    <p className="font-semibold">
                      {poll.user?.username || 'Usuario'}
                    </p>
                    {poll.user?.is_verified && (
                      <div className="w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                        <span className="text-white text-xs">✓</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span>
                      {formatDistanceToNow(new Date(poll.created_at), { 
                        addSuffix: true, 
                        locale: es 
                      })}
                    </span>
                    <Badge variant="outline" className={`text-xs ${getCategoryColor(poll.category)}`}>
                      {poll.category}
                    </Badge>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                <span>{totalVotes}</span>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-0">
            {/* Question */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold mb-2">{poll.title}</h1>
              {poll.description && (
                <p className="text-muted-foreground leading-relaxed">{poll.description}</p>
              )}
            </div>

            {/* Options */}
            <div className="space-y-4 mb-6">
              {poll.options.map((option) => {
                const percentage = getVotePercentage(option.votes_count);
                const isSelected = selectedOption === option.id;
                const showPercentage = hasVoted;

                return (
                  <div
                    key={option.id}
                    className={`vote-option ${isSelected ? 'selected' : ''} ${
                      hasVoted ? 'results' : ''
                    }`}
                    onClick={() => !hasVoted && handleVote(option.id)}
                  >
                    {showPercentage && (
                      <div
                        className="vote-progress"
                        style={{ width: `${percentage}%` }}
                      />
                    )}
                    
                    <div className="relative z-10 flex items-center justify-between">
                      <span className="font-medium text-lg">{option.text}</span>
                      {showPercentage && (
                        <div className="flex items-center space-x-3">
                          <span className="text-lg font-semibold text-primary">{percentage}%</span>
                          <span className="text-sm text-muted-foreground">
                            ({option.votes_count.toLocaleString()})
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <div className="flex items-center space-x-6">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLike}
                  disabled={!user}
                  className={`${
                    poll.user_like 
                      ? 'text-red-500 hover:text-red-600' 
                      : 'text-muted-foreground hover:text-red-500'
                  } ${!user ? 'opacity-50' : ''}`}
                >
                  <Heart className={`w-5 h-5 mr-2 ${poll.user_like ? 'fill-current' : ''}`} />
                  <span className="font-medium">{poll.likes_count}</span>
                </Button>
                
                <CommentsModal 
                  pollId={poll.id}
                  commentsCount={poll.comments_count}
                  onCommentAdded={fetchPoll}
                />
              </div>
              
              <ShareModal 
                pollId={poll.id}
                title={poll.title}
                description={poll.description}
              >
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
                  <Share2 className="w-5 h-5 mr-2" />
                  Compartir
                </Button>
              </ShareModal>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}