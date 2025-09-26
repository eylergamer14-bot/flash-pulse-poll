import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Trophy, Crown, Medal, Award } from 'lucide-react';
import { useLeaderboard } from '@/hooks/useSidebarData';
import { Skeleton } from '@/components/ui/skeleton';
export function LeaderboardSection() {
  const {
    leaderboard,
    loading
  } = useLeaderboard();
  if (loading) {
    return <div className="p-4 space-y-3">
        {[1, 2, 3, 4, 5].map(i => <div key={i} className="flex items-center gap-3">
            <Skeleton className="h-6 w-6 rounded-full" />
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-4 w-20 mb-1" />
              <Skeleton className="h-3 w-16" />
            </div>
            <Skeleton className="h-5 w-8" />
          </div>)}
      </div>;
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
        return <div className="h-4 w-4 rounded-full bg-muted flex items-center justify-center">
            <span className="text-xs font-medium">{rank}</span>
          </div>;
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
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Trophy className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Leaderboard</h3>
      </div>
      
      {leaderboard.map((user, index) => (
        <div key={user.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
          <div className="flex items-center justify-center">
            {getRankIcon(index + 1)}
          </div>
          
          <Avatar className="h-10 w-10">
            <AvatarImage src={user.avatar_url || ''} alt={user.display_name || user.username} />
            <AvatarFallback>
              {(user.display_name || user.username).charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">
              {user.display_name || user.username}
            </p>
            <p className="text-sm text-muted-foreground">
              {user.polls_count} encuestas • {user.votes_count} votos
            </p>
          </div>
          
          <Badge variant={getRankBadgeVariant(index + 1)} className="shrink-0">
            #{index + 1}
          </Badge>
        </div>
      ))}
      
      {leaderboard.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <Trophy className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>No hay datos de ranking aún</p>
        </div>
      )}
    </div>
  );
}