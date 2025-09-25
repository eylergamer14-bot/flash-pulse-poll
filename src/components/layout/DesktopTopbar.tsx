import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
  Shield,
  MessageCircle
} from 'lucide-react';
import { SidebarTrigger } from '@/components/ui/sidebar';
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
import { NotificationPanel } from '../notifications/NotificationPanel';
import { useNotifications } from '@/hooks/useNotifications';
import { useNavigate } from 'react-router-dom';
import { TabletDrawerNav } from './TabletDrawerNav';
import { StatsDrawer } from './StatsDrawer';
import { useBreakpoint } from '@/hooks/use-mobile';

interface DesktopTopbarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onSearch: (query: string) => void;
  onCreateClick: () => void;
  onAuthClick: () => void;
}

export function DesktopTopbar({ activeTab, onTabChange, onSearch, onCreateClick, onAuthClick }: DesktopTopbarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const { user, profile, isGuest, signOut } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const breakpoint = useBreakpoint();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchQuery);
  };

  const navItems = [
    { id: 'feed', icon: Home, label: 'Feed' },
    { id: 'trending', icon: TrendingUp, label: 'Tendencias' },
    { id: 'versus', icon: Zap, label: 'Versus' },
    { id: 'map', icon: MapPin, label: 'Mapa' },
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
              {/* Left side - Logo + Navigation controls */}
              <div className="flex items-center space-x-3">
                {/* Desktop Sidebar Trigger */}
                <SidebarTrigger className="hidden lg:flex" />
                
                {/* Tablet Drawer Navigation */}
                {(breakpoint === 'tablet-vertical' || breakpoint === 'tablet-horizontal') && (
                  <TabletDrawerNav activeTab={activeTab} onTabChange={onTabChange} />
                )}
                
                <img src="/logo.png" alt="FlashPolls" className="w-10 h-10" />
                <span className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  FlashPolls
                </span>
              </div>

              {/* Navigation - Desktop Only */}
              {breakpoint === 'desktop' && (
                <nav className="flex items-center space-x-1">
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
              )}

              {/* Right side actions */}
              <div className="flex items-center space-x-4">
                {/* Tablet Stats Drawer */}
                {(breakpoint === 'tablet-vertical' || breakpoint === 'tablet-horizontal') && (
                  <StatsDrawer />
                )}
                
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
                  onClick={onCreateClick}
                  className="fab-brand"
                  size="sm"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Crear
                </Button>

                {/* User actions */}
                {!isGuest ? (
                  <div className="flex items-center space-x-2">
                    {/* Notifications */}
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setShowNotifications(!showNotifications)}
                      className="relative"
                    >
                      <Bell className="w-5 h-5" />
                      {unreadCount > 0 && (
                        <Badge 
                          variant="destructive" 
                          className="absolute -top-1 -right-1 h-4 w-4 text-xs p-0 flex items-center justify-center"
                        >
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </Badge>
                      )}
                    </Button>
                    
                    {/* Messages */}
                    <Button variant="ghost" size="sm">
                      <MessageCircle className="w-5 h-5" />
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
                         <DropdownMenuItem onClick={() => navigate('/profile')}>
                           <User className="mr-2 h-4 w-4" />
                           Perfil
                         </DropdownMenuItem>
                        {profile?.is_admin && (
                          <DropdownMenuItem onClick={() => onTabChange('admin')}>
                            <Shield className="mr-2 h-4 w-4" />
                            Panel Admin
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => navigate('/settings')}>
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
                  <Button variant="outline" size="sm" onClick={onAuthClick}>
                    Iniciar Sesión
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
      
      {/* Notification Panel */}
      <NotificationPanel 
        isOpen={showNotifications} 
        onClose={() => setShowNotifications(false)} 
      />
    </>
  );
}