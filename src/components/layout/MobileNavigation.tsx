import { Button } from '@/components/ui/button';
import { Home, TrendingUp, User, Plus, Shield, LogIn } from 'lucide-react';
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
    { 
      id: 'profile', 
      icon: user ? User : LogIn, 
      label: user ? 'Perfil' : 'Login',
      onClick: user ? () => onTabChange('profile') : onAuthClick
    }
  ];

  return (
    <>
      {/* Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-nav h-20">
        <div className="flex items-center justify-around h-full px-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <Button
                key={tab.id}
                variant="ghost"
                size="sm"
                onClick={tab.onClick || (() => onTabChange(tab.id))}
                className={`flex flex-col items-center space-y-1 h-auto py-3 px-4 rounded-lg transition-colors ${
                  isActive ? 'text-primary bg-primary/5' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-primary' : ''}`} />
                <span className="text-xs font-medium">{tab.label}</span>
              </Button>
            );
          })}
          
          {/* Admin tab if user is admin */}
          {profile?.is_admin && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onTabChange('admin')}
              className={`flex flex-col items-center space-y-1 h-auto py-2 ${
                activeTab === 'admin' ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <Shield className={`w-5 h-5 ${activeTab === 'admin' ? 'text-primary' : ''}`} />
              <span className="text-xs">Admin</span>
            </Button>
          )}
        </div>
      </nav>

      {/* Floating Action Button */}
      <Button
        onClick={onCreateClick}
        className="md:hidden fixed bottom-24 right-6 z-50 w-14 h-14 rounded-full fab-brand"
        size="lg"
      >
        <Plus className="w-6 h-6" />
      </Button>
    </>
  );
}