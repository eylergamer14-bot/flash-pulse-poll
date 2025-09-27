import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface AdvancedAnalyticsParams {
  pollId?: string;
  dateRange: number;
  filters: {
    category: string;
    country: string;
    device: string;
  };
}

interface OverviewData {
  totalViews: number;
  viewsChange: number;
  engagementRate: number;
  engagementChange: number;
  activeUsers: number;
  usersChange: number;
  totalPolls: number;
  pollsChange: number;
  activityData: Array<{
    date: string;
    views: number;
    votes: number;
    likes: number;
    comments: number;
  }>;
  performanceData: Array<{
    date: string;
    response_time: number;
    engagement_rate: number;
  }>;
}

interface TopPoll {
  id: string;
  title: string;
  views: number;
  votes: number;
  likes: number;
  comments: number;
  engagement_score: number;
}

// Cache for analytics data
const analyticsCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const useAdvancedAnalytics = ({ pollId, dateRange, filters }: AdvancedAnalyticsParams) => {
  const [overviewData, setOverviewData] = useState<OverviewData | null>(null);
  const [engagementData, setEngagementData] = useState<any[]>([]);
  const [userGrowthData, setUserGrowthData] = useState<any[]>([]);
  const [geographicData, setGeographicData] = useState<any[]>([]);
  const [deviceData, setDeviceData] = useState<any[]>([]);
  const [hourlyData, setHourlyData] = useState<any[]>([]);
  const [topPolls, setTopPolls] = useState<TopPoll[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Generate cache key
  const cacheKey = useMemo(() => {
    return `analytics_${pollId || 'global'}_${dateRange}_${JSON.stringify(filters)}`;
  }, [pollId, dateRange, filters]);

  // Check cache
  const getCachedData = useCallback((key: string) => {
    const cached = analyticsCache.get(key);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }
    return null;
  }, []);

  // Set cache
  const setCachedData = useCallback((key: string, data: any) => {
    analyticsCache.set(key, {
      data,
      timestamp: Date.now()
    });
  }, []);

  const fetchAdvancedAnalytics = useCallback(async () => {
    // Check cache first
    const cachedData = getCachedData(cacheKey);
    if (cachedData) {
      setOverviewData(cachedData.overviewData);
      setEngagementData(cachedData.engagementData);
      setUserGrowthData(cachedData.userGrowthData);
      setGeographicData(cachedData.geographicData);
      setDeviceData(cachedData.deviceData);
      setHourlyData(cachedData.hourlyData);
      setTopPolls(cachedData.topPolls);
      setLastUpdated(new Date(cachedData.lastUpdated));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - dateRange * 24 * 60 * 60 * 1000);
      const previousStartDate = new Date(startDate.getTime() - dateRange * 24 * 60 * 60 * 1000);

      // Base query filters
      let baseQuery = supabase
        .from('poll_analytics_events')
        .select('*')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      if (pollId) {
        baseQuery = baseQuery.eq('poll_id', pollId);
      }

      if (filters.country && filters.country !== 'all') {
        baseQuery = baseQuery.eq('country_code', filters.country);
      }

      if (filters.device && filters.device !== 'all') {
        baseQuery = baseQuery.eq('device_type', filters.device);
      }

      const { data: currentPeriodData, error: currentError } = await baseQuery;
      
      if (currentError) throw currentError;

      // Previous period for comparison
      let previousQuery = supabase
        .from('poll_analytics_events')
        .select('*')
        .gte('created_at', previousStartDate.toISOString())
        .lt('created_at', startDate.toISOString());

      if (pollId) {
        previousQuery = previousQuery.eq('poll_id', pollId);
      }

      const { data: previousPeriodData } = await previousQuery;

      // Process overview data
      const currentViews = currentPeriodData?.filter(e => e.event_type === 'view').length || 0;
      const currentVotes = currentPeriodData?.filter(e => e.event_type === 'vote').length || 0;
      const currentLikes = currentPeriodData?.filter(e => e.event_type === 'like').length || 0;
      const currentComments = currentPeriodData?.filter(e => e.event_type === 'comment').length || 0;
      const currentShares = currentPeriodData?.filter(e => e.event_type === 'share').length || 0;

      const previousViews = previousPeriodData?.filter(e => e.event_type === 'view').length || 0;
      const previousInteractions = previousPeriodData?.filter(e => 
        ['vote', 'like', 'comment', 'share'].includes(e.event_type)
      ).length || 0;

      const currentInteractions = currentVotes + currentLikes + currentComments + currentShares;
      const currentEngagementRate = currentViews > 0 ? Math.round((currentInteractions / currentViews) * 100) : 0;
      const previousEngagementRate = previousViews > 0 ? Math.round((previousInteractions / previousViews) * 100) : 0;

      // Get unique users
      const currentUsers = new Set(currentPeriodData?.filter(e => e.user_id).map(e => e.user_id)).size;
      const { data: previousUsersData } = await supabase
        .from('poll_analytics_events')
        .select('user_id')
        .gte('created_at', previousStartDate.toISOString())
        .lt('created_at', startDate.toISOString())
        .not('user_id', 'is', null);
      
      const previousUsers = new Set(previousUsersData?.map(e => e.user_id)).size;

      // Get polls data
      let pollsQuery = supabase
        .from('polls')
        .select('id, title, votes_count, likes_count, comments_count, created_at')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString())
        .eq('is_active', true);

      if (filters.category && filters.category !== 'all') {
        pollsQuery = pollsQuery.eq('category', filters.category as any);
      }

      const { data: currentPolls } = await pollsQuery;
      const currentPollsCount = currentPolls?.length || 0;

      const { data: previousPolls } = await supabase
        .from('polls')
        .select('id')
        .gte('created_at', previousStartDate.toISOString())
        .lt('created_at', startDate.toISOString())
        .eq('is_active', true);
      
      const previousPollsCount = previousPolls?.length || 0;

      // Calculate changes
      const viewsChange = previousViews > 0 ? Math.round(((currentViews - previousViews) / previousViews) * 100) : 0;
      const engagementChange = previousEngagementRate > 0 ? Math.round(((currentEngagementRate - previousEngagementRate) / previousEngagementRate) * 100) : 0;
      const usersChange = previousUsers > 0 ? Math.round(((currentUsers - previousUsers) / previousUsers) * 100) : 0;
      const pollsChange = previousPollsCount > 0 ? Math.round(((currentPollsCount - previousPollsCount) / previousPollsCount) * 100) : 0;

      // Generate daily activity data
      const dateRange_ = Array.from({ length: dateRange }, (_, i) => {
        const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
        return date.toISOString().split('T')[0];
      });

      const activityData = dateRange_.map(date => {
        const dayStart = `${date}T00:00:00`;
        const dayEnd = `${date}T23:59:59`;
        
        const dayData = currentPeriodData?.filter(e => 
          e.created_at >= dayStart && e.created_at <= dayEnd
        ) || [];

        return {
          date,
          views: dayData.filter(e => e.event_type === 'view').length,
          votes: dayData.filter(e => e.event_type === 'vote').length,
          likes: dayData.filter(e => e.event_type === 'like').length,
          comments: dayData.filter(e => e.event_type === 'comment').length
        };
      });

      // Generate hourly data
      const hourlyStats: Record<string, number> = {};
      currentPeriodData?.forEach(event => {
        const hour = new Date(event.created_at).getHours();
        const hourKey = `${hour.toString().padStart(2, '0')}:00`;
        hourlyStats[hourKey] = (hourlyStats[hourKey] || 0) + 1;
      });

      const hourlyData_ = Object.entries(hourlyStats)
        .map(([name, activity]) => ({ name, activity }))
        .sort((a, b) => parseInt(a.name) - parseInt(b.name));

      // Generate engagement data
      const engagementData_ = dateRange_.map(date => {
        const dayStart = `${date}T00:00:00`;
        const dayEnd = `${date}T23:59:59`;
        
        const dayData = currentPeriodData?.filter(e => 
          e.created_at >= dayStart && e.created_at <= dayEnd
        ) || [];

        return {
          date,
          likes: dayData.filter(e => e.event_type === 'like').length,
          comments: dayData.filter(e => e.event_type === 'comment').length,
          shares: dayData.filter(e => e.event_type === 'share').length
        };
      });

      // Generate user growth data
      const { data: allProfiles } = await supabase
        .from('profiles')
        .select('created_at')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      const userGrowthData_ = dateRange_.map((date, index) => {
        const dayStart = `${date}T00:00:00`;
        const dayEnd = `${date}T23:59:59`;

        const newUsers = allProfiles?.filter(p => 
          p.created_at >= dayStart && p.created_at <= dayEnd
        ).length || 0;

        const totalUsers = allProfiles?.filter(p => 
          p.created_at <= dayEnd
        ).length || 0;

        return {
          date,
          newUsers,
          totalUsers
        };
      });

      // Generate geographic data
      const countryCounts: Record<string, number> = {};
      currentPeriodData?.forEach(event => {
        if (event.country_code) {
          countryCounts[event.country_code] = (countryCounts[event.country_code] || 0) + 1;
        }
      });

      const geographicData_ = Object.entries(countryCounts)
        .map(([name, value]) => ({ name: name.toUpperCase(), value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);

      // Generate device data
      const deviceCounts: Record<string, number> = {};
      currentPeriodData?.forEach(event => {
        if (event.device_type) {
          deviceCounts[event.device_type] = (deviceCounts[event.device_type] || 0) + 1;
        }
      });

      const deviceData_ = Object.entries(deviceCounts)
        .map(([name, value]) => ({ 
          name: name.charAt(0).toUpperCase() + name.slice(1), 
          value 
        }));

      // Generate top polls with engagement scores
      const topPolls_: TopPoll[] = currentPolls?.map(poll => {
        const pollEvents = currentPeriodData?.filter(e => e.poll_id === poll.id) || [];
        const views = pollEvents.filter(e => e.event_type === 'view').length;
        const votes = poll.votes_count || 0;
        const likes = poll.likes_count || 0;
        const comments = poll.comments_count || 0;
        
        const engagement_score = views > 0 ? Math.round(((votes + likes * 2 + comments * 3) / views) * 100) : 0;

        return {
          id: poll.id,
          title: poll.title,
          views,
          votes,
          likes,
          comments,
          engagement_score
        };
      })
      .sort((a, b) => b.engagement_score - a.engagement_score)
      .slice(0, 10) || [];

      // Performance data (simulated for now)
      const performanceData = dateRange_.map(date => ({
        date,
        response_time: 150 + Math.random() * 100,
        engagement_rate: Math.random() * 100
      }));

      const overview: OverviewData = {
        totalViews: currentViews,
        viewsChange,
        engagementRate: currentEngagementRate,
        engagementChange,
        activeUsers: currentUsers,
        usersChange,
        totalPolls: currentPollsCount,
        pollsChange,
        activityData,
        performanceData
      };

      // Set all data
      setOverviewData(overview);
      setEngagementData(engagementData_);
      setUserGrowthData(userGrowthData_);
      setGeographicData(geographicData_);
      setDeviceData(deviceData_);
      setHourlyData(hourlyData_);
      setTopPolls(topPolls_);
      setLastUpdated(new Date());

      // Cache the results
      const cacheData = {
        overviewData: overview,
        engagementData: engagementData_,
        userGrowthData: userGrowthData_,
        geographicData: geographicData_,
        deviceData: deviceData_,
        hourlyData: hourlyData_,
        topPolls: topPolls_,
        lastUpdated: Date.now()
      };
      setCachedData(cacheKey, cacheData);

    } catch (err) {
      console.error('Error fetching advanced analytics:', err);
      setError('Error al cargar los datos de analytics');
    } finally {
      setLoading(false);
    }
  }, [pollId, dateRange, filters, cacheKey, getCachedData, setCachedData]);

  const exportReport = useCallback(async () => {
    const reportData = {
      generatedAt: new Date().toISOString(),
      period: `${dateRange} days`,
      filters,
      overview: overviewData,
      engagement: engagementData,
      userGrowth: userGrowthData,
      geographic: geographicData,
      devices: deviceData,
      hourly: hourlyData,
      topContent: topPolls
    };

    const dataStr = JSON.stringify(reportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `analytics_report_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  }, [dateRange, filters, overviewData, engagementData, userGrowthData, geographicData, deviceData, hourlyData, topPolls]);

  const refetch = useCallback(() => {
    // Clear cache for this key
    analyticsCache.delete(cacheKey);
    fetchAdvancedAnalytics();
  }, [cacheKey, fetchAdvancedAnalytics]);

  useEffect(() => {
    fetchAdvancedAnalytics();
  }, [fetchAdvancedAnalytics]);

  return {
    overviewData,
    engagementData,
    userGrowthData,
    geographicData,
    deviceData,
    hourlyData,
    topPolls,
    loading,
    error,
    lastUpdated,
    refetch,
    exportReport
  };
};