import React, { useCallback, useRef, useState, useEffect } from 'react';

interface GestureHandlerProps {
  children: React.ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  onPullToRefresh?: () => void;
  onLongPress?: () => void;
  className?: string;
  enablePullToRefresh?: boolean;
  pullToRefreshThreshold?: number;
  swipeThreshold?: number;
}

export function GestureHandler({
  children,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
  onPullToRefresh,
  onLongPress,
  className = '',
  enablePullToRefresh = false,
  pullToRefreshThreshold = 80,
  swipeThreshold = 50,
}: GestureHandlerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const [isPulling, setIsPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const longPressTimerRef = useRef<NodeJS.Timeout>();

  const handleTouchStart = useCallback((e: TouchEvent) => {
    const touch = e.touches[0];
    startPosRef.current = { x: touch.clientX, y: touch.clientY };

    // Start long press timer
    if (onLongPress) {
      longPressTimerRef.current = setTimeout(() => {
        navigator.vibrate?.(50); // Haptic feedback
        onLongPress();
      }, 500);
    }
  }, [onLongPress]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!startPosRef.current) return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - startPosRef.current.x;
    const deltaY = touch.clientY - startPosRef.current.y;

    // Clear long press timer on move
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = undefined;
    }

    // Handle pull to refresh
    if (enablePullToRefresh && deltaY > 0 && window.scrollY === 0) {
      e.preventDefault();
      setIsPulling(true);
      setPullDistance(Math.min(deltaY, pullToRefreshThreshold * 1.5));
    }
  }, [enablePullToRefresh, pullToRefreshThreshold]);

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    if (!startPosRef.current) return;

    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - startPosRef.current.x;
    const deltaY = touch.clientY - startPosRef.current.y;

    // Clear long press timer
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = undefined;
    }

    // Handle pull to refresh
    if (isPulling && pullDistance >= pullToRefreshThreshold && onPullToRefresh) {
      navigator.vibrate?.(100); // Haptic feedback
      onPullToRefresh();
    }
    setIsPulling(false);
    setPullDistance(0);

    // Handle swipe gestures
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    if (absX > swipeThreshold || absY > swipeThreshold) {
      navigator.vibrate?.(25); // Light haptic feedback

      if (absX > absY) {
        // Horizontal swipe
        if (deltaX > 0 && onSwipeRight) {
          onSwipeRight();
        } else if (deltaX < 0 && onSwipeLeft) {
          onSwipeLeft();
        }
      } else {
        // Vertical swipe
        if (deltaY > 0 && onSwipeDown) {
          onSwipeDown();
        } else if (deltaY < 0 && onSwipeUp) {
          onSwipeUp();
        }
      }
    }

    startPosRef.current = null;
  }, [isPulling, pullDistance, pullToRefreshThreshold, onPullToRefresh, swipeThreshold, onSwipeRight, onSwipeLeft, onSwipeDown, onSwipeUp]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('touchstart', handleTouchStart, { passive: false });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: false });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);

  return (
    <div
      ref={containerRef}
      className={`relative ${className}`}
      style={{
        transform: isPulling ? `translateY(${pullDistance * 0.5}px)` : undefined,
        transition: isPulling ? 'none' : 'transform 0.3s ease-out',
      }}
    >
      {/* Pull to refresh indicator */}
      {enablePullToRefresh && isPulling && (
        <div
          className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-full
                     flex items-center justify-center w-8 h-8 bg-primary rounded-full
                     text-primary-foreground text-sm font-medium z-50
                     transition-all duration-200"
          style={{
            opacity: Math.min(pullDistance / pullToRefreshThreshold, 1),
            transform: `translateX(-50%) translateY(${Math.max(-32, -pullDistance * 0.3)}px)`,
          }}
        >
          {pullDistance >= pullToRefreshThreshold ? '↻' : '↓'}
        </div>
      )}
      
      {children}
    </div>
  );
}