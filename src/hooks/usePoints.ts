import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface UserPoints {
  id: string;
  user_id: string;
  total_points: number;
  daily_points: number;
  level_number: number;
  points_to_next_level: number;
  last_daily_reset: string;
}

interface Achievement {
  id: string;
  achievement_type: string;
  title: string;
  description: string;
  points_awarded: number;
  achieved_at: string;
}

export const usePoints = () => {
  const [points, setPoints] = useState<UserPoints | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchUserPoints = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_points')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching user points:', error);
        return;
      }

      setPoints(data);
    } catch (error) {
      console.error('Error fetching user points:', error);
    }
  };

  const fetchAchievements = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_achievements')
        .select('*')
        .eq('user_id', user.id)
        .order('achieved_at', { ascending: false });

      if (error) {
        console.error('Error fetching achievements:', error);
        return;
      }

      setAchievements(data || []);
    } catch (error) {
      console.error('Error fetching achievements:', error);
    }
  };

  const awardPoints = async (actionType: string, pointsToAward = 0) => {
    if (!user) return;

    try {
      const { error } = await supabase.rpc('award_points_and_achievements', {
        target_user_id: user.id,
        action_type: actionType,
        points_to_award: pointsToAward
      });

      if (error) {
        console.error('Error awarding points:', error);
        return;
      }

      // Refresh data
      await fetchUserPoints();
      await fetchAchievements();

      // Show toast for points earned
      if (pointsToAward > 0) {
        toast({
          title: "¡Puntos ganados!",
          description: `Has ganado ${pointsToAward} puntos`,
        });
      }
    } catch (error) {
      console.error('Error awarding points:', error);
    }
  };

  const calculateProgress = () => {
    if (!points) return 0;
    const totalForLevel = points.level_number * 100;
    const currentInLevel = points.total_points - ((points.level_number - 1) * 100);
    return (currentInLevel / 100) * 100;
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchUserPoints(), fetchAchievements()]);
      setLoading(false);
    };

    loadData();
  }, [user]);

  return {
    points,
    achievements,
    loading,
    awardPoints,
    calculateProgress,
    refetch: () => Promise.all([fetchUserPoints(), fetchAchievements()])
  };
};