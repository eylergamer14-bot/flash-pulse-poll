import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';

interface LoadingSkeletonProps {
  type?: 'card' | 'list' | 'table' | 'form';
  itemCount?: number;
  className?: string;
}

export function LoadingSkeleton({ type = 'card', itemCount = 3, className }: LoadingSkeletonProps) {
  switch (type) {
    case 'card':
      return (
        <div className={`space-y-4 ${className}`}>
          {Array.from({ length: itemCount }).map((_, i) => (
            <Card key={i} className="animate-fade-in">
              <CardContent className="p-6">
                <div className="space-y-3">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      );
      
    case 'list':
      return (
        <div className={`space-y-2 ${className}`}>
          {Array.from({ length: itemCount }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-lg border animate-fade-in">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="space-y-1 flex-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      );
      
    case 'table':
      return (
        <div className={`space-y-2 ${className}`}>
          <div className="grid grid-cols-4 gap-4 p-3 border-b">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </div>
          {Array.from({ length: itemCount }).map((_, i) => (
            <div key={i} className="grid grid-cols-4 gap-4 p-3 animate-fade-in">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      );
      
    case 'form':
      return (
        <div className={`space-y-4 ${className}`}>
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-20 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-10 w-full" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
      );
      
    default:
      return (
        <div className={`flex items-center justify-center py-8 ${className}`}>
          <Skeleton className="h-6 w-32" />
        </div>
      );
  }
}