import { Button } from '@/components/ui/button';
import { Home, TrendingUp, User, Plus, MapPin, Building2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ProfileMenu } from './ProfileMenu';
import { useBreakpoint } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

interface MobileNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onCreateClick: () => void;
  onAuthClick: () => void;
}

export function MobileNavigation({ activeTab, onTabChange, onCreateClick, onAuthClick }: MobileNavigationProps) {
  const { user, isAdmin } = useAuth();
  const breakpoint = useBreakpoint();

  const tabs = [
    { id: 'feed', icon: Home, label: 'Feed' },
    { id: 'trending', icon: TrendingUp, label: 'Tendencias' },
    { id: 'create', icon: Plus, label: 'Crear', isCenter: true },
    { id: 'map', icon: MapPin, label: 'Mapa' },
    { id: 'brands', icon: Building2, label: 'Marcas' },
  ];

  // Only show for mobile and tablet-vertical
  const shouldShow = breakpoint === 'mobile' || breakpoint === 'tablet-vertical';
  
  if (!shouldShow) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 glass-nav border-t border-border/50 h-20">
      <div className="flex items-center justify-around h-full px-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const isCenter = tab.isCenter;
          
          return (
            <Button
              key={tab.id}
              variant="ghost"
              size="sm"
              onClick={tab.id === 'create' ? onCreateClick : () => onTabChange(tab.id)}
              className={cn(
                "flex flex-col items-center gap-1 h-auto p-2 min-w-0 flex-1 rounded-lg",
                "transition-all duration-200",
                isCenter && "w-14 h-14 mx-2 rounded-full bg-gradient-to-r from-primary to-primary-glow shadow-lg",
                isActive && !isCenter && "text-primary bg-primary/10",
                !isActive && !isCenter && "text-muted-foreground hover:text-primary hover:bg-accent/50"
              )}
            >
              <Icon className={cn(
                "transition-colors",
                isCenter ? "w-6 h-6 text-white" : "w-5 h-5",
                isActive && !isCenter && "text-primary"
              )} />
              
              <span className={cn(
                "text-xs font-medium",
                isCenter && "sr-only",
                isActive && !isCenter && "text-primary",
                !isActive && !isCenter && "text-muted-foreground"
              )}>
                {tab.label}
              </span>
            </Button>
          );
        })}
        
        {/* Profile Menu - Last item */}
        <div className="flex-1 flex justify-center">
          {user ? (
            <ProfileMenu 
              onTabChange={onTabChange}
              onAuthClick={onAuthClick}
            >
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "flex flex-col items-center gap-1 h-auto p-2 rounded-lg",
                  "transition-all duration-200",
                  activeTab === 'profile' && "text-primary bg-primary/10",
                  activeTab !== 'profile' && "text-muted-foreground hover:text-primary hover:bg-accent/50"
                )}
              >
                <User className="w-5 h-5" />
                <span className="text-xs font-medium">Perfil</span>
              </Button>
            </ProfileMenu>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={onAuthClick}
              className="flex flex-col items-center gap-1 h-auto p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-accent/50"
            >
              <User className="w-5 h-5" />
              <span className="text-xs font-medium">Login</span>
            </Button>
          )}
        </div>
      </div>
    </nav>
  );
}