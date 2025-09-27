import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

interface InfiniteScrollTriggerProps {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  rootMargin?: string;
}

export function InfiniteScrollTrigger({
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  rootMargin = '100px'
}: InfiniteScrollTriggerProps) {
  const triggerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting) {
          fetchNextPage();
        }
      },
      {
        rootMargin,
        threshold: 0.1
      }
    );

    observer.observe(trigger);

    return () => {
      if (trigger) {
        observer.unobserve(trigger);
      }
    };
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, rootMargin]);

  if (!hasNextPage && !isFetchingNextPage) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>¡Has llegado al final! 🎉</p>
        <p className="text-sm mt-1">No hay más encuestas por mostrar</p>
      </div>
    );
  }

  return (
    <div ref={triggerRef} className="flex justify-center py-6">
      {isFetchingNextPage ? (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Cargando más encuestas...</span>
        </div>
      ) : hasNextPage ? (
        <Button 
          variant="outline" 
          onClick={fetchNextPage}
          className="min-w-[120px]"
        >
          Cargar más
        </Button>
      ) : null}
    </div>
  );
}