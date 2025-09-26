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
import { useUnreadMessages } from '@/hooks/useUnreadMessages';
import { useNavigate } from 'react-router-dom';
import { TabletDrawerNav } from './TabletDrawerNav';
import { StatsDrawer } from './StatsDrawer';
import { useBreakpoint } from '@/hooks/use-mobile';
import { MessagesModal } from "@/components/messages/MessagesModal";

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
  const [showMessages, setShowMessages] = useState(false);
  const { user, profile, isGuest, isAdmin, signOut } = useAuth();
  const { unreadCount } = useNotifications();
  const { unreadCount: unreadMessagesCount } = useUnreadMessages();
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
  if (profile?.is_admin || isAdmin) {
    navItems.push({ id: 'admin', icon: Shield, label: 'Admin' });
  }

  return (
    <>
      <header className="hidden md:block fixed top-0 left-0 right-0 z-40">
        <div className="glass-nav bg-background/95 backdrop-blur-md border-b border-border">
          <div className="container mx-auto px-3 md:px-4">
            <div className="flex items-center justify-between h-16 min-w-0">
              {/* Left side - Logo + Navigation controls */}
              <div className="flex items-center space-x-2 md:space-x-3 shrink-0">
                {/* Desktop Sidebar Trigger */}
                <SidebarTrigger className="hidden lg:flex" />
                
                {/* Tablet Drawer Navigation */}
                {(breakpoint === 'tablet-vertical' || breakpoint === 'tablet-horizontal') && (
                  <TabletDrawerNav activeTab={activeTab} onTabChange={onTabChange} />
                )}
                
                <img src="/logo.png" alt="FlashPolls" className="w-8 h-8 md:w-10 md:h-10" />
                <span className="text-lg md:text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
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
              <div className="flex items-center space-x-2 md:space-x-3 min-w-0">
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
                      className={`pl-10 ${breakpoint === 'desktop' ? 'w-64' : 'w-48'}`}
                    />
                  </div>
                </form>

                {/* Create FAB */}
                <Button 
                  onClick={onCreateClick}
                  className="fab-brand shrink-0"
                  size="sm"
                >
                  <Plus className="w-4 h-4 mr-1 md:mr-2" />
                  <span className={breakpoint === 'tablet-vertical' ? 'hidden sm:inline' : ''}>Crear</span>
                </Button>

                {/* User actions */}
                {!isGuest ? (
                  <div className="flex items-center space-x-1 md:space-x-2">
                    {/* Notifications */}
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setShowNotifications(!showNotifications)}
                      className="relative shrink-0"
                    >
                      <Bell className="w-4 h-4 md:w-5 md:h-5" />
                      {unreadCount > 0 && (
                        <Badge 
                          variant="destructive" 
                          className="absolute -top-1 -right-1 h-4 w-4 text-xs p-0 flex items-center justify-center"
                        >
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </Badge>
                      )}
                    </Button>
                    
                    {/* Messages - Desktop only */}
                    {breakpoint === 'desktop' && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="shrink-0 relative"
                        onClick={() => setShowMessages(true)}
                      >
                        <MessageCircle className="w-5 h-5" />
                        {unreadMessagesCount > 0 && (
                          <Badge 
                            variant="destructive" 
                            className="absolute -top-1 -right-1 h-4 w-4 text-xs p-0 flex items-center justify-center"
                          >
                            {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                          </Badge>
                        )}
                      </Button>
                    )}
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative h-8 w-8 rounded-full shrink-0">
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
                  <div className="flex items-center space-x-2">
                    {/* Guest mode indicator */}
                    <Badge variant="secondary" className="text-xs">
                      🔓 Invitado
                    </Badge>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={onAuthClick}
                      className={`shrink-0 ${breakpoint === 'tablet-vertical' ? 'text-xs px-2' : ''}`}
                    >
                      <span className={breakpoint === 'tablet-vertical' ? 'hidden xs:inline' : ''}>Iniciar </span>Sesión
                    </Button>
                  </div>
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
      
      <MessagesModal 
        isOpen={showMessages}
        onClose={() => setShowMessages(false)}
      />
    </>
  );
}