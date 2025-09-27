import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useBreakpoint } from '@/hooks/use-mobile';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { GestureHandler } from '@/components/ui/gesture-handler';
import { useRippleEffect, useHoverDelay } from '@/hooks/useAdvancedInteractions';
import { 
  Home, TrendingUp, Zap, Hash, Users, Plus,
  Trophy, Map, Building2, Settings 
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface EnhancedMobileNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onCreateClick: () => void;
  onAuthClick: () => void;
}

export function EnhancedMobileNavigation({
  activeTab,
  onTabChange,
  onCreateClick,
  onAuthClick
}: EnhancedMobileNavigationProps) {
  const { user } = useAuth();
  const breakpoint = useBreakpoint();
  const [currentSwipeTab, setCurrentSwipeTab] = useState(activeTab);
  const createRipple = useRippleEffect();
  
  // Don't render on desktop
  if (breakpoint !== 'mobile' && breakpoint !== 'tablet-vertical') {
    return null;
  }

  const tabs = [
    { id: 'feed', icon: Home, label: 'Inicio' },
    { id: 'trending', icon: TrendingUp, label: 'Trending' },
    { id: 'versus', icon: Zap, label: 'Versus' },
    { id: 'categories', icon: Hash, label: 'Categorías' },
    { id: 'leaderboard', icon: Trophy, label: 'Ranking' },
  ];

  const handleSwipeLeft = () => {
    const currentIndex = tabs.findIndex(tab => tab.id === activeTab);
    const nextIndex = Math.min(currentIndex + 1, tabs.length - 1);
    if (nextIndex !== currentIndex) {
      onTabChange(tabs[nextIndex].id);
      setCurrentSwipeTab(tabs[nextIndex].id);
    }
  };

  const handleSwipeRight = () => {
    const currentIndex = tabs.findIndex(tab => tab.id === activeTab);
    const prevIndex = Math.max(currentIndex - 1, 0);
    if (prevIndex !== currentIndex) {
      onTabChange(tabs[prevIndex].id);
      setCurrentSwipeTab(tabs[prevIndex].id);
    }
  };

  return (
    <GestureHandler
      onSwipeLeft={handleSwipeLeft}
      onSwipeRight={handleSwipeRight}
      className="fixed bottom-0 left-0 right-0 z-40"
    >
      <nav className="bg-background/95 backdrop-blur-md border-t border-border
                     px-2 py-2 animate-slide-up">
        <div className="flex items-center justify-around max-w-md mx-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            
            return (
              <TabButton
                key={tab.id}
                isActive={isActive}
                onClick={() => onTabChange(tab.id)}
                onRipple={createRipple}
                aria-label={tab.label}
              >
                <Icon className={cn(
                  'w-5 h-5 transition-all duration-200',
                  isActive ? 'text-primary scale-110' : 'text-muted-foreground'
                )} />
                <span className={cn(
                  'text-xs mt-1 font-medium transition-all duration-200',
                  isActive ? 'text-primary opacity-100' : 'text-muted-foreground opacity-70'
                )}>
                  {tab.label}
                </span>
              </TabButton>
            );
          })}
          
          {/* Floating Create Button */}
          <div className="relative">
            <Button
              onClick={(e) => {
                createRipple(e);
                onCreateClick();
              }}
              className="w-14 h-14 rounded-2xl gradient-brand text-white shadow-lg
                         hover:shadow-xl hover:scale-105 active:scale-95
                         transition-all duration-200 border-2 border-background"
              aria-label="Crear encuesta"
            >
              <Plus className="w-6 h-6" />
            </Button>
            {/* Pulse glow effect */}
            <div className="absolute inset-0 rounded-2xl bg-primary/20 
                           animate-pulse-glow pointer-events-none" />
          </div>
          
          {/* Profile */}
          <div className="relative">
            <ProfileMenu onTabChange={onTabChange} onAuthClick={onAuthClick}>
              <TabButton
                isActive={activeTab === 'profile'}
                onClick={() => {}}
                onRipple={createRipple}
                aria-label="Perfil"
              >
                <Users className={cn(
                  'w-5 h-5 transition-all duration-200',
                  activeTab === 'profile' ? 'text-primary scale-110' : 'text-muted-foreground'
                )} />
                <span className={cn(
                  'text-xs mt-1 font-medium transition-all duration-200',
                  activeTab === 'profile' ? 'text-primary opacity-100' : 'text-muted-foreground opacity-70'
                )}>
                  Perfil
                </span>
              </TabButton>
            </ProfileMenu>
          </div>
        </div>
        
        {/* Active tab indicator */}
        <div className="flex justify-center mt-2">
          <div className="flex space-x-1">
            {tabs.map((tab) => (
              <div
                key={tab.id}
                className={cn(
                  'w-1 h-1 rounded-full transition-all duration-300',
                  tab.id === activeTab 
                    ? 'bg-primary w-6' 
                    : 'bg-muted-foreground/30'
                )}
              />
            ))}
          </div>
        </div>
      </nav>
    </GestureHandler>
  );
}

interface TabButtonProps {
  isActive: boolean;
  onClick: () => void;
  onRipple: (e: React.MouseEvent<HTMLButtonElement>) => void;
  children: React.ReactNode;
  'aria-label': string;
}

function TabButton({ isActive, onClick, onRipple, children, ...props }: TabButtonProps) {
  const { isHovered, handleMouseEnter, handleMouseLeave } = useHoverDelay(100);
  
  return (
    <button
      className={cn(
        'flex flex-col items-center justify-center p-3 rounded-xl',
        'relative overflow-hidden transition-all duration-200',
        'hover:bg-muted/50 active:bg-muted focus-visible-only',
        'touch-manipulation select-none min-w-[4rem]',
        isActive && 'bg-primary/10'
      )}
      onClick={(e) => {
        onRipple(e);
        onClick();
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      {/* Hover effect background */}
      <div className={cn(
        'absolute inset-0 bg-primary/5 rounded-xl transition-opacity duration-200',
        isHovered ? 'opacity-100' : 'opacity-0'
      )} />
      
      <div className="relative z-10 flex flex-col items-center">
        {children}
      </div>
      
      {/* Active indicator */}
      {isActive && (
        <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2
                       w-1 h-1 bg-primary rounded-full animate-pulse" />
      )}
    </button>
  );
}