import React from 'react';
import { cn } from '@/lib/utils';
import { LoadingOverlay } from '@/components/ui/loading-states';
import { GestureHandler } from '@/components/ui/gesture-handler';
import { PullToRefresh } from '@/components/ui/mobile-optimized';

interface OptimizedLayoutProps {
  children: React.ReactNode;
  isLoading?: boolean;
  loadingMessage?: string;
  onRefresh?: () => Promise<void>;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  className?: string;
  enableGestures?: boolean;
  enablePullToRefresh?: boolean;
}

export function OptimizedLayout({
  children,
  isLoading = false,
  loadingMessage,
  onRefresh,
  onSwipeLeft,
  onSwipeRight,
  className,
  enableGestures = true,
  enablePullToRefresh = false,
}: OptimizedLayoutProps) {
  const content = (
    <LoadingOverlay isLoading={isLoading} message={loadingMessage}>
      <div className={cn(
        'min-h-screen bg-gradient-to-br from-background to-surface',
        'smooth-scroll touch-manipulation',
        className
      )}>
        {children}
      </div>
    </LoadingOverlay>
  );

  if (enablePullToRefresh && onRefresh) {
    return (
      <PullToRefresh onRefresh={onRefresh}>
        {enableGestures ? (
          <GestureHandler
            onSwipeLeft={onSwipeLeft}
            onSwipeRight={onSwipeRight}
          >
            {content}
          </GestureHandler>
        ) : (
          content
        )}
      </PullToRefresh>
    );
  }

  if (enableGestures) {
    return (
      <GestureHandler
        onSwipeLeft={onSwipeLeft}
        onSwipeRight={onSwipeRight}
      >
        {content}
      </GestureHandler>
    );
  }

  return content;
}