import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />;
}

// Poll Card Skeleton
function PollCardSkeleton() {
  return (
    <div className="glass-card p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start space-x-3">
        <Skeleton className="w-10 h-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
        <Skeleton className="h-4 w-8" />
      </div>
      
      {/* Title */}
      <div className="space-y-2">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      
      {/* Options */}
      <div className="space-y-3">
        <Skeleton className="h-12 w-full rounded-lg" />
        <Skeleton className="h-12 w-full rounded-lg" />
      </div>
      
      {/* Actions */}
      <div className="flex items-center justify-between pt-3">
        <div className="flex space-x-4">
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-8 w-16" />
        </div>
        <Skeleton className="h-8 w-8" />
      </div>
    </div>
  );
}

// Versus Card Skeleton
function VersusCardSkeleton() {
  return (
    <div className="glass-card overflow-hidden">
      {/* Header */}
      <div className="bg-muted p-4">
        <div className="flex items-center justify-between mb-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-12" />
        </div>
        <Skeleton className="h-5 w-3/4" />
      </div>
      
      {/* Battle */}
      <div className="grid grid-cols-2 min-h-[160px]">
        <Skeleton className="h-full" />
        <Skeleton className="h-full" />
      </div>
      
      {/* Footer */}
      <div className="p-4 space-y-3">
        <div className="flex items-center space-x-3">
          <Skeleton className="w-8 h-8 rounded-full" />
          <div className="space-y-1">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex space-x-4">
            <Skeleton className="h-8 w-12" />
            <Skeleton className="h-8 w-12" />
          </div>
          <Skeleton className="h-8 w-8" />
        </div>
      </div>
    </div>
  );
}

export { Skeleton, PollCardSkeleton, VersusCardSkeleton };
