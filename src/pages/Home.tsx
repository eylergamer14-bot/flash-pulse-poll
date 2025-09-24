import { useState, useEffect } from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import { DesktopTopbar } from '@/components/layout/DesktopTopbar';
import { MobileNavigation } from '@/components/layout/MobileNavigation';
import { MobileTopbar } from '@/components/layout/MobileTopbar';
import { GlobalDailySection } from '@/components/feed/GlobalDailySection';
import { PollCard } from '@/components/feed/PollCard';
import { VersusCard } from '@/components/feed/VersusCard';
import { AdminPanel } from '@/components/admin/AdminPanel';
import { UnifiedAuthModal } from '@/components/auth/UnifiedAuthModal';
import { CreateContentModal } from '@/components/create/CreateContentModal';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { usePolls } from '@/hooks/usePolls';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { TrendingUp, Users, Building2, Shield, Loader2, MapPin, Trophy, Clock, Tag, BarChart3, Activity, Globe, Hash, Gamepad2, Tv, Smartphone, Heart, Vote as VoteIcon, Download, Trash2, Settings, Bell } from 'lucide-react';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { GlobalStatsWidget } from '@/components/sidebar/GlobalStatsWidget';
import { VersusOfTheDayWidget } from '@/components/sidebar/VersusOfTheDayWidget';
import { UserHistorySection } from '@/components/sidebar/UserHistorySection';
import { LeaderboardSection } from '@/components/sidebar/LeaderboardSection';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { LegalFooter } from '@/components/legal/LegalFooter';
import { exportUserData, requestAccountDeletion } from '@/utils/legalHelpers';
import { SearchModal } from '@/components/search/SearchModal';
import { useNavigate } from 'react-router-dom';
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { EmptyFeedState } from '@/components/feed/EmptyFeedState';
import { PushNotificationSettings } from '@/components/notifications/PushNotificationSettings';

