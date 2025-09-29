import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Menu, Tag, Clock, Trophy, BarChart3, Home, TrendingUp, Zap, MapPin, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface TabletDrawerNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function TabletDrawerNav({ activeTab, onTabChange }: TabletDrawerNavProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { profile, user, isAdmin } = useAuth();

  const mainNavItems = [
    { id: 'feed', icon: Home, label: 'Feed' },
    { id: 'trending', icon: TrendingUp, label: 'Tendencias' },
    { id: 'versus', icon: Zap, label: 'Versus' },
    { id: 'map', icon: MapPin, label: 'Mapa' },
  ];

  const sidebarItems = [
    { id: 'categories', icon: Tag, label: 'Categorías' },
    ...(user ? [{ id: 'history', icon: Clock, label: 'Mi Historial' }] : []),
    { id: 'rewards', icon: Trophy, label: 'Recompensas' },
    { id: 'leaderboard', icon: BarChart3, label: 'Leaderboard' },
  ];

  // Add admin tab if user is admin
  if (profile?.is_admin || isAdmin) {
    mainNavItems.push({ id: 'admin', icon: Shield, label: 'Admin' });
  }

  const handleItemClick = (tabId: string) => {
    onTabChange(tabId);
    setIsOpen(false);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="md:flex lg:hidden">
          <Menu className="w-5 h-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80" aria-describedby="tablet-nav-description">
        <SheetHeader>
          <SheetTitle className="flex items-center space-x-2">
            <img src="/logo.png" alt="FlashPolls" className="w-8 h-8" />
            <span className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              FlashPolls
            </span>
          </SheetTitle>
          <p id="tablet-nav-description" className="sr-only">
            Menú de navegación principal con acceso a feed, tendencias, versus, mapa y herramientas
          </p>
        </SheetHeader>
        
        <div className="mt-6 space-y-6">
          {/* Main Navigation */}
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-3">Navegación Principal</h3>
            <div className="space-y-1">
              {mainNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                
                return (
                  <Button
                    key={item.id}
                    variant={isActive ? 'default' : 'ghost'}
                    className={`w-full justify-start ${
                      isActive 
                        ? 'gradient-primary text-white' 
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                    onClick={() => handleItemClick(item.id)}
                  >
                    <Icon className="w-4 h-4 mr-3" />
                    {item.label}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Sidebar Items */}
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-3">Herramientas</h3>
            <div className="space-y-1">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                
                return (
                  <Button
                    key={item.id}
                    variant={isActive ? 'default' : 'ghost'}
                    className={`w-full justify-start ${
                      isActive 
                        ? 'gradient-primary text-white' 
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                    onClick={() => handleItemClick(item.id)}
                  >
                    <Icon className="w-4 h-4 mr-3" />
                    {item.label}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}