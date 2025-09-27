import React, { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown, X } from 'lucide-react';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  snapPoints?: number[];
  initialSnap?: number;
  title?: string;
}

export function BottomSheet({ 
  isOpen, 
  onClose, 
  children, 
  snapPoints = [0.3, 0.7, 0.9], 
  initialSnap = 1,
  title 
}: BottomSheetProps) {
  const [currentSnap, setCurrentSnap] = useState(initialSnap);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartY, setDragStartY] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsDragging(true);
    setDragStartY(e.touches[0].clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !sheetRef.current) return;
    
    const deltaY = e.touches[0].clientY - dragStartY;
    const newHeight = Math.max(0, snapPoints[currentSnap] * window.innerHeight - deltaY);
    const newSnapIndex = snapPoints.findIndex(snap => 
      Math.abs(newHeight - snap * window.innerHeight) < 50
    );
    
    if (newSnapIndex !== -1 && newSnapIndex !== currentSnap) {
      setCurrentSnap(newSnapIndex);
      navigator.vibrate?.(25);
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 animate-fade-in"
        onClick={onClose}
      />
      
      {/* Sheet */}
      <div
        ref={sheetRef}
        className={cn(
          "absolute bottom-0 left-0 right-0 bg-card rounded-t-2xl",
          "transform transition-transform duration-300 ease-out",
          isDragging ? "transition-none" : ""
        )}
        style={{
          height: `${snapPoints[currentSnap] * 100}vh`,
          transform: isOpen ? 'translateY(0)' : 'translateY(100%)'
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-12 h-1 bg-muted rounded-full" />
        </div>
        
        {/* Header */}
        {title && (
          <div className="flex items-center justify-between px-4 py-2 border-b border-border">
            <h3 className="text-lg font-semibold">{title}</h3>
            <button
              onClick={onClose}
              className="p-1 hover:bg-muted rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {children}
        </div>
      </div>
    </div>
  );
}

interface SwipeableTabsProps {
  tabs: Array<{ id: string; label: string; content: React.ReactNode }>;
  activeTab: string;
  onTabChange: (tabId: string) => void;
  className?: string;
}

export function SwipeableTabs({ tabs, activeTab, onTabChange, className }: SwipeableTabsProps) {
  const [startX, setStartX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const activeIndex = tabs.findIndex(tab => tab.id === activeTab);

  const handleTouchStart = (e: React.TouchEvent) => {
    setStartX(e.touches[0].clientX);
    setIsDragging(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!isDragging) return;
    
    const endX = e.changedTouches[0].clientX;
    const deltaX = startX - endX;
    const threshold = 50;

    if (Math.abs(deltaX) > threshold) {
      if (deltaX > 0 && activeIndex < tabs.length - 1) {
        // Swipe left - next tab
        onTabChange(tabs[activeIndex + 1].id);
        navigator.vibrate?.(25);
      } else if (deltaX < 0 && activeIndex > 0) {
        // Swipe right - previous tab
        onTabChange(tabs[activeIndex - 1].id);
        navigator.vibrate?.(25);
      }
    }
    
    setIsDragging(false);
  };

  return (
    <div className={cn('w-full', className)}>
      {/* Tab Headers */}
      <div className="flex border-b border-border bg-background sticky top-0 z-10">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              'flex-1 px-4 py-3 text-sm font-medium transition-all duration-200',
              'hover:bg-muted/50 active:bg-muted relative',
              tab.id === activeTab
                ? 'text-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {tab.label}
            {tab.id === activeTab && (
              <div 
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary
                           animate-slide-in-right"
              />
            )}
          </button>
        ))}
      </div>
      
      {/* Tab Content */}
      <div
        className="relative overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{
            transform: `translateX(-${activeIndex * 100}%)`,
            width: `${tabs.length * 100}%`
          }}
        >
          {tabs.map(tab => (
            <div key={tab.id} className="w-full flex-shrink-0 px-4 py-4">
              {tab.content}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface PullToRefreshProps {
  onRefresh: () => Promise<void>;
  children: React.ReactNode;
  className?: string;
}

export function PullToRefresh({ onRefresh, children, className }: PullToRefreshProps) {
  const [isPulling, setIsPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const startY = useRef(0);

  const threshold = 80;

  const handleTouchStart = (e: TouchEvent) => {
    if (window.scrollY === 0) {
      startY.current = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (window.scrollY > 0 || isRefreshing) return;
    
    const currentY = e.touches[0].clientY;
    const deltaY = currentY - startY.current;
    
    if (deltaY > 0) {
      e.preventDefault();
      setIsPulling(true);
      setPullDistance(Math.min(deltaY * 0.5, threshold * 1.5));
    }
  };

  const handleTouchEnd = async () => {
    if (pullDistance >= threshold && !isRefreshing) {
      setIsRefreshing(true);
      navigator.vibrate?.(50);
      
      try {
        await onRefresh();
      } finally {
        setIsRefreshing(false);
      }
    }
    
    setIsPulling(false);
    setPullDistance(0);
  };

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
  }, [pullDistance, isRefreshing]);

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Pull indicator */}
      <div
        className={cn(
          'absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-full',
          'flex items-center justify-center w-10 h-10 bg-primary rounded-full',
          'text-primary-foreground transition-all duration-200 z-10',
          isPulling || isRefreshing ? 'opacity-100' : 'opacity-0'
        )}
        style={{
          transform: `translateX(-50%) translateY(${Math.max(-40, -pullDistance)}px)`,
        }}
      >
        {isRefreshing ? (
          <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent 
                         rounded-full animate-spin" />
        ) : pullDistance >= threshold ? (
          '↻'
        ) : (
          '↓'
        )}
      </div>
      
      {/* Content */}
      <div
        style={{
          transform: isPulling ? `translateY(${pullDistance * 0.3}px)` : undefined,
          transition: isPulling ? 'none' : 'transform 0.3s ease-out',
        }}
      >
        {children}
      </div>
    </div>
  );
}