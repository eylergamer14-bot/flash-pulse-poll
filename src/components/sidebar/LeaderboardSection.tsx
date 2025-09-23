import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Trophy, Crown, Medal, Award } from 'lucide-react';
import { useLeaderboard } from '@/hooks/useSidebarData';
import { Skeleton } from '@/components/ui/skeleton';

export function LeaderboardSection() {
  const { leaderboard, loading } = useLeaderboard();

  if (loading) {
    return (
      <div className="p-4 space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="h-6 w-6 rounded-full" />
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-4 w-20 mb-1" />
              <Skeleton className="h-3 w-16" />
            </div>
            <Skeleton className="h-5 w-8" />
          </div>
        ))}
      </div>
    );
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="h-4 w-4 text-yellow-500" />;
      case 2:
        return <Medal className="h-4 w-4 text-gray-400" />;
      case 3:
        return <Award className="h-4 w-4 text-amber-600" />;
      default:
        return (
          <div className="h-4 w-4 rounded-full bg-muted flex items-center justify-center">
            <span className="text-xs font-medium">{rank}</span>
          </div>
        );
    }
  };

  const getRankBadgeVariant = (rank: number) => {
    switch (rank) {
      case 1:
        return "default";
      case 2:
        return "secondary";
      case 3:
        return "outline";
      default:
        return "secondary";
    }
  };

  return (
    <div className="p-4">
      <div className="space-y-3">
        {leaderboard.slice(0, 10).map((user, index) => {
          const rank = index + 1;
          return (
            <div key={user.id} className="flex items-center gap-3">
              <div className="flex items-center justify-center w-6">
                {getRankIcon(rank)}
              </div>
              
              <Avatar className="h-8 w-8">
                <AvatarImage src={user.avatar_url} />
                <AvatarFallback className="text-xs">
                  {user.display_name?.charAt(0) || user.username.charAt(0)}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">
                    {user.display_name || user.username}
                  </p>
                  {user.is_verified && (
                    <div className="h-3 w-3 rounded-full bg-primary flex items-center justify-center">
                      <div className="h-1.5 w-1.5 rounded-full bg-white" />
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {user.polls_count} encuestas
                  </span>
                  <span className="text-xs text-muted-foreground">•</span>
                  <span className="text-xs text-muted-foreground">
                    {user.votes_count} votos
                  </span>
                </div>
              </div>
              
              <Badge variant={getRankBadgeVariant(rank)} className="text-xs">
                {user.score}
              </Badge>
            </div>
          );
        })}
      </div>

      {leaderboard.length === 0 && (
        <div className="text-center py-8">
          <Trophy className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground">
            Sin datos del leaderboard
          </p>
        </div>
      )}
    </div>
  );
}