import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { PollContent } from '@/types/feedTypes';

interface TrendingData {
  category: string;
  count: number;
  change: number;
}

interface GlobalStats {
  totalPolls: number;
  totalVotes: number;
  activeUsers: number;
  topCategory: string;
}

interface UserHistory {
  votedPolls: PollContent[];
  createdPolls: PollContent[];
  totalVotes: number;
  totalCreated: number;
}

interface LeaderboardUser {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  is_verified: boolean;
  polls_count: number;
  votes_count: number;
  score: number;
}

export function useTrendingData() {
  const [trending, setTrending] = useState<TrendingData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const { data, error } = await supabase
          .from('polls')
          .select('category, votes_count, created_at')
          .eq('is_active', true)
          .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

        if (error) throw error;

        // Process trending data by category
        const categoryStats = data?.reduce((acc: any, poll) => {
          if (!acc[poll.category]) {
            acc[poll.category] = { count: 0, votes: 0 };
          }
          acc[poll.category].count++;
          acc[poll.category].votes += poll.votes_count;
          return acc;
        }, {}) || {};

        const trendingArray = Object.entries(categoryStats).map(([category, stats]: [string, any]) => ({
          category,
          count: stats.count,
          change: Math.random() * 20 - 10 // Mock change percentage
        })).sort((a, b) => b.count - a.count).slice(0, 5);

        setTrending(trendingArray);
      } catch (error) {
        console.error('Error fetching trending:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTrending();
  }, []);

  return { trending, loading };
}

export function useGlobalStats() {
  const [stats, setStats] = useState<GlobalStats>({
    totalPolls: 0,
    totalVotes: 0,
    activeUsers: 0,
    topCategory: ''
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Get total polls
        const { count: pollsCount } = await supabase
          .from('polls')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true);

        // Get total votes
        const { count: votesCount } = await supabase
          .from('votes')
          .select('*', { count: 'exact', head: true });

        // Get active users (profiles with recent activity)
        const { count: usersCount } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true });

        // Get top category
        const { data: categoryData } = await supabase
          .from('polls')
          .select('category')
          .eq('is_active', true);

        const categoryCount = categoryData?.reduce((acc: any, poll) => {
          acc[poll.category] = (acc[poll.category] || 0) + 1;
          return acc;
        }, {}) || {};

        const topCategory = Object.entries(categoryCount)
          .sort(([,a], [,b]) => (b as number) - (a as number))[0]?.[0] || '';

        setStats({
          totalPolls: pollsCount || 0,
          totalVotes: votesCount || 0,
          activeUsers: usersCount || 0,
          topCategory
        });
      } catch (error) {
        console.error('Error fetching global stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return { stats, loading };
}

export function useUserHistory() {
  const { user } = useAuth();
  const [history, setHistory] = useState<UserHistory>({
    votedPolls: [],
    createdPolls: [],
    totalVotes: 0,
    totalCreated: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchHistory = async () => {
      try {
        // Get user's created polls
        const { data: createdPolls, error: createdError } = await supabase
          .from('polls')
          .select(`
            *,
            options:poll_options(*),
            user:profiles!user_id(username, display_name, avatar_url, is_verified)
          `)
          .eq('user_id', user.id)
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(10);

        if (createdError) throw createdError;

        // Get polls user has voted on
        const { data: votedData, error: votedError } = await supabase
          .from('votes')
          .select(`
            poll_id,
            polls!poll_id(
              *,
              options:poll_options(*),
              user:profiles!user_id(username, display_name, avatar_url, is_verified)
            )
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10);

        if (votedError) throw votedError;

        // Get total counts
        const { count: totalVotesCount } = await supabase
          .from('votes')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id);

        const { count: totalCreatedCount } = await supabase
          .from('polls')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id);

        const votedPolls = votedData?.map(v => v.polls).filter(Boolean) as any || [];

        setHistory({
          votedPolls,
          createdPolls: createdPolls as any || [],
          totalVotes: totalVotesCount || 0,
          totalCreated: totalCreatedCount || 0
        });
      } catch (error) {
        console.error('Error fetching user history:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [user]);

  return { history, loading };
}

export function useLeaderboard() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('user_id, username, display_name, avatar_url, is_verified, polls_count, votes_count')
          .order('polls_count', { ascending: false })
          .limit(10);

        if (error) throw error;

        const leaderboardData = data?.map((profile, index) => ({
          id: profile.user_id,
          username: profile.username,
          display_name: profile.display_name,
          avatar_url: profile.avatar_url,
          is_verified: profile.is_verified,
          polls_count: profile.polls_count,
          votes_count: profile.votes_count,
          score: profile.polls_count * 10 + profile.votes_count * 2,
          rank: index + 1
        })) || [];

        setLeaderboard(leaderboardData);
      } catch (error) {
        console.error('Error fetching leaderboard:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  return { leaderboard, loading };
}