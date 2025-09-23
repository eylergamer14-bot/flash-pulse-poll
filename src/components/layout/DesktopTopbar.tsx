import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { 
  Home, 
  TrendingUp, 
  Zap, 
  MapPin, 
  User, 
  Search, 
  Bell, 
  Settings, 
  Plus,
  BarChart3,
  Shield
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UnifiedAuthModal } from '@/components/auth/UnifiedAuthModal';
import { CreateContentModal } from '@/components/create/CreateContentModal';

interface DesktopTopbarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onSearch: (query: string) => void;
}

export function DesktopTopbar({ activeTab, onTabChange, onSearch }: DesktopTopbarProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user, profile, isGuest, signOut } = useAuth();

  const handleCreateClick = () => {
    if (isGuest) {
      setIsAuthModalOpen(true);
      return;
    }
    setIsCreateModalOpen(true);
  };

  const handleGuestContinue = () => {
    setIsAuthModalOpen(false);
    // User continues as guest, no further action needed
  };

  const handleCreatePoll = () => {
    setIsCreateModalOpen(false);
    console.log('Create Poll');
  };

  const handleCreateVersus = () => {
    setIsCreateModalOpen(false);
    console.log('Create Versus');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchQuery);
  };

  const navItems = [
    { id: 'feed', icon: Home, label: 'Feed' },
    { id: 'trending', icon: TrendingUp, label: 'Tendencias' },
    { id: 'versus', icon: Zap, label: 'Versus' },
    { id: 'map', icon: MapPin, label: 'Mapa' },
    { id: 'profile', icon: User, label: 'Perfil' },
  ];

  // Add admin tab if user is admin
  if (profile?.is_admin) {
    navItems.push({ id: 'admin', icon: Shield, label: 'Admin' });
  }

  return (
    <>
      <header className="hidden md:block fixed top-0 left-0 right-0 z-40">
        <div className="glass-nav bg-background/95 backdrop-blur-md border-b border-border">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between h-16">
              {/* Logo */}
              <div className="flex items-center space-x-3">
                <img src="/logo.png" alt="FlashPolls" className="w-10 h-10" />
                <span className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  FlashPolls
                </span>
              </div>

              {/* Navigation */}
              <nav className="hidden lg:flex items-center space-x-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  
                  return (
                    <Button
                      key={item.id}
                      variant={isActive ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => onTabChange(item.id)}
                      className={`${
                        isActive 
                          ? 'gradient-primary text-white' 
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Icon className="w-4 h-4 mr-2" />
                      {item.label}
                    </Button>
                  );
                })}
              </nav>

              {/* Right side actions */}
              <div className="flex items-center space-x-4">
                {/* Search */}
                <form onSubmit={handleSearchSubmit} className="hidden md:block">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <Input
                      type="search"
                      placeholder="Buscar encuestas..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                </form>

                {/* Create FAB */}
                <Button 
                  onClick={handleCreateClick}
                  className="fab-brand"
                  size="sm"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Crear
                </Button>

                {/* User actions */}
                {!isGuest ? (
                  <div className="flex items-center space-x-2">
                    <Button variant="ghost" size="sm">
                      <Bell className="w-5 h-5" />
                    </Button>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={profile?.avatar_url} />
                            <AvatarFallback>
                              {profile?.display_name?.[0]?.toUpperCase() || 'U'}
                            </AvatarFallback>
                          </Avatar>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56" align="end">
                        <DropdownMenuLabel>
                          <div className="flex flex-col space-y-1">
                            <p className="text-sm font-medium">
                              {profile?.display_name || 'Usuario'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {user?.email}
                            </p>
                          </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => onTabChange('profile')}>
                          <User className="mr-2 h-4 w-4" />
                          Perfil
                        </DropdownMenuItem>
                        {profile?.is_admin && (
                          <DropdownMenuItem onClick={() => onTabChange('admin')}>
                            <Shield className="mr-2 h-4 w-4" />
                            Panel Admin
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem>
                          <Settings className="mr-2 h-4 w-4" />
                          Configuración
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={signOut}>
                          Cerrar Sesión
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ) : (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setIsAuthModalOpen(true)}
                  >
                    Iniciar Sesión
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Auth Modal */}
      <UnifiedAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onGuestContinue={handleGuestContinue}
      />

      {/* Create Content Modal */}
      <CreateContentModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />

      {/* Legacy Create Modal */}
      <Dialog open={false} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle className="text-center text-xl font-bold">
            ¿Qué quieres crear?
          </DialogTitle>
          
          <div className="grid gap-4 mt-6">
            <Button
              onClick={() => {}}
              className="h-20 flex flex-col gap-2 gradient-primary"
              size="lg"
            >
              <BarChart3 className="w-8 h-8" />
              <span className="font-semibold">Encuesta</span>
              <span className="text-xs opacity-90">Múltiples opciones</span>
            </Button>
            
            <Button
              onClick={() => {}}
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