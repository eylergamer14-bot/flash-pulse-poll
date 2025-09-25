import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Swords, Clock, Vote } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { PollContent } from '@/types/feedTypes';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export function VersusOfTheDayWidget() {
  const [versusOfDay, setVersusOfDay] = useState<PollContent | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchVersusOfDay = async () => {
      try {
        // Fetch the versus poll first
        const { data: pollData, error: pollError } = await supabase
          .from('polls')
          .select(`
            *,
            options:poll_options(*)
          `)
          .eq('type', 'versus')
          .eq('is_active', true)
          .order('votes_count', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (pollError) throw pollError;
        if (!pollData) {
          setVersusOfDay(null);
          return;
        }

        // Get user profile separately
        const { data: profileData } = await supabase
          .from('profiles')
          .select('username, display_name, avatar_url, is_verified')
          .eq('user_id', pollData.user_id)
          .maybeSingle();

        // Get user vote and like if user is authenticated
        let userVote = null;
        let userLike = null;
        
        if (user?.id) {
          const [voteResult, likeResult] = await Promise.all([
            supabase
              .from('votes')
              .select('option_id')
              .eq('poll_id', pollData.id)
              .eq('user_id', user.id)
              .maybeSingle(),
            supabase
              .from('likes')
              .select('id')
              .eq('poll_id', pollData.id)
              .eq('user_id', user.id)
              .maybeSingle()
          ]);
          
          userVote = voteResult.data;
          userLike = likeResult.data;
        }

        // Combine all data
        const combinedData = {
          ...pollData,
          user: profileData,
          user_vote: userVote,
          user_like: userLike
        };

        setVersusOfDay(combinedData as any);
      } catch (error) {
        console.error('Error fetching versus of day:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchVersusOfDay();
  }, []);

  const handleVote = async (optionId: string) => {
    if (!versusOfDay) return;

    try {
      const deviceId = localStorage.getItem('guest_device_id') || 
        `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      if (!user) {
        localStorage.setItem('guest_device_id', deviceId);
      }

      const { error } = await supabase
        .from('votes')
        .insert({
          poll_id: versusOfDay.id,
          option_id: optionId,
          user_id: user?.id,
          device_id: !user ? deviceId : null,
        });

      if (error) throw error;

      // Update local state optimistically
      const updatedOptions = versusOfDay.options.map(option => ({
        ...option,
        votes_count: option.id === optionId ? option.votes_count + 1 : option.votes_count
      }));
      
      setVersusOfDay({
        ...versusOfDay,
        options: updatedOptions as any,
        votes_count: versusOfDay.votes_count + 1,
        user_vote: { 
          id: 'temp', 
          poll_id: versusOfDay.id, 
          option_id: optionId, 
          created_at: new Date().toISOString() 
        } as any
      });

      toast.success('¡Voto registrado!');
    } catch (err: any) {
      console.error('Error voting:', err);
      toast.error('Error al votar');
    }
  };

  if (loading) {
    return (
      <Card className="h-fit">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Swords className="h-4 w-4" />
            Versus del Día
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-4 w-20" />
        </CardContent>
      </Card>
    );
  }

  if (!versusOfDay) {
    return (
      <Card className="h-fit">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Swords className="h-4 w-4" />
            Versus del Día
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No hay versus disponibles hoy
          </p>
        </CardContent>
      </Card>
    );
  }

  const totalVotes = versusOfDay.options.reduce((sum, option) => sum + option.votes_count, 0);
  const hasVoted = !!versusOfDay.user_vote?.option_id;

  return (
    <Card className="h-fit">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Swords className="h-4 w-4" />
          Versus del Día
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <h4 className="text-sm font-medium line-clamp-2">
          {versusOfDay.title}
        </h4>
        
        <div className="space-y-2">
          {versusOfDay.options.map((option) => {
            const percentage = totalVotes > 0 ? (option.votes_count / totalVotes) * 100 : 0;
            const isSelected = hasVoted && versusOfDay.user_vote?.option_id === option.id;
            
            return (
              <div key={option.id}>
                <Button
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  className="w-full justify-start text-xs h-8"
                  onClick={() => !hasVoted && handleVote(option.id)}
                  disabled={hasVoted}
                >
                  {option.text}
                </Button>
                {hasVoted && (
                  <div className="mt-1">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>{percentage.toFixed(1)}%</span>
                      <span>{option.votes_count} votos</span>
                    </div>
                    <Progress value={percentage} className="h-1" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Vote className="h-3 w-3" />
            <span>{totalVotes} votos</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>Hoy</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}