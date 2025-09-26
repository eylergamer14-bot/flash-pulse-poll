import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface AnalyticsEvent {
  id: string;
  poll_id: string;
  user_id?: string;
  event_type: string;
  event_data: any;
  created_at: string;
  country_code?: string;
  device_type?: string;
}

interface PollAnalytics {
  views: number;
  votes: number;
  likes: number;
  shares: number;
  comments: number;
  countries: Record<string, number>;
  devices: Record<string, number>;
  hourlyActivity: Record<string, number>;
}

export const usePollAnalytics = (pollId?: string) => {
  const [analytics, setAnalytics] = useState<PollAnalytics | null>(null);
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const trackEvent = async (
    eventType: AnalyticsEvent['event_type'],
    eventData: any = {},
    targetPollId?: string
  ) => {
    if (!targetPollId && !pollId) return;

    try {
      const { error } = await supabase
        .from('poll_analytics_events')
        .insert({
          poll_id: targetPollId || pollId,
          user_id: user?.id,
          event_type: eventType,
          event_data: eventData,
          country_code: eventData.country_code,
          device_type: eventData.device_type || 'web'
        });

      if (error) {
        console.error('Error tracking analytics event:', error);
      }
    } catch (error) {
      console.error('Error tracking analytics event:', error);
    }
  };

  const fetchPollAnalytics = async (targetPollId?: string) => {
    if (!targetPollId && !pollId) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('poll_analytics_events')
        .select('*')
        .eq('poll_id', targetPollId || pollId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching poll analytics:', error);
        return;
      }

      setEvents((data as AnalyticsEvent[]) || []);

      // Calculate analytics summary
      const analyticsData: PollAnalytics = {
        views: data?.filter(e => e.event_type === 'view').length || 0,
        votes: data?.filter(e => e.event_type === 'vote').length || 0,
        likes: data?.filter(e => e.event_type === 'like').length || 0,
        shares: data?.filter(e => e.event_type === 'share').length || 0,
        comments: data?.filter(e => e.event_type === 'comment').length || 0,
        countries: {},
        devices: {},
        hourlyActivity: {}
      };

      // Group by country
      data?.forEach(event => {
        if (event.country_code) {
          analyticsData.countries[event.country_code] = 
            (analyticsData.countries[event.country_code] || 0) + 1;
        }
      });

      // Group by device
      data?.forEach(event => {
        if (event.device_type) {
          analyticsData.devices[event.device_type] = 
            (analyticsData.devices[event.device_type] || 0) + 1;
        }
      });

      // Group by hour
      data?.forEach(event => {
        const hour = new Date(event.created_at).getHours();
        const hourKey = `${hour}:00`;
        analyticsData.hourlyActivity[hourKey] = 
          (analyticsData.hourlyActivity[hourKey] || 0) + 1;
      });

      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error fetching poll analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  // Track view event when poll is viewed
  const trackView = (targetPollId?: string) => {
    trackEvent('view', { timestamp: Date.now() }, targetPollId);
  };

  // Track vote event
  const trackVote = (optionId: string, targetPollId?: string) => {
    trackEvent('vote', { option_id: optionId, timestamp: Date.now() }, targetPollId);
  };

  // Track like event
  const trackLike = (targetPollId?: string) => {
    trackEvent('like', { timestamp: Date.now() }, targetPollId);
  };

  // Track share event
  const trackShare = (platform: string, targetPollId?: string) => {
    trackEvent('share', { platform, timestamp: Date.now() }, targetPollId);
  };

  // Track comment event
  const trackComment = (commentId: string, targetPollId?: string) => {
    trackEvent('comment', { comment_id: commentId, timestamp: Date.now() }, targetPollId);
  };

  useEffect(() => {
    if (pollId) {
      fetchPollAnalytics();
    }
  }, [pollId]);

  return {
    analytics,
    events,
    loading,
    trackView,
    trackVote,
    trackLike,
    trackShare,
    trackComment,
    refetch: () => fetchPollAnalytics()
  };
};