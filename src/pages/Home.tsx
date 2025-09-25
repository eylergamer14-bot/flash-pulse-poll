import { useState, useEffect, useMemo, useCallback } from 'react';

import { DesktopTopbar } from '@/components/layout/DesktopTopbar';
import { MobileNavigation } from '@/components/layout/MobileNavigation';
import { MobileTopbar } from '@/components/layout/MobileTopbar';
import { GlobalDailySection } from '@/components/feed/GlobalDailySection';
import { PollCard } from '@/components/feed/PollCard';
import { VersusCard } from '@/components/feed/VersusCard';
import { AdminPanel } from '@/components/admin/AdminPanel';
import { UnifiedAuthModal } from '@/components/auth/UnifiedAuthModal';
import { CreateContentModal } from '@/components/create/CreateContentModal';
import { Button } from '@/components/ui/button';
import { usePolls } from '@/hooks/usePolls';
import { useAuth } from '@/contexts/AuthContext';
import { Users, TrendingUp, Globe, Hash, Tv, Trophy, Smartphone, Heart, Vote as VoteIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SearchModal } from '@/components/search/SearchModal';
import { EmptyFeedState } from '@/components/feed/EmptyFeedState';
import { PollCardSkeleton, VersusCardSkeleton } from '@/components/ui/skeleton';
import { InfiniteScroll } from '@/components/ui/infinite-scroll';
import { TrendingWidget } from '@/components/sidebar/TrendingWidget';
import { GlobalStatsWidget } from '@/components/sidebar/GlobalStatsWidget';
import { LeaderboardSection } from '@/components/sidebar/LeaderboardSection';

function HomeContent() {
  const [activeTab, setActiveTab] = useState('feed');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showHistory, setShowHistory] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const { polls, globalDaily, vote, like, loading, loadingMore, hasMore, error, refetch, loadMore, retry } = usePolls();
  const { user, isGuest, profile } = useAuth();
  const { toast } = useToast();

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

  // Filter polls by category and search query - memoized for performance
  const filteredPolls = useMemo(() => {
    return polls.filter(poll => {
      const matchesCategory = selectedCategory === 'all' || poll.category === selectedCategory;
      const matchesSearch = !searchQuery.trim() || 
        poll.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        poll.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        poll.category.toLowerCase().includes(searchQuery.toLowerCase());
      
      return matchesCategory && matchesSearch;
    });
  }, [polls, selectedCategory, searchQuery]);

  const handleCreateClick = useCallback(() => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    setShowCreateModal(true);
  }, [user]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    setIsSearching(!!query.trim());
    
    // On mobile, close search modal after searching
    if (window.innerWidth < 768) {
      setShowSearchModal(false);
    }
  }, []);

  const handleVote = useCallback(async (pollId: string, optionId: string) => {
    try {
      await vote(pollId, optionId);
    } catch (error) {
      console.error('Error voting:', error);
    }
  }, [vote]);

  const handleLike = useCallback(async (pollId: string) => {
    if (!handleAuthRequired()) return;
    try {
      await like(pollId);
    } catch (error) {
      console.error('Error liking:', error);
    }
  }, [like, handleAuthRequired]);

  const handleComment = useCallback(() => {
    if (!handleAuthRequired()) return;
  }, [handleAuthRequired]);

  const handleShare = useCallback((pollId: string) => {
    toast({
      title: "¡Enlace copiado!",
      description: "El enlace de la encuesta se ha copiado al portapapeles"
    });
  }, [toast]);

  const renderFeed = () => {
    return (
      <div className="space-y-6">
        {/* Search Results Header */}
        {isSearching && (
          <div className="bg-muted/30 rounded-lg p-4">
            <h2 className="text-lg font-semibold mb-2">
              Resultados para "{searchQuery}" ({filteredPolls.length} {filteredPolls.length === 1 ? 'resultado' : 'resultados'})
            </h2>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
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
            onComment={handleComment}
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
            <div className="space-y-4">
              {/* Skeleton Loading */}
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i}>
                  {Math.random() > 0.7 ? <VersusCardSkeleton /> : <PollCardSkeleton />}
                </div>
              ))}
            </div>
          ) : error ? (
            <EmptyFeedState 
              type="error" 
              message={error}
              onCreateClick={handleCreateClick}
              onRetry={retry}
            />
          ) : filteredPolls.length === 0 ? (
            isSearching ? (
              <EmptyFeedState 
                type="no-results"
                message={`No se encontraron encuestas para "${searchQuery}"`}
                onCreateClick={handleCreateClick}
              />
            ) : (
              <EmptyFeedState onCreateClick={handleCreateClick} />
            )
          ) : (
            <>
              <div className="space-y-4">
                {filteredPolls.map((poll) => (
                  poll.type === 'versus' ? (
                    <VersusCard
                      key={poll.id}
                      poll={poll}
                      onVote={(optionId) => handleVote(poll.id, optionId)}
                      onLike={() => handleLike(poll.id)}
                      onComment={handleComment}
                      onShare={() => handleShare(poll.id)}
                    />
                  ) : (
                    <PollCard
                      key={poll.id}
                      poll={poll}
                      onVote={(optionId) => handleVote(poll.id, optionId)}
                      onLike={() => handleLike(poll.id)}
                      onComment={handleComment}
                      onShare={() => handleShare(poll.id)}
                    />
                  )
                ))}
              </div>
              
              {/* Infinite Scroll */}
              {!isSearching && (
                <InfiniteScroll
                  hasMore={hasMore}
                  loading={loadingMore}
                  onLoadMore={loadMore}
                  className="mt-6"
                />
              )}
            </>
          )}
        </section>
      </div>
    );
  };

  // Simple render for other tabs
  const renderContent = () => {
    if (activeTab === 'admin' && profile?.is_admin) {
      return <AdminPanel />;
    }
    return renderFeed();
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <DesktopTopbar 
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onSearch={handleSearch}
        onAuthClick={() => setShowAuthModal(true)}
        onCreateClick={handleCreateClick}
      />
      <MobileTopbar 
        onSearch={handleSearch}
        onAuthClick={() => setShowAuthModal(true)}
      />
      
      {/* Desktop Layout with Sidebar */}
      <div className="hidden md:flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-auto">
          <div className="container mx-auto px-4 py-6">
            {renderContent()}
          </div>
        </main>
        
        {/* Right Sidebar for Desktop */}
        <aside className="w-80 border-l border-border overflow-y-auto">
          <div className="p-4 space-y-4">
            <TrendingWidget />
            <GlobalStatsWidget />
            <LeaderboardSection />
          </div>
        </aside>
      </div>

      {/* Mobile Layout */}
      <main className="md:hidden flex-1 overflow-auto">
        <div className="container mx-auto px-4 py-6 pb-20">
          {renderContent()}
        </div>
      </main>

      <MobileNavigation 
        activeTab={activeTab} 
        onTabChange={setActiveTab}
        onCreateClick={handleCreateClick}
        onAuthClick={() => setShowAuthModal(true)}
      />

      {/* Modals */}
      <UnifiedAuthModal 
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onGuestContinue={handleGuestContinue}
      />
      
      <CreateContentModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onPollCreated={() => {
          setShowCreateModal(false);
          refetch();
        }}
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
  );
}

export default function Home() {
  return <HomeContent />;
}