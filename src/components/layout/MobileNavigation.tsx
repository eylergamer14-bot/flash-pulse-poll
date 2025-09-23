import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Home, TrendingUp, Plus, Building2, User, BarChart3, Zap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface MobileNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function MobileNavigation({ activeTab, onTabChange }: MobileNavigationProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const { isGuest, profile } = useAuth();

  const handleCreateClick = () => {
    if (isGuest) {
      // TODO: Open auth modal
      return;
    }
    setIsCreateModalOpen(true);
  };

  const handleCreatePoll = () => {
    setIsCreateModalOpen(false);
    // TODO: Navigate to create poll page
    console.log('Create Poll');
  };

  const handleCreateVersus = () => {
    setIsCreateModalOpen(false);
    // TODO: Navigate to create versus page
    console.log('Create Versus');
  };

  const navItems = [
    { id: 'feed', icon: Home, label: 'Feed' },
    { id: 'trending', icon: TrendingUp, label: 'Tendencias' },
    { id: 'create', icon: Plus, label: 'Crear', isFAB: true },
    { id: 'brands', icon: Building2, label: 'Marcas' },
    { id: 'profile', icon: User, label: 'Perfil' },
  ];

  // Add admin tab if user is admin
  if (profile?.is_admin) {
    navItems.push({ id: 'admin', icon: BarChart3, label: 'Admin' });
  }

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden">
        <div className="glass-nav bg-background/95 backdrop-blur-md border-t border-border">
          <div className="grid grid-cols-5 h-16">
            {navItems.slice(0, 5).map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              
              if (item.isFAB) {
                return (
                  <div key={item.id} className="flex items-center justify-center">
                    <Button
                      size="lg"
                      onClick={handleCreateClick}
                      className="fab-brand rounded-full w-14 h-14 shadow-2xl"
                    >
                      <Icon className="w-6 h-6" />
                    </Button>
                  </div>
                );
              }
              
              return (
                <Button
                  key={item.id}
                  variant="ghost"
                  size="sm"
                  onClick={() => onTabChange(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 h-full rounded-none ${
                    isActive ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-xs font-medium">{item.label}</span>
                </Button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Create Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle className="text-center text-xl font-bold">
            ¿Qué quieres crear?
          </DialogTitle>
          
          <div className="grid gap-4 mt-6">
            <Button
              onClick={handleCreatePoll}
              className="h-20 flex flex-col gap-2 gradient-primary"
              size="lg"
            >
              <BarChart3 className="w-8 h-8" />
              <span className="font-semibold">Encuesta</span>
              <span className="text-xs opacity-90">Múltiples opciones</span>
            </Button>
            
            <Button
              onClick={handleCreateVersus}
              className="h-20 flex flex-col gap-2 gradient-accent"
              size="lg"
            >
              <Zap className="w-8 h-8" />
              <span className="font-semibold">Versus</span>
              <span className="text-xs opacity-90">Cara a cara épico</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}