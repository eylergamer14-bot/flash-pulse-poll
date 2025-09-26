import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Crown, Vote, TrendingUp, X } from 'lucide-react';
import { useState } from 'react';

interface GuestProgressBannerProps {
  votesUsed: number;
  maxVotes: number;
  onSignUp: () => void;
}

export function GuestProgressBanner({ votesUsed, maxVotes, onSignUp }: GuestProgressBannerProps) {
  const [isDismissed, setIsDismissed] = useState(false);
  
  if (isDismissed) return null;
  
  const progressPercentage = (votesUsed / maxVotes) * 100;
  const isNearLimit = votesUsed >= maxVotes - 2;
  const hasReachedLimit = votesUsed >= maxVotes;

  const getMessage = () => {
    if (hasReachedLimit) {
      return {
        icon: <Crown className="w-4 h-4" />,
        title: 'Límite alcanzado',
        description: '¡Has usado todos tus votos de hoy! Regístrate para votos ilimitados.',
        variant: 'destructive' as const
      };
    }
    
    if (isNearLimit) {
      return {
        icon: <Vote className="w-4 h-4" />,
        title: 'Casi al límite',
        description: `Solo te quedan ${maxVotes - votesUsed} votos. ¡Regístrate para más!`,
        variant: 'default' as const
      };
    }
    
    if (votesUsed >= 3) {
      return {
        icon: <TrendingUp className="w-4 h-4" />,
        title: '¡Vas genial!',
        description: `${votesUsed} votos dados. Regístrate para crear tus propias encuestas.`,
        variant: 'default' as const
      };
    }

    return null;
  };

  const message = getMessage();
  
  if (!message) return null;

  return (
    <div className={`
      glass-card p-4 border-l-4 
      ${hasReachedLimit ? 'border-l-destructive' : 'border-l-primary'}
    `}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1">
          <div className={`
            p-2 rounded-full
            ${hasReachedLimit ? 'bg-destructive/20' : 'bg-primary/20'}
          `}>
            {message.icon}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="text-sm font-medium">{message.title}</h4>
              <Badge variant="secondary" className="text-xs">
                {votesUsed}/{maxVotes}
              </Badge>
            </div>
            
            <p className="text-xs text-muted-foreground mb-2">
              {message.description}
            </p>
            
            <Progress 
              value={progressPercentage} 
              className="h-2 mb-2"
            />
            
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={onSignUp}
                className="gradient-primary text-white text-xs h-7"
              >
                ✨ Registrarme
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsDismissed(true)}
                className="h-7 px-2"
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}