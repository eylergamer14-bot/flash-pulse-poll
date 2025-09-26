import { useState, useEffect } from 'react';
import { Zap, Trophy, Star, Gift } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/hooks/useSubscription';
import { usePoints } from '@/hooks/usePoints';
import { useToast } from '@/hooks/use-toast';

interface RayoReward {
  id: string;
  type: 'points' | 'badge' | 'feature_unlock';
  title: string;
  description: string;
  icon: React.ReactNode;
  points_required?: number;
  earned?: boolean;
}

interface RayoStats {
  total_points: number;
  daily_usage: number;
  daily_limit: number;
  badges_earned: string[];
  level: number;
  next_level_points: number;
}

export const RayoRewards = () => {
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const { points, achievements, loading } = usePoints();
  
  // Use real data from the points system
  const stats = {
    total_points: points?.total_points || 0,
    daily_usage: points?.daily_points || 0,
    daily_limit: isPro ? 20 : 5,
    badges_earned: achievements.map(a => a.achievement_type) || [],
    level: points?.level_number || 1,
    next_level_points: points ? (points.level_number * 100) : 100
  };

  const rewards: RayoReward[] = [
    {
      id: 'first_poll',
      type: 'badge',
      title: 'Primera Encuesta',
      description: 'Has creado tu primera encuesta',
      icon: <Zap className="w-4 h-4" />,
      earned: stats.badges_earned.includes('first_poll')
    },
    {
      id: 'first_vote',
      type: 'badge', 
      title: 'Primer Voto',
      description: 'Has votado en tu primera encuesta',
      icon: <Star className="w-4 h-4" />,
      earned: stats.badges_earned.includes('first_vote')
    },
    {
      id: 'suggestion_master',
      type: 'badge',
      title: 'Maestro de Sugerencias',
      description: 'Usa sugerencias de Rayo ⚡ 10 veces',
      icon: <Trophy className="w-4 h-4" />,
      earned: stats.badges_earned.includes('suggestion_master')
    },
    {
      id: 'premium_features',
      type: 'feature_unlock',
      title: 'Funciones Premium',
      description: 'Desbloquea uso ilimitado de Rayo ⚡',
      icon: <Gift className="w-4 h-4" />,
      points_required: 500
    }
  ];

  const calculateLevel = (points: number) => {
    return Math.floor(points / 100) + 1;
  };

  const getProgressToNextLevel = () => {
    const currentLevelBase = (stats.level - 1) * 100;
    const nextLevelBase = stats.level * 100;
    const progress = ((stats.total_points - currentLevelBase) / (nextLevelBase - currentLevelBase)) * 100;
    return Math.min(progress, 100);
  };

  const { toast } = useToast();
  
  const handleClaimReward = (rewardId: string) => {
    toast({
      title: '¡Recompensa reclamada! ⚡',
      description: 'Has desbloqueado una nueva función de Rayo'
    });
  };

  if (!user || loading) {
    return (
      <Card className="glass-card">
        <CardContent className="p-6 text-center">
          <Zap className="w-12 h-12 mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">
            {!user ? 'Inicia sesión para ver tus recompensas Rayo ⚡' : 'Cargando...'}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Stats Overview */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Zap className="w-5 h-5 text-primary" />
            <span>Rayo ⚡ Level {stats.level}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">
              {stats.total_points} / {stats.next_level_points} puntos
            </span>
            <Badge className="bg-primary/20 text-primary">
              {stats.total_points} ⚡ puntos
            </Badge>
          </div>
          
          <Progress value={getProgressToNextLevel()} className="h-2" />
          
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-primary">{stats.daily_usage}</div>
              <div className="text-xs text-muted-foreground">Usos hoy</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-muted-foreground">{stats.daily_limit}</div>
              <div className="text-xs text-muted-foreground">Límite diario</div>
            </div>
          </div>

          {!isPro && stats.daily_usage >= stats.daily_limit * 0.8 && (
            <div className="p-3 bg-warning/10 border border-warning/30 rounded-lg">
              <p className="text-sm text-warning-foreground">
                <strong>¡Casi alcanzas tu límite!</strong> Upgradeate a Pro para uso ilimitado de Rayo ⚡
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rewards & Badges */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Trophy className="w-5 h-5 text-primary" />
            <span>Recompensas & Badges</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3">
            {rewards.map((reward) => (
              <div
                key={reward.id}
                className={`flex items-center justify-between p-3 rounded-lg border ${
                  reward.earned 
                    ? 'bg-primary/10 border-primary/30' 
                    : 'bg-secondary/30 border-border/50'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-full ${
                    reward.earned ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
                  }`}>
                    {reward.icon}
                  </div>
                  <div>
                    <div className="font-medium">{reward.title}</div>
                    <div className="text-sm text-muted-foreground">{reward.description}</div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  {reward.earned ? (
                    <Badge className="bg-primary/20 text-primary">
                      ✓ Desbloqueado
                    </Badge>
                  ) : reward.points_required ? (
                    <div className="text-right">
                      <div className="text-sm font-medium">{reward.points_required} ⚡</div>
                      {stats.total_points >= reward.points_required && (
                        <Button 
                          size="sm" 
                          onClick={() => handleClaimReward(reward.id)}
                          className="mt-1"
                        >
                          Reclamar
                        </Button>
                      )}
                    </div>
                  ) : (
                    <Badge variant="outline">En progreso</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};