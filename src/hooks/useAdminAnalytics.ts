import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface AnalyticsData {
  date: string;
  users: number;
  polls: number;
  votes: number;
  engagement: number;
}

interface UserGrowthData {
  date: string;
  newUsers: number;
  totalUsers: number;
}

interface EngagementData {
  date: string;
  pollsCreated: number;
  votesReceived: number;
  commentsPosted: number;
  likesReceived: number;
}

export const useAdminAnalytics = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData[]>([]);
  const [userGrowthData, setUserGrowthData] = useState<UserGrowthData[]>([]);
  const [engagementData, setEngagementData] = useState<EngagementData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalyticsData = async (days: number = 30) => {
    setLoading(true);
    setError(null);
    
    try {
      await fetchAnalyticsManually(days);
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError('No se pudieron cargar los datos de analytics');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalyticsManually = async (days: number) => {
    try {
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);
      
      // Create date range array
      const dateRange = Array.from({ length: days }, (_, i) => {
        const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
        return date.toISOString().split('T')[0];
      });

      // Fetch user registrations by day
      const { data: usersData } = await supabase
        .from('profiles')
        .select('created_at')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      // Fetch polls created by day
      const { data: pollsData } = await supabase
        .from('polls')
        .select('created_at')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      // Fetch votes by day
      const { data: votesData } = await supabase
        .from('votes')
        .select('created_at')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      // Fetch comments by day
      const { data: commentsData } = await supabase
        .from('comments')
        .select('created_at')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      // Process data by date
      const processedData = dateRange.map(date => {
        const dayStart = `${date}T00:00:00`;
        const dayEnd = `${date}T23:59:59`;

        const dailyUsers = usersData?.filter(u => 
          u.created_at >= dayStart && u.created_at <= dayEnd
        ).length || 0;

        const dailyPolls = pollsData?.filter(p => 
          p.created_at >= dayStart && p.created_at <= dayEnd
        ).length || 0;

        const dailyVotes = votesData?.filter(v => 
          v.created_at >= dayStart && v.created_at <= dayEnd
        ).length || 0;

        const dailyComments = commentsData?.filter(c => 
          c.created_at >= dayStart && c.created_at <= dayEnd
        ).length || 0;

        // Calculate engagement as a composite score
        const engagement = Math.round(
          (dailyVotes * 0.4 + dailyComments * 0.3 + dailyPolls * 0.3) / Math.max(dailyUsers, 1) * 100
        );

        return {
          date,
          users: dailyUsers,
          polls: dailyPolls,
          votes: dailyVotes,
          engagement: Math.min(engagement, 100) // Cap at 100%
        };
      });

      setAnalyticsData(processedData);

      // Process user growth data
      const userGrowthProcessed = dateRange.map((date, index) => {
        const dayStart = `${date}T00:00:00`;
        const dayEnd = `${date}T23:59:59`;

        const newUsers = usersData?.filter(u => 
          u.created_at >= dayStart && u.created_at <= dayEnd
        ).length || 0;

        const totalUsers = usersData?.filter(u => 
          u.created_at <= dayEnd
        ).length || 0;

        return {
          date,
          newUsers,
          totalUsers
        };
      });

      setUserGrowthData(userGrowthProcessed);

      // Process engagement data
      const engagementProcessed = dateRange.map(date => {
        const dayStart = `${date}T00:00:00`;
        const dayEnd = `${date}T23:59:59`;

        return {
          date,
          pollsCreated: pollsData?.filter(p => 
            p.created_at >= dayStart && p.created_at <= dayEnd
          ).length || 0,
          votesReceived: votesData?.filter(v => 
            v.created_at >= dayStart && v.created_at <= dayEnd
          ).length || 0,
          commentsPosted: commentsData?.filter(c => 
            c.created_at >= dayStart && c.created_at <= dayEnd
          ).length || 0,
          likesReceived: 0 // Will need to add likes data if available
        };
      });

      setEngagementData(engagementProcessed);

    } catch (err) {
      console.error('Error in manual analytics fetch:', err);
      setError('No se pudieron cargar los datos de analytics');
    }
  };

  const getTopUsers = async (limit: number = 10) => {
    try {
      const { data: topUsers } = await supabase
        .from('profiles')
        .select(`
          user_id,
          username,
          display_name,
          polls_count,
          votes_count,
          followers_count,
          created_at
        `)
        .order('polls_count', { ascending: false })
        .limit(limit);

      return topUsers || [];
    } catch (err) {
      console.error('Error fetching top users:', err);
      return [];
    }
  };

  const getRetentionMetrics = async () => {
    try {
      // Calculate user retention for the last 30 days
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      
      const { data: newUsers } = await supabase
        .from('profiles')
        .select('user_id, created_at')
        .gte('created_at', thirtyDaysAgo.toISOString());

      const { data: activeUsers } = await supabase
        .from('votes')
        .select('user_id, created_at')
        .gte('created_at', thirtyDaysAgo.toISOString())
        .not('user_id', 'is', null);

      const activeUserIds = new Set(activeUsers?.map(v => v.user_id) || []);
      const newUserIds = newUsers?.map(u => u.user_id) || [];
      
      const retainedUsers = newUserIds.filter(id => activeUserIds.has(id));
      const retentionRate = newUserIds.length > 0 ? 
        Math.round((retainedUsers.length / newUserIds.length) * 100) : 0;

      return {
        newUsers: newUserIds.length,
        retainedUsers: retainedUsers.length,
        retentionRate
      };
    } catch (err) {
      console.error('Error calculating retention:', err);
      return {
        newUsers: 0,
        retainedUsers: 0,
        retentionRate: 0
      };
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  return {
    analyticsData,
    userGrowthData,
    engagementData,
    loading,
    error,
    refetch: fetchAnalyticsData,
    getTopUsers,
    getRetentionMetrics
  };
};