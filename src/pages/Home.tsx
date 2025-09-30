import { useState, useEffect, lazy, Suspense } from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import { DesktopTopbar } from '@/components/layout/DesktopTopbar';
import { MobileNavigation } from '@/components/layout/MobileNavigation';
import { MobileTopbar } from '@/components/layout/MobileTopbar';
import { useBreakpoint } from '@/hooks/use-mobile';
import { GlobalDailySection } from '@/components/feed/GlobalDailySection';
import { PollCard } from '@/components/feed/PollCard';
import { VersusCard } from '@/components/feed/VersusCard';

// Lazy load heavy components
const AdminPanel = lazy(() => import('@/components/admin/AdminPanel').then(m => ({ default: m.AdminPanel })));
const GlobalPollMap = lazy(() => import('@/components/maps/GlobalPollMap').then(m => ({ default: m.GlobalPollMap })));
const UnifiedAuthModal = lazy(() => import('@/components/auth/UnifiedAuthModal').then(m => ({ default: m.UnifiedAuthModal })));
const CreateContentModal = lazy(() => import('@/components/create/CreateContentModal').then(m => ({ default: m.CreateContentModal })));
const SearchModal = lazy(() => import('@/components/search/SearchModal').then(m => ({ default: m.SearchModal })));
const GuestOnboardingModal = lazy(() => import('@/components/guest/GuestOnboardingModal').then(m => ({ default: m.GuestOnboardingModal })));
const MessagesModal = lazy(() => import('@/components/messages/MessagesModal').then(m => ({ default: m.MessagesModal })));
const UserTutorialModal = lazy(() => import('@/components/onboarding/UserTutorialModal').then(m => ({ default: m.UserTutorialModal })));
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { usePolls } from '@/hooks/usePolls';
import { useInfinitePolls } from '@/hooks/useInfinitePolls';
import { useAuth } from '@/contexts/AuthContext';
import { useGuestSession } from '@/hooks/useGuestSession';
import { useGuestProgress } from '@/hooks/useGuestProgress';
import { supabase } from '@/integrations/supabase/client';
import { 
  TrendingUp, Users, Building2, Shield, Loader2, MapPin, 
  Trophy, Clock, Tag, BarChart3, Activity, Globe, Hash, 
  Gamepad2, Tv, Smartphone, Heart, Vote as VoteIcon, 
  Download, Trash2, Settings, Bell, Crown, Medal, Award 
} from 'lucide-react';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { GlobalStatsWidget } from '@/components/sidebar/GlobalStatsWidget';
import { VersusOfTheDayWidget } from '@/components/sidebar/VersusOfTheDayWidget';
import { UserHistorySection } from '@/components/sidebar/UserHistorySection';
import { SubscriptionWidget } from '@/components/subscription/SubscriptionWidget';
import { useLeaderboard } from '@/hooks/useSidebarData';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { LegalFooter } from '@/components/legal/LegalFooter';
import { exportUserData, requestAccountDeletion } from '@/utils/legalHelpers';
import { useNavigate } from 'react-router-dom';
import { SidebarProvider, Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar';
import { EmptyFeedState } from '@/components/feed/EmptyFeedState';
import { FeedSkeleton } from '@/components/ui/skeletons';
import { InfiniteScrollTrigger } from '@/components/feed/InfiniteScrollTrigger';
import { PushNotificationSettings } from '@/components/notifications/PushNotificationSettings';
import { MessageNotificationBadge } from '@/components/messages/MessageNotificationBadge';
import { useMessageNotifications } from '@/hooks/useMessageNotifications';
import { GuestProgressBanner } from '@/components/guest/GuestProgressBanner';
function HomeContent() {
  const [activeTab, setActiveTab] = useState('feed');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showGuestOnboarding, setShowGuestOnboarding] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [showUserTutorial, setShowUserTutorial] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showHistory, setShowHistory] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  
  const { globalDaily, vote: voteGlobal, like: likeGlobal } = usePolls();
  const { 
    polls, 
    isLoading: infiniteLoading, 
    hasNextPage, 
    isFetchingNextPage, 
    fetchNextPage,
    vote: voteInfinite,
    like: likeInfinite,
    refresh: refreshInfinite
  } = useInfinitePolls();
  const { user, isGuest, profile, isAdmin, guestProgress, updateGuestProgress } = useAuth();
  const { guestSession, markOnboardingSeen } = useGuestSession();
  const { progress: guestProgressData, recordVote, recordPollView, shouldShowConversionPrompt } = useGuestProgress();
  const { toast } = useToast();
  const navigate = useNavigate();
  const breakpoint = useBreakpoint();
  const { pendingNotifications, clearNotifications } = useMessageNotifications();
  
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
  const categories = [{
    id: 'all',
    label: 'Todas',
    icon: Hash
  }, {
    id: 'general',
    label: 'General',
    icon: Globe
  }, {
    id: 'entertainment',
    label: 'Entretenimiento',
    icon: Tv
  }, {
    id: 'sports',
    label: 'Deportes',
    icon: Trophy
  }, {
    id: 'tech',
    label: 'Tecnología',
    icon: Smartphone
  }, {
    id: 'lifestyle',
    label: 'Estilo de Vida',
    icon: Heart
  }, {
    id: 'politics',
    label: 'Política',
    icon: VoteIcon
  }];

  // Filter polls by category and search query
  const filteredPolls = polls.filter(poll => {
    const matchesCategory = selectedCategory === 'all' || poll.category === selectedCategory;
    const matchesSearch = !searchQuery.trim() || poll.title.toLowerCase().includes(searchQuery.toLowerCase()) || poll.description?.toLowerCase().includes(searchQuery.toLowerCase()) || poll.category.toLowerCase().includes(searchQuery.toLowerCase());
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
  const handleOpenSearch = () => {
    setShowSearchModal(true);
  };
  // Guest mode effects
  useEffect(() => {
    if (isGuest && guestSession && !guestSession.preferences.seenOnboarding) {
      setTimeout(() => setShowGuestOnboarding(true), 2000);
    }
  }, [isGuest, guestSession]);

  // Show tutorial for registered users (first login)
  useEffect(() => {
    if (!isGuest && user) {
      const hasSeenTutorial = localStorage.getItem('user_tutorial_seen');
      if (!hasSeenTutorial) {
        setTimeout(() => setShowUserTutorial(true), 1000);
      }
    }
  }, [isGuest, user]);

  // Listen for guest conversion events
  useEffect(() => {
    const handleConversion = () => {
      setShowGuestOnboarding(false);
      setShowAuthModal(true);
    };
    
    window.addEventListener('guest-conversion-needed', handleConversion);
    return () => window.removeEventListener('guest-conversion-needed', handleConversion);
  }, []);

  const handleVote = async (pollId: string, optionId: string) => {
    try {
      if (isGuest) {
        recordVote();
        recordPollView();
        updateGuestProgress(guestProgress.votesUsed + 1);
      }
      
      // Use appropriate vote function based on poll type
      if (globalDaily && globalDaily.id === pollId) {
        await voteGlobal(pollId, optionId);
      } else {
        await voteInfinite(pollId, optionId);
      }
    } catch (error) {
      console.error('Error voting:', error);
    }
  };
  const handleLike = async (pollId: string) => {
    if (!handleAuthRequired()) return;
    try {
      // Use appropriate like function based on poll type
      if (globalDaily && globalDaily.id === pollId) {
        await likeGlobal(pollId);
      } else {
        await likeInfinite(pollId);
      }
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
      await supabase.rpc('increment_shares_count', {
        poll_id: pollId
      });
      toast({
        title: "¡Gracias por compartir!",
        description: "Has ayudado a hacer crecer la comunidad"
      });
    } catch (error) {
      console.error('Error tracking share:', error);
    }
  };
  const renderFeed = () => {
    return <div className="space-y-6">
        {/* Search Results Header */}
        {isSearching && <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {filteredPolls.length} resultado{filteredPolls.length !== 1 ? 's' : ''} para "{searchQuery}"
              </p>
              <Button variant="ghost" size="sm" onClick={() => {
            setSearchQuery('');
            setIsSearching(false);
          }}>
                Limpiar búsqueda
              </Button>
            </div>
          </div>}

        {/* Global Daily Section - hide during search */}
        {!isSearching && globalDaily && <GlobalDailySection poll={globalDaily} onVote={optionId => handleVote(globalDaily.id, optionId)} onLike={() => handleLike(globalDaily.id)} onComment={() => handleComment(globalDaily.id)} onShare={() => handleShare(globalDaily.id)} onViewMap={() => setActiveTab('map')} />}

        {/* Community Feed */}
        <section>
          <div className="flex items-center space-x-2 mb-4">
            <Users className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold">
              {isSearching ? 'Resultados de Búsqueda' : 'Feed de la Comunidad'}
            </h2>
          </div>

          {infiniteLoading ? (
            <div className="py-8">
              <FeedSkeleton itemCount={4} showGlobalDaily={activeTab === 'feed'} />
            </div>
          ) : filteredPolls.length === 0 ? isSearching ? <div className="text-center py-12">
                <p className="text-muted-foreground">
                  No se encontraron encuestas para "{searchQuery}"
                </p>
              </div> : <EmptyFeedState onCreateClick={() => setShowCreateModal(true)} /> : (
            <>
              <div className="space-y-4">
                {filteredPolls.map(poll => poll.type === 'versus' ? <VersusCard key={poll.id} poll={poll} onVote={optionId => handleVote(poll.id, optionId)} onLike={() => handleLike(poll.id)} onComment={() => handleComment(poll.id)} onShare={() => handleShare(poll.id)} /> : <PollCard key={poll.id} poll={poll} onVote={optionId => handleVote(poll.id, optionId)} onLike={() => handleLike(poll.id)} onComment={() => handleComment(poll.id)} onShare={() => handleShare(poll.id)} />)}
              </div>
              
              {/* Infinite scroll trigger */}
              <InfiniteScrollTrigger
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                fetchNextPage={fetchNextPage}
              />
            </>
          )}
        </section>
      </div>;
  };
  const renderTrending = () => {
    const trendingPolls = polls.filter(poll => poll.trending_score >= 2).sort((a, b) => b.trending_score - a.trending_score);
    return <div className="space-y-4">
        <div className="flex items-center space-x-2 mb-6">
          <TrendingUp className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">🔥 Tendencias</h1>
          <Badge className="gradient-brand text-white">
            Hot
          </Badge>
        </div>

        {trendingPolls.length === 0 ? <Card className="glass-card">
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground">
                No hay tendencias en este momento
              </p>
            </CardContent>
          </Card> : <div className="space-y-4">
            {trendingPolls.map(poll => poll.type === 'versus' ? <VersusCard key={poll.id} poll={poll} onVote={optionId => handleVote(poll.id, optionId)} onLike={() => handleLike(poll.id)} onComment={() => handleComment(poll.id)} onShare={() => handleShare(poll.id)} /> : <PollCard key={poll.id} poll={poll} onVote={optionId => handleVote(poll.id, optionId)} onLike={() => handleLike(poll.id)} onComment={() => handleComment(poll.id)} onShare={() => handleShare(poll.id)} />)}
          </div>}
      </div>;
  };
  const renderVersus = () => {
    const versusPolls = polls.filter(poll => poll.type === 'versus').sort((a, b) => {
      if (b.trending_score !== a.trending_score) return b.trending_score - a.trending_score;
      if (b.votes_count !== a.votes_count) return b.votes_count - a.votes_count;
      if (b.likes_count !== a.likes_count) return b.likes_count - a.likes_count;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
    return <div className="space-y-4">
        <div className="flex items-center space-x-2 mb-6">
          <Shield className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">⚔️ Versus</h1>
          <Badge className="gradient-brand text-white">
            Battle
          </Badge>
        </div>

        {versusPolls.length === 0 ? <Card className="glass-card">
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground">
                No hay batallas versus en este momento
              </p>
            </CardContent>
          </Card> : <div className="space-y-4">
            {versusPolls.map(poll => <VersusCard key={poll.id} poll={poll} onVote={optionId => handleVote(poll.id, optionId)} onLike={() => handleLike(poll.id)} onComment={() => handleComment(poll.id)} onShare={() => handleShare(poll.id)} />)}
          </div>}
      </div>;
  };
  const renderBrands = () => <div>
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
    </div>;
  const renderMap = () => {
    // 🔍 DEBUG: Check if globalDaily has data
    console.log('🗺️ renderMap called with:', { 
      globalDaily, 
      globalDailyId: globalDaily?.id,
      hasGlobalDaily: !!globalDaily 
    });
    
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-2">
          <MapPin className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">🗺️ Mapa de Votaciones</h1>
        </div>
        <Suspense fallback={
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        }>
          <GlobalPollMap pollId={globalDaily?.id} />
        </Suspense>
      </div>
    );
  };
  const renderAdmin = () => {
    return <AdminPanel />;
  };
  const renderHistory = () => {
    // Redirect to profile page for logged in users
    navigate('/profile');
    return null;
  };
  const renderRewards = () => <div>
      <div className="flex items-center space-x-2 mb-6">
        <Trophy className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">🏆 Recompensas</h1>
      </div>
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Sistema de Recompensas Rayo</CardTitle>
          <CardDescription>
            Gana puntos participando en encuestas y desbloquea recompensas exclusivas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            El sistema de recompensas estará disponible pronto.
            ¡Sigue participando para estar listo cuando se lance!
          </p>
        </CardContent>
      </Card>
    </div>;
  const renderCategories = () => <div>
      <div className="flex items-center space-x-2 mb-6">
        <Tag className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">🏷️ Categorías</h1>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {categories.map(category => {
        const IconComponent = category.icon;
        return <Card key={category.id} className={`glass-card cursor-pointer transition-all hover:scale-105 ${selectedCategory === category.id ? 'ring-2 ring-primary' : ''}`} onClick={() => {
          setSelectedCategory(category.id);
          setActiveTab('feed');
        }}>
              <CardContent className="p-4 text-center">
                <IconComponent className="w-8 h-8 mx-auto mb-2 text-primary" />
                <p className="font-medium">{category.label}</p>
              </CardContent>
            </Card>;
      })}
      </div>
    </div>;
  const { leaderboard, loading: leaderboardLoading } = useLeaderboard();

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="h-5 w-5 text-yellow-500" />;
      case 2:
        return <Medal className="h-5 w-5 text-gray-400" />;
      case 3:
        return <Award className="h-5 w-5 text-amber-600" />;
      default:
        return <div className="h-5 w-5 rounded-full bg-muted flex items-center justify-center">
            <span className="text-xs font-medium">{rank}</span>
          </div>;
    }
  };

  const renderLeaderboard = () => <div>
      <div className="flex items-center space-x-2 mb-6">
        <Trophy className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">📈 Leaderboard</h1>
      </div>
      
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Tabla de Clasificación</CardTitle>
          <CardDescription>
            Descubre quiénes son los usuarios más activos de la comunidad
          </CardDescription>
        </CardHeader>
        <CardContent>
          {leaderboardLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="flex items-center gap-3">
                  <div className="h-6 w-6 rounded-full bg-muted animate-pulse" />
                  <div className="h-10 w-10 rounded-full bg-muted animate-pulse" />
                  <div className="flex-1">
                    <div className="h-4 w-20 bg-muted animate-pulse rounded mb-1" />
                    <div className="h-3 w-16 bg-muted animate-pulse rounded" />
                  </div>
                  <div className="h-5 w-8 bg-muted animate-pulse rounded" />
                </div>
              ))}
            </div>
          ) : leaderboard.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Trophy className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No hay datos de ranking aún</p>
            </div>
          ) : (
            <div className="space-y-4">
              {leaderboard.map((user, index) => (
                <div key={user.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-center">
                    {getRankIcon(index + 1)}
                  </div>
                  
                  <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                    <span className="text-sm font-medium text-primary">
                      {(user.display_name || user.username).charAt(0).toUpperCase()}
                    </span>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">
                      {user.display_name || user.username}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {user.polls_count} encuestas • {user.votes_count} votos
                    </p>
                  </div>
                  
                  <Badge variant={index < 3 ? "default" : "secondary"} className="shrink-0">
                    #{index + 1}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>;
  const renderNotifications = () => <div>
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
    </div>;
  const renderMainContent = () => {
    switch (activeTab) {
      case 'feed':
        return renderFeed();
      case 'trending':
        return renderTrending();
      case 'versus':
        return renderVersus();
      case 'map':
        return renderMap();
      case 'brands':
        return renderBrands();
      case 'history':
        return renderHistory();
      case 'rewards':
        return renderRewards();
      case 'categories':
        return renderCategories();
      case 'leaderboard':
        return renderLeaderboard();
      case 'notifications':
        return renderNotifications();
      case 'admin':
        // Redirect to dedicated admin route
        if (isAdmin) {
          navigate('/admin');
          return renderFeed();
        }
        return renderFeed();
      default:
        return renderFeed();
    }
  };
  return <>
      <SidebarProvider>
      <div className="min-h-[100dvh] flex w-full bg-background">
        {/* Header - Fixed for all screens */}
        <div className="fixed top-0 left-0 right-0 z-50">
          <DesktopTopbar activeTab={activeTab} onTabChange={setActiveTab} onSearch={handleOpenSearch} onCreateClick={handleCreateClick} onAuthClick={() => setShowAuthModal(true)} />
          
          {/* Mobile Topbar - Mobile only */}
          {breakpoint === 'mobile' && <MobileTopbar onSearch={handleOpenSearch} onAuthClick={() => setShowAuthModal(true)} />}
        </div>

        {/* Mobile Navigation - Mobile and Tablet Vertical */}
        <MobileNavigation activeTab={activeTab} onTabChange={setActiveTab} onCreateClick={handleCreateClick} onAuthClick={() => setShowAuthModal(true)} />

        {/* Main Layout Grid - Desktop & Tablet */}
        <div className="w-full pt-16">
          <div className="grid grid-cols-12 gap-6 xl:gap-8 min-h-[calc(100vh-4rem)]">
            
            {/* Left Sidebar - Sticky (Desktop ≥1280px, Tablet ≥768px) */}
            {(breakpoint === 'desktop' || breakpoint === 'tablet-horizontal') && 
              <aside className="hidden lg:block col-span-3 xl:col-span-2">
                <div className="sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto px-4 py-6">
                  <div className="space-y-6">
                    {/* User History Section for authenticated users */}
                    {!isGuest && user && <UserHistorySection onShowHistory={() => setShowHistory(true)} />}
                    
                    {/* Navigation Menu */}
                    <div>
                      <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-2">Navegación</h3>
                      <div className="space-y-1">
                        <Button variant="ghost" className="w-full justify-start" onClick={() => setActiveTab('categories')}>
                          <Tag className="w-4 h-4 mr-2" />
                          <span>Categorías</span>
                        </Button>
                        
                        {!isGuest && (
                          <Button variant="ghost" className="w-full justify-start" onClick={() => setActiveTab('history')}>
                            <Clock className="w-4 h-4 mr-2" />
                            <span>Mi Historial</span>
                          </Button>
                        )}
                        
                        <Button variant="ghost" className="w-full justify-start" onClick={() => setActiveTab('rewards')}>
                          <Trophy className="w-4 h-4 mr-2" />
                          <span>Recompensas</span>
                        </Button>
                        
                        <Button variant="ghost" className="w-full justify-start" onClick={() => setActiveTab('leaderboard')}>
                          <BarChart3 className="w-4 h-4 mr-2" />
                          <span>Leaderboard</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </aside>
            }

            {/* Central Feed - Independently Scrollable */}
            <main className={`col-span-12 ${(breakpoint === 'desktop' || breakpoint === 'tablet-horizontal') ? 'lg:col-span-6 xl:col-span-7' : 'col-span-12'}`}>
              <div className={`${
                breakpoint === 'mobile' || breakpoint === 'tablet-vertical' 
                  ? 'max-h-[calc(100vh-var(--header-height)-5rem)] pb-4' 
                  : 'max-h-[calc(100vh-var(--header-height))]'
              } overflow-y-auto px-4 py-6`}>
                {renderMainContent()}
                
                {/* Legal Footer - positioned at bottom of main content */}
                <LegalFooter className="hidden lg:block mt-8" variant="minimal" />
              </div>
            </main>

            {/* Right Sidebar - Sticky (Desktop + iPad Pro) */}
            {(breakpoint === 'desktop' || breakpoint === 'tablet-horizontal') && 
              <aside className="hidden lg:block col-span-3">
                <div className="sticky top-[var(--header-height)] max-h-[calc(100vh-var(--header-height))] overflow-y-auto px-4 py-6">
                  <div className="space-y-6">
                    {/* Subscription Widget */}
                    <SubscriptionWidget />
                    
                    {/* Tendencias Widget */}
                    <TrendingWidget />

                    {/* Estadísticas Globales Widget */}
                    <GlobalStatsWidget />

                    {/* Versus del Día Widget */}
                    <VersusOfTheDayWidget />

                  </div>
                </div>
              </aside>
            }
          </div>
        </div>

        {/* Modals - Lazy loaded with Suspense for better performance */}
        <Suspense fallback={null}>
          {showAuthModal && (
            <UnifiedAuthModal 
              isOpen={showAuthModal} 
              onClose={() => setShowAuthModal(false)} 
              onGuestContinue={handleGuestContinue} 
            />
          )}
        </Suspense>
        
        <Suspense fallback={null}>
          {showCreateModal && (
            <CreateContentModal 
              isOpen={showCreateModal} 
              onClose={() => setShowCreateModal(false)} 
              onPollCreated={refreshInfinite} 
            />
          )}
        </Suspense>

        <Suspense fallback={null}>
          {showSearchModal && (
            <SearchModal 
              open={showSearchModal} 
              onClose={() => setShowSearchModal(false)} 
              onVote={handleVote} 
              onLike={handleLike} 
              onComment={handleComment} 
              onShare={handleShare} 
              onUserSelect={(username) => navigate(`/profile/${username}`)} 
            />
          )}
        </Suspense>
        
        <Suspense fallback={null}>
          {showMessages && (
            <MessagesModal
              isOpen={showMessages}
              onClose={() => setShowMessages(false)}
            />
          )}
        </Suspense>

        <Suspense fallback={null}>
          {showGuestOnboarding && (
            <GuestOnboardingModal
              isOpen={showGuestOnboarding}
              onClose={() => {
                setShowGuestOnboarding(false);
                markOnboardingSeen();
              }}
              onSignUp={() => {
                setShowGuestOnboarding(false);
                setShowAuthModal(true);
              }}
              votesUsed={guestProgress.votesUsed}
              maxVotes={guestProgress.maxVotes}
            />
          )}
        </Suspense>

        <Suspense fallback={null}>
          {showUserTutorial && (
            <UserTutorialModal
              isOpen={showUserTutorial}
              onClose={() => setShowUserTutorial(false)}
            />
          )}
        </Suspense>
        
        <MessageNotificationBadge
          count={pendingNotifications}
          onClick={() => {
            setShowMessages(true);
            clearNotifications();
          }}
        />
      </div>
    </SidebarProvider>
    </>;
}
export default function NewHome() {
  return <AuthProvider>
      <HomeContent />
    </AuthProvider>;
}