function HomeContent() {
  const [activeTab, setActiveTab] = useState('feed');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showHistory, setShowHistory] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const { polls, globalDaily, vote, like, loading, error, refetch } = usePolls();
  const { user, isGuest, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleGuestContinue = () => {
    setShowAuthModal(false);
  };

  const handleAuthRequired = () => {
    if (isGuest) {
      setShowAuthModal(true);
      return false;
    }
    return true;
  };

  const categories = [
    { id: 'all', label: 'Todas', icon: Hash },
    { id: 'general', label: 'General', icon: Globe },
    { id: 'entertainment', label: 'Entretenimiento', icon: Tv },
    { id: 'sports', label: 'Deportes', icon: Trophy },
    { id: 'tech', label: 'Tecnología', icon: Smartphone },
    { id: 'lifestyle', label: 'Estilo de Vida', icon: Heart },
    { id: 'politics', label: 'Política', icon: VoteIcon },
  ];

  // Filter polls by category and search query
  const filteredPolls = polls.filter(poll => {
    const matchesCategory = selectedCategory === 'all' || poll.category === selectedCategory;
    const matchesSearch = !searchQuery.trim() || 
      poll.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      poll.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      poll.category.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesCategory && matchesSearch;
  });

  const handleCreateClick = () => {
    if (!handleAuthRequired()) return;
    setShowCreateModal(true);
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setIsSearching(!!query.trim());
    
    // On mobile, close search modal after searching
    if (window.innerWidth < 768) {
      setShowSearchModal(false);
    }
  };

  const handleMobileSearch = () => {
    setShowSearchModal(true);
  };

  const handleVote = async (pollId: string, optionId: string) => {
    try {
      await vote(pollId, optionId);
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  const handleLike = async (pollId: string) => {
    if (!handleAuthRequired()) return;
    try {
      await like(pollId);
    } catch (error) {
      console.error('Error liking:', error);
    }
  };

  const handleComment = (pollId: string) => {
    if (!handleAuthRequired()) return;
    // Comment functionality is handled by CommentsModal component
  };

  const handleShare = async (pollId: string) => {
    try {
      // Increment share count in database
      await supabase.rpc('increment_shares_count', { poll_id: pollId });
      
      toast({
        title: "¡Gracias por compartir!",
        description: "Has ayudado a hacer crecer la comunidad"
      });
    } catch (error) {
      console.error('Error tracking share:', error);
    }
  };

  const renderFeed = () => {
    return (
      <div className="space-y-6">
        {/* Search Results Header */}
        {isSearching && (
          <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {filteredPolls.length} resultado{filteredPolls.length !== 1 ? 's' : ''} para "{searchQuery}"
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setIsSearching(false);
                }}
              >
                Limpiar búsqueda
              </Button>
            </div>
          </div>
        )}

        {/* Global Daily Section - hide during search */}
        {!isSearching && globalDaily && (
          <GlobalDailySection
            poll={globalDaily}
            onVote={(optionId) => handleVote(globalDaily.id, optionId)}
            onLike={() => handleLike(globalDaily.id)}
            onComment={() => handleComment(globalDaily.id)}
            onShare={() => handleShare(globalDaily.id)}
          />
        )}

        {/* Community Feed */}
        <section>
          <div className="flex items-center space-x-2 mb-4">
            <Users className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold">
              {isSearching ? 'Resultados de Búsqueda' : 'Feed de la Comunidad'}
            </h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : filteredPolls.length === 0 ? (
            isSearching ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">
                  No se encontraron encuestas para "{searchQuery}"
                </p>
              </div>
            ) : (
              <EmptyFeedState onCreateClick={() => setShowCreateModal(true)} />
            )
          ) : (
            <div className="space-y-4">
              {filteredPolls.map((poll) => (
                poll.type === 'versus' ? (
                <VersusCard
                  key={poll.id}
                  poll={poll}
                  onVote={(optionId) => handleVote(poll.id, optionId)}
                  onLike={() => handleLike(poll.id)}
                  onComment={() => handleComment(poll.id)}
                  onShare={() => handleShare(poll.id)}
                />
              ) : (
                <PollCard
                    key={poll.id}
                    poll={poll}
                    onVote={(optionId) => handleVote(poll.id, optionId)}
                    onLike={() => handleLike(poll.id)}
                    onComment={() => handleComment(poll.id)}
                    onShare={() => handleShare(poll.id)}
                  />
                )
              ))}
            </div>
          )}
        </section>
      </div>
    );
  };

  const renderTrending = () => {
    const trendingPolls = polls
      .filter(poll => poll.trending_score > 50)
      .sort((a, b) => b.trending_score - a.trending_score);

    return (
      <div className="space-y-4">
        <div className="flex items-center space-x-2 mb-6">
          <TrendingUp className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">🔥 Tendencias</h1>
          <Badge className="gradient-brand text-white">
            Hot
          </Badge>
        </div>

        {trendingPolls.length === 0 ? (
          <Card className="glass-card">
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground">
                No hay tendencias en este momento
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {trendingPolls.map((poll) => (
              poll.type === 'versus' ? (
                <VersusCard
                  key={poll.id}
                  poll={poll}
                  onVote={(optionId) => handleVote(poll.id, optionId)}
                  onLike={() => handleLike(poll.id)}
                  onComment={() => handleComment(poll.id)}
                  onShare={() => handleShare(poll.id)}
                />
              ) : (
                <PollCard
                  key={poll.id}
                  poll={poll}
                  onVote={(optionId) => handleVote(poll.id, optionId)}
                  onLike={() => handleLike(poll.id)}
                  onComment={() => handleComment(poll.id)}
                  onShare={() => handleShare(poll.id)}
                />
              )
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderBrands = () => (
    <div>
      <div className="flex items-center space-x-2 mb-6">
        <Building2 className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">🏢 Marcas</h1>
      </div>
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Contenido Patrocinado</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Las encuestas patrocinadas por marcas aparecerán aquí.
            ¡Conecta con tus marcas favoritas y participa en sus campañas!
          </p>
        </CardContent>
      </Card>
    </div>
  );

  const renderProfile = () => (
    <div>
      <div className="flex items-center space-x-2 mb-6">
        <Users className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">👤 Perfil</h1>
      </div>
      {isGuest ? (
        <Card className="glass-card">
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground mb-4">
              Estás navegando como invitado. ¡Regístrate para crear encuestas,
              seguir usuarios y desbloquear todas las funciones!
            </p>
            <Button 
              className="gradient-brand"
              onClick={() => setShowAuthModal(true)}
            >
              Crear Cuenta
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card className="glass-card">
            <CardContent className="p-8">
              <div className="text-center space-y-4">
                <h2 className="text-2xl font-bold">Tu Perfil</h2>
                <p className="text-muted-foreground">
                  Accede a tu perfil completo para ver estadísticas detalladas, historial y logros
                </p>
                <Button 
                  className="gradient-brand"
                  onClick={() => navigate('/profile')}
                >
                  Ver Perfil Completo
                </Button>
              </div>
            </CardContent>
          </Card>
          
          {/* Privacy Section */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Privacidad y Datos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => exportUserData('json')}
              >
                <Download className="w-4 h-4 mr-2" />
                Exportar mis datos (JSON)
              </Button>
              
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => exportUserData('csv')}
              >
                <Download className="w-4 h-4 mr-2" />
                Exportar mis datos (CSV)
              </Button>
              
              <Button
                variant="destructive"
                className="w-full justify-start"
                onClick={async () => {
                  if (confirm('¿Estás seguro? Esta acción no se puede deshacer.')) {
                    await requestAccountDeletion();
                  }
                }}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Eliminar mi cuenta
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );

  const renderMap = () => (
    <div>
      <div className="flex items-center space-x-2 mb-6">
        <MapPin className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">🗺️ Mapa</h1>
      </div>
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Explora por Región</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Descubre qué está votando la gente en tu zona.
            ¡Conecta con tu comunidad local!
          </p>
        </CardContent>
      </Card>
    </div>
  );

  const renderAdmin = () => {
    return <AdminPanel />;
  };

  const renderNotifications = () => (
    <div>
      <div className="flex items-center space-x-2 mb-6">
        <Bell className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">🔔 Notificaciones</h1>
      </div>
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Configuración de Notificaciones Push</CardTitle>
          <CardDescription>
            Recibe notificaciones cuando alguien vote, comente o dé like a tus encuestas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PushNotificationSettings />
        </CardContent>
      </Card>
    </div>
  );

  const renderMainContent = () => {
    switch (activeTab) {
      case 'feed':
        return renderFeed();
      case 'trending':
        return renderTrending();
      case 'versus':
        return renderTrending(); // Reuse trending for now
      case 'map':
        return renderMap();
      case 'brands':
        return renderBrands();
      case 'profile':
        return renderProfile();
      case 'notifications':
        return renderNotifications();
      case 'admin':
        return profile?.is_admin ? renderAdmin() : renderFeed();
      default:
        return renderFeed();
    }
  };

  return (
    <>
      <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        {/* Left Sidebar - Desktop Only */}
        <Sidebar className="hidden lg:flex w-64" collapsible="icon">
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Navegación</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton onClick={() => setActiveTab('categories')}>
                      <Tag className="w-4 h-4" />
                      <span>Categorías</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton onClick={() => setActiveTab('history')}>
                      <Clock className="w-4 h-4" />
                      <span>Mi Historial</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton onClick={() => setActiveTab('rewards')}>
                      <Trophy className="w-4 h-4" />
                      <span>Recompensas</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton onClick={() => setActiveTab('leaderboard')}>
                      <BarChart3 className="w-4 h-4" />
                      <span>Leaderboard</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          <DesktopTopbar 
            activeTab={activeTab} 
            onTabChange={setActiveTab} 
            onSearch={handleSearch}
            onCreateClick={handleCreateClick}
            onAuthClick={() => setShowAuthModal(true)}
          />

          <MobileTopbar
            onSearch={handleMobileSearch}
            onAuthClick={() => setShowAuthModal(true)}
          />

          <MobileNavigation 
            activeTab={activeTab} 
            onTabChange={setActiveTab}
            onCreateClick={handleCreateClick}
            onAuthClick={() => setShowAuthModal(true)}
          />

          <main className="flex-1 flex">
            {/* Central Content */}
            <div className="flex-1 container mx-auto px-4 py-6 pt-20 md:pt-24 pb-24 md:pb-6">
              <div className="max-w-2xl mx-auto">
                {renderMainContent()}
              </div>
            </div>

            {/* Right Sidebar - Desktop Only */}
            <div className="hidden xl:block w-80 p-6 pt-24">
              <div className="space-y-6">
                {/* Tendencias Widget */}
                <Card className="glass-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-primary" />
                      Tendencias
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {polls.slice(0, 3).map((poll, index) => (
                        <div key={poll.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 cursor-pointer">
                          <Badge variant="secondary" className="text-xs">#{index + 1}</Badge>
                          <span className="text-sm truncate">{poll.title}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Versus del Día */}
                <Card className="glass-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="w-5 h-5 text-accent" />
                      Versus del Día
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      <p className="text-sm text-muted-foreground">
                        Próximamente: Batalla épica del día
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Estadísticas Globales */}
                <Card className="glass-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="w-5 h-5 text-green-500" />
                      Estadísticas
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Usuarios activos</span>
                        <Badge className="gradient-brand text-white">1,247</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Votos del día</span>
                        <Badge variant="secondary">8,392</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Países conectados</span>
                        <Badge variant="outline">
                          <Globe className="w-3 h-3 mr-1" />
                          47
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </div>

        {/* Modals */}
        <UnifiedAuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
          onGuestContinue={handleGuestContinue}
        />
        
        <CreateContentModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onPollCreated={refetch}
        />

        <SearchModal
          open={showSearchModal}
          onClose={() => setShowSearchModal(false)}
          onVote={handleVote}
          onLike={handleLike}
          onComment={handleComment}
          onShare={handleShare}
        />
      </div>
    </SidebarProvider>
    
    <LegalFooter className="hidden lg:block" />
    </>
  );
}

export default function NewHome() {
  return (
    <AuthProvider>
      <HomeContent />
    </AuthProvider>
  );
}