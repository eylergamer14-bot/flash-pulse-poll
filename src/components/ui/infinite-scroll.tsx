import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

interface InfiniteScrollProps {
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
  className?: string;
}

export function InfiniteScroll({ hasMore, loading, onLoadMore, className }: InfiniteScrollProps) {
  const observerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const target = entries[0];
        if (target.isIntersecting && hasMore && !loading) {
          onLoadMore();
        }
      },
      {
        root: null,
        rootMargin: '100px',
        threshold: 0.1,
      }
    );

    const currentRef = observerRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [hasMore, loading, onLoadMore]);

  if (!hasMore && !loading) {
    return (
      <div className={`text-center py-8 text-muted-foreground ${className}`}>
        <p>Has visto todas las encuestas disponibles</p>
      </div>
    );
  }

  return (
    <div ref={observerRef} className={`text-center py-6 ${className}`}>
      {loading && (
        <div className="flex items-center justify-center space-x-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-muted-foreground">Cargando más encuestas...</span>
        </div>
      )}
      {hasMore && !loading && (
        <Button 
          variant="outline" 
          onClick={onLoadMore}
          className="mx-auto"
        >
          Cargar más encuestas
        </Button>
      )}
    </div>
  );
}