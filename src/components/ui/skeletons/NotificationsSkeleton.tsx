import { Skeleton } from '@/components/ui/skeleton';

interface NotificationsSkeletonProps {
  itemCount?: number;
}

export function NotificationsSkeleton({ itemCount = 5 }: NotificationsSkeletonProps) {
  return (
    <div className="space-y-3">
      {Array.from({ length: itemCount }).map((_, i) => (
        <div key={i} className="flex items-start gap-3 p-3 rounded-lg border animate-fade-in">
          <Skeleton className="h-8 w-8 rounded-full flex-shrink-0" />
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-12" />
            </div>
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}