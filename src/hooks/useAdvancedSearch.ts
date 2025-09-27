import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { PollContent, Poll, Versus } from '@/types/feedTypes';
import { SearchFilters } from '@/components/search/SearchFilters';

interface AdvancedSearchResult {
  polls: PollContent[];
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  totalCount: number;
}

export function useAdvancedSearch() {
  const [results, setResults] = useState<AdvancedSearchResult>({
    polls: [],
    loading: false,
    error: null,
    hasMore: false,
    totalCount: 0
  });
  const [currentPage, setCurrentPage] = useState(0);
  const { user } = useAuth();
  
  const POLLS_PER_PAGE = 10;

  const searchPolls = useCallback(async (
    query: string = '', 
    filters: SearchFilters, 
    page: number = 0,
    append: boolean = false
  ) => {
    try {
      setResults(prev => ({ ...prev, loading: true, error: null }));

      // Convert filters to function parameters
      const searchParams = {
        search_query: query.trim(),
        category_filter: filters.category as any || null,
        poll_type_filter: filters.pollType as any || null,
        date_from: filters.dateFrom ? filters.dateFrom.toISOString().split('T')[0] : null,
        date_to: filters.dateTo ? filters.dateTo.toISOString().split('T')[0] : null,
        sort_by: filters.sortBy || 'trending',
        limit_count: POLLS_PER_PAGE,
        offset_param: page * POLLS_PER_PAGE
      };

      const { data: pollsData, error } = await supabase
        .rpc('advanced_search_polls', searchParams);

      if (error) throw error;

      // Process polls to add user profile and vote/like data
      const processedPolls: PollContent[] = [];
      
      for (const poll of pollsData || []) {
        // Get poll options
        const { data: options } = await supabase
          .from('poll_options')
          .select('*')
          .eq('poll_id', poll.id)
          .order('order_index');

        // Get user profile
        const { data: profileData } = await supabase
          .from('profiles')
          .select('username, display_name, avatar_url, is_verified, is_admin')
          .eq('user_id', poll.user_id)
          .maybeSingle();

        // Get user vote and like if authenticated
        let userVote = null;
        let userLike = null;
        
        if (user) {
          const [voteResult, likeResult] = await Promise.all([
            supabase
              .from('votes')
              .select('option_id')
              .eq('poll_id', poll.id)
              .eq('user_id', user.id)
              .maybeSingle(),
            supabase
              .from('likes')
              .select('id')
              .eq('poll_id', poll.id)
              .eq('user_id', user.id)
              .maybeSingle()
          ]);
          
          userVote = voteResult.data;
          userLike = likeResult.data;
        }

        const userData = profileData ? {
          ...profileData,
          id: poll.user_id,
          created_at: poll.created_at
        } : null;

        const processedPoll = {
          ...poll,
          options: options || [],
          user: userData,
          user_vote: userVote,
          user_like: userLike
        };

        // Cast to PollContent (the type system will handle the union)
        processedPolls.push(processedPoll as PollContent);
      }

      const hasMore = processedPolls.length === POLLS_PER_PAGE;

      setResults(prev => ({
        polls: append ? [...prev.polls, ...processedPolls] : processedPolls,
        loading: false,
        error: null,
        hasMore,
        totalCount: append ? prev.totalCount + processedPolls.length : processedPolls.length
      }));

      return processedPolls;
    } catch (err: any) {
      console.error('Error in advanced search:', err);
      setResults(prev => ({
        ...prev,
        loading: false,
        error: err.message || 'Error en la búsqueda'
      }));
      return [];
    }
  }, [user?.id]); // Only depend on user.id, not the entire user object

  const loadMore = useCallback(async (query: string, filters: SearchFilters) => {
    const nextPage = currentPage + 1;
    await searchPolls(query, filters, nextPage, true);
    setCurrentPage(nextPage);
  }, [currentPage, searchPolls]);

  const reset = useCallback(() => {
    setResults({
      polls: [],
      loading: false,
      error: null,
      hasMore: false,
      totalCount: 0
    });
    setCurrentPage(0);
  }, []);

  const updatePollInResults = useCallback((pollId: string, updates: Partial<PollContent>) => {
    setResults(prev => ({
      ...prev,
      polls: prev.polls.map(poll => 
        poll.id === pollId ? { ...poll, ...updates } as PollContent : poll
      )
    }));
  }, []);

  return {
    ...results,
    searchPolls: (query: string, filters: SearchFilters) => {
      setCurrentPage(0);
      return searchPolls(query, filters, 0, false);
    },
    loadMore,
    reset,
    updatePollInResults
  };
}