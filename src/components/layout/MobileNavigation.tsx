import { Button } from '@/components/ui/button';
import { Home, TrendingUp, User, Plus, MapPin } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ProfileMenu } from './ProfileMenu';
import { useBreakpoint } from '@/hooks/use-mobile';

interface MobileNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onCreateClick: () => void;
  onAuthClick: () => void;
}

export function MobileNavigation({ activeTab, onTabChange, onCreateClick, onAuthClick }: MobileNavigationProps) {
  const { profile, user } = useAuth();
  const breakpoint = useBreakpoint();

  const tabs = [
    { id: 'feed', icon: Home, label: 'Feed' },
    { id: 'trending', icon: TrendingUp, label: 'Tendencias' },
    { id: 'create', icon: Plus, label: 'Crear', isCenter: true },
    { id: 'map', icon: MapPin, label: 'Mapa' },
    { id: 'avatar', icon: User, label: 'Perfil', isProfileMenu: true }
  ];

  // Show bottom navigation for mobile and tablet vertical
  const showBottomNav = breakpoint === 'mobile' || breakpoint === 'tablet-vertical';
  
  if (!showBottomNav) return null;

  return (
    <>
      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 glass-nav h-20">
        <div className="flex items-center justify-center h-full px-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const isCenter = tab.isCenter;
            const isProfileMenu = tab.isProfileMenu;
            
            if (isProfileMenu) {
              return (
                <ProfileMenu 
                  key={tab.id}
                  onTabChange={onTabChange}
                  onAuthClick={onAuthClick}
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`flex flex-col items-center space-y-1 h-auto transition-all flex-1 py-3 px-2 rounded-lg ${
                      isActive ? 'text-primary bg-primary/5' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${isActive ? 'text-primary' : ''}`} />
                    <span className="text-xs font-medium">{tab.label}</span>
                  </Button>
                </ProfileMenu>
              );
            }
            
            return (
              <Button
                key={tab.id}
                variant="ghost"
                size="sm"
                onClick={tab.id === 'create' ? onCreateClick : () => onTabChange(tab.id)}
                className={`flex flex-col items-center space-y-1 h-auto transition-all ${
                  isCenter 
                    ? 'w-16 h-16 mx-4 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg animate-pulse' 
                    : `flex-1 py-3 px-2 rounded-lg ${isActive ? 'text-primary bg-primary/5' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'}`
                }`}
              >
                <Icon className={`${isCenter ? 'w-6 h-6' : 'w-5 h-5'} ${isActive && !isCenter ? 'text-primary' : ''}`} />
                <span className={`text-xs font-medium ${isCenter ? 'sr-only' : ''}`}>{tab.label}</span>
              </Button>
            );
          })}
        </div>
      </nav>
    </>
  );
}