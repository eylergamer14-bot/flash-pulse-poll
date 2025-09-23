import { Button } from '@/components/ui/button';
import { Home, TrendingUp, User, Plus, Shield, MapPin } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface MobileNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onCreateClick: () => void;
  onAuthClick: () => void;
}

export function MobileNavigation({ activeTab, onTabChange, onCreateClick, onAuthClick }: MobileNavigationProps) {
  const { profile, user } = useAuth();

  const tabs = [
    { id: 'feed', icon: Home, label: 'Feed' },
    { id: 'trending', icon: TrendingUp, label: 'Tendencias' },
    { id: 'create', icon: Plus, label: 'Crear', isCenter: true },
    { id: 'map', icon: MapPin, label: 'Mapa' },
    { id: 'profile', icon: User, label: 'Perfil' }
  ];

  return (
    <>
      {/* Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-nav h-20">
        <div className="flex items-center justify-center h-full px-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const isCenter = tab.isCenter;
            
            return (
              <Button
                key={tab.id}
                variant="ghost"
                size="sm"
                onClick={tab.id === 'create' ? onCreateClick : (tab.id === 'profile' && !user) ? onAuthClick : () => onTabChange(tab.id)}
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
          
          {/* Admin tab if user is admin */}
          {profile?.is_admin && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onTabChange('admin')}
              className={`absolute -top-16 right-4 flex flex-col items-center space-y-1 h-auto py-2 px-3 rounded-lg ${
                activeTab === 'admin' ? 'text-primary bg-primary/10' : 'text-muted-foreground bg-background/80'
              }`}
            >
              <Shield className={`w-4 h-4 ${activeTab === 'admin' ? 'text-primary' : ''}`} />
              <span className="text-xs">Admin</span>
            </Button>
          )}
        </div>
      </nav>
    </>
  );
}