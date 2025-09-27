import { PollCardSkeleton } from './PollCardSkeleton';
import { Skeleton } from '@/components/ui/skeleton';

interface FeedSkeletonProps {
  itemCount?: number;
  showGlobalDaily?: boolean;
}

export function FeedSkeleton({ itemCount = 3, showGlobalDaily = false }: FeedSkeletonProps) {
  return (
    <div className="space-y-6">
      {/* Global Daily Skeleton */}
      {showGlobalDaily && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Skeleton className="h-6 w-6 rounded" />
            <Skeleton className="h-6 w-32" />
          </div>
          <PollCardSkeleton />
        </div>
      )}
      
      {/* Regular Feed Items */}
      <div className="space-y-6">
        {Array.from({ length: itemCount }).map((_, i) => (
          <PollCardSkeleton key={i} />
        ))}
      </div>
      
      {/* Load more skeleton */}
      <div className="flex justify-center py-4">
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>
    </div>
  );
}