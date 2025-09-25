import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Clock, Vote, BarChart3, ChevronRight } from 'lucide-react';
import { useUserHistory } from '@/hooks/useSidebarData';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';

interface UserHistorySectionProps {
  onShowHistory: () => void;
}

export function UserHistorySection({ onShowHistory }: UserHistorySectionProps) {
  const { history, loading } = useUserHistory();
  const { user, isGuest } = useAuth();

  // Debug logging
  console.log('UserHistorySection - isGuest:', isGuest, 'user:', user);

  // Multiple security checks to ensure guest users see nothing
  if (isGuest || !user) {
    return null;
  }

  // Additional safety check
  if (!user?.id) {
    return null;
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="p-4">
          <div className="grid grid-cols-2 gap-4 mb-4">
            <Card className="p-3">
              <div className="flex items-center gap-2 mb-1">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-16" />
              </div>
              <Skeleton className="h-6 w-8" />
            </Card>
            <Card className="p-3">
              <div className="flex items-center gap-2 mb-1">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-6 w-8" />
            </Card>
          </div>
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Quick Stats */}
      <div className="p-4">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Card className="p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Vote className="h-3 w-3" />
              <span>Votos</span>
            </div>
            <div className="text-lg font-semibold">
              {history.totalVotes}
            </div>
          </Card>
          
          <Card className="p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <BarChart3 className="h-3 w-3" />
              <span>Creadas</span>
            </div>
            <div className="text-lg font-semibold">
              {history.totalCreated}
            </div>
          </Card>
        </div>

        <Button 
          variant="outline" 
          size="sm" 
          className="w-full justify-between"
          onClick={() => window.location.href = '/profile'}
        >
          <span className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Ver Perfil Completo
          </span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Recent Activity */}
      {(history.votedPolls.length > 0 || history.createdPolls.length > 0) && (
        <div className="px-4 pb-4">
          <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Actividad Reciente
          </h4>
          <div className="space-y-2">
            {history.votedPolls.slice(0, 3).map((poll) => (
              <div key={poll.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">
                    {poll.title}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">
                      Votada
                    </Badge>
                    <Badge variant="secondary" className="text-xs capitalize">
                      {poll.category}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
            
            {history.createdPolls.slice(0, 2).map((poll) => (
              <div key={poll.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">
                    {poll.title}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="default" className="text-xs">
                      Creada
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {poll.votes_count} votos
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}