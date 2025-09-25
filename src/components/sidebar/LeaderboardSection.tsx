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
  return;
}