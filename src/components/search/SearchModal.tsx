import { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, X, Clock, TrendingUp, Hash, Users, Loader2 } from 'lucide-react';
import { usePolls } from '@/hooks/usePolls';
import { useUserSearch } from '@/hooks/useUserSearch';
import { useAdvancedSearch } from '@/hooks/useAdvancedSearch';
import { PollCard } from '@/components/feed/PollCard';
import { VersusCard } from '@/components/feed/VersusCard';
import { UserCard } from './UserCard';
import { SearchFilters } from './SearchFilters';
import type { SearchFilters as SearchFiltersType } from './SearchFilters';
import { useDebounce } from '@/hooks/use-debounce';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onVote: (pollId: string, optionId: string) => void;
  onLike: (pollId: string) => void;
  onComment: (pollId: string) => void;
  onShare: (pollId: string) => void;
  onUserSelect?: (userId: string) => void;
  initialTab?: 'polls' | 'users';
}

export function SearchModal({ 
  open, 
  onClose, 
  onVote, 
  onLike, 
  onComment, 
  onShare, 
  onUserSelect,
  initialTab = 'polls'
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState(initialTab);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [filters, setFilters] = useState<SearchFiltersType>({ sortBy: 'trending' });
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  
  const { polls } = usePolls();
  const { users, loading: usersLoading, searchUsers } = useUserSearch();
  const { 
    polls: searchResults, 
    loading: searchLoading, 
    error: searchError,
    hasMore,
    searchPolls,
    loadMore,
    reset: resetSearch,
    updatePollInResults
  } = useAdvancedSearch();

  // Debounce search query to avoid too many requests
  const debouncedQuery = useDebounce(query, 300);

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('flashpolls_recent_searches');
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  // Save search to recent searches
  const saveToRecent = (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    
    const updated = [searchQuery, ...recentSearches.filter(s => s !== searchQuery)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('flashpolls_recent_searches', JSON.stringify(updated));
  };

  // Perform advanced search when query or filters change
  useEffect(() => {
    if (debouncedQuery.trim() || Object.keys(filters).some(key => 
      key !== 'sortBy' && filters[key as keyof SearchFiltersType]
    )) {
      if (activeTab === 'polls') {
        searchPolls(debouncedQuery, filters);
        setHasSearched(true);
      }
    } else {
      resetSearch();
      setHasSearched(false);
    }
  }, [debouncedQuery, filters, activeTab]); // Remove function dependencies to prevent infinite loop

  // Handle vote with optimistic updates
  const handleVote = useCallback(async (pollId: string, optionId: string) => {
    await onVote(pollId, optionId);
    // Update the poll in search results optimistically
    updatePollInResults(pollId, { 
      user_vote: { 
        id: 'temp', 
        poll_id: pollId, 
        option_id: optionId, 
        created_at: new Date().toISOString() 
      } as any
    });
  }, [onVote, updatePollInResults]);

  // Handle like with optimistic updates
  const handleLike = useCallback(async (pollId: string) => {
    await onLike(pollId);
    // Find current poll to toggle like status
    const currentPoll = searchResults.find(p => p.id === pollId);
    const hasLike = currentPoll?.user_like;
    
    updatePollInResults(pollId, { 
      user_like: hasLike ? undefined : { 
        id: 'temp', 
        poll_id: pollId, 
        created_at: new Date().toISOString() 
      } as any
    });
  }, [onLike, updatePollInResults, searchResults]);

  const handleSearch = (searchQuery: string) => {
    setQuery(searchQuery);
    if (searchQuery.trim()) {
      saveToRecent(searchQuery.trim());
      if (activeTab === 'users') {
        searchUsers(searchQuery);
      }
    } else if (activeTab === 'users') {
      searchUsers('');
    }
  };

  const handleFiltersChange = (newFilters: SearchFiltersType) => {
    setFilters(newFilters);
  };

  const handleClearFilters = () => {
    setFilters({ sortBy: 'trending' });
    setFiltersExpanded(false);
  };

  const handleLoadMore = () => {
    if (hasMore && !searchLoading) {
      loadMore(debouncedQuery, filters);
    }
  };

  const clearRecent = () => {
    setRecentSearches([]);
    localStorage.removeItem('flashpolls_recent_searches');
  };

  const handleUserSelect = (userId: string) => {
    if (onUserSelect) {
      onUserSelect(userId);
      onClose();
    }
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab as 'polls' | 'users');
    if (tab === 'users' && query.trim()) {
      searchUsers(query);
    }
  };

  const popularSearches = ['tecnología', 'deportes', 'entretenimiento', 'versus', 'política'];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl h-[80vh] flex flex-col p-0">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Buscar
          </DialogTitle>
        </DialogHeader>

        <div className="px-6 space-y-4">
          <Tabs value={activeTab} onValueChange={handleTabChange}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="polls" className="flex items-center gap-2">
                <Hash className="w-4 h-4" />
                Encuestas
              </TabsTrigger>
              <TabsTrigger value="users" className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                Usuarios
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              type="text"
              placeholder={
                activeTab === 'polls' 
                  ? "Buscar encuestas por título o categoría..."
                  : "Buscar usuarios por nombre o @usuario..."
              }
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-10 pr-10"
              autoFocus
            />
            {query && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setQuery('')}
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-auto px-6 pb-6">
          <Tabs value={activeTab} onValueChange={handleTabChange}>
            <TabsContent value="polls" className="mt-4">
              {/* Search Filters */}
              <SearchFilters
                filters={filters}
                onFiltersChange={handleFiltersChange}
                onClearFilters={handleClearFilters}
                isExpanded={filtersExpanded}
                onToggleExpanded={() => setFiltersExpanded(!filtersExpanded)}
              />

              {!hasSearched ? (
                <div className="space-y-6">
                  {/* Recent Searches */}
                  {recentSearches.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-medium flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          Búsquedas Recientes
                        </h3>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={clearRecent}
                          className="text-xs text-muted-foreground"
                        >
                          Limpiar
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {recentSearches.map((search, index) => (
                          <Badge
                            key={index}
                            variant="secondary"
                            className="cursor-pointer hover:bg-muted/80"
                            onClick={() => handleSearch(search)}
                          >
                            {search}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Popular Searches */}
                  <div>
                    <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" />
                      Búsquedas Populares
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {popularSearches.map((search, index) => (
                        <Badge
                          key={index}
                          variant="outline"
                          className="cursor-pointer hover:bg-muted/50"
                          onClick={() => handleSearch(search)}
                        >
                          <Hash className="w-3 h-3 mr-1" />
                          {search}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              ) : searchLoading && searchResults.length === 0 ? (
                <div className="text-center py-8">
                  <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
                  <p className="text-muted-foreground">Buscando encuestas...</p>
                </div>
              ) : searchError ? (
                <div className="text-center py-8">
                  <Search className="w-12 h-12 text-destructive mx-auto mb-3" />
                  <p className="text-destructive mb-2">Error en la búsqueda</p>
                  <p className="text-sm text-muted-foreground">{searchError}</p>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="text-center py-8">
                  <Search className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground mb-2">
                    No se encontraron encuestas
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Intenta ajustar los filtros de búsqueda
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {searchResults.length} resultado{searchResults.length !== 1 ? 's' : ''} encontrado{searchResults.length !== 1 ? 's' : ''}
                  </p>
                  
                  <div className="space-y-4">
                    {searchResults.map((poll) => (
                      poll.type === 'versus' ? (
                        <VersusCard
                          key={poll.id}
                          poll={poll}
                          onVote={(optionId) => handleVote(poll.id, optionId)}
                          onLike={() => handleLike(poll.id)}
                          onComment={() => onComment(poll.id)}
                          onShare={() => onShare(poll.id)}
                        />
                      ) : (
                        <PollCard
                          key={poll.id}
                          poll={poll}
                          onVote={(optionId) => handleVote(poll.id, optionId)}
                          onLike={() => handleLike(poll.id)}
                          onComment={() => onComment(poll.id)}
                          onShare={() => onShare(poll.id)}
                        />
                      )
                    ))}
                  </div>

                  {/* Load More Button */}
                  {hasMore && (
                    <div className="text-center pt-4">
                      <Button 
                        variant="outline" 
                        onClick={handleLoadMore}
                        disabled={searchLoading}
                        className="flex items-center gap-2"
                      >
                        {searchLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Cargando...
                          </>
                        ) : (
                          'Cargar más resultados'
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="users" className="mt-4">
              {!query.trim() ? (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground mb-2">
                    Busca usuarios por nombre o @usuario
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Encuentra personas para iniciar conversaciones
                  </p>
                </div>
              ) : usersLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3"></div>
                  <p className="text-muted-foreground">Buscando usuarios...</p>
                </div>
              ) : users.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground mb-2">
                    No se encontraron usuarios para "{query}"
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Intenta con otros términos de búsqueda
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-muted-foreground mb-4">
                    {users.length} usuario{users.length !== 1 ? 's' : ''} encontrado{users.length !== 1 ? 's' : ''} para "{query}"
                  </p>
                  <div className="space-y-3">
                    {users.map((user) => (
                      <UserCard
                        key={user.user_id}
                        user={user}
                        onClick={() => handleUserSelect(user.user_id)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}