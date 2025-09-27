import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface VoteLocation {
  country_code: string;
  city?: string;
  latitude: number;
  longitude: number;
  option_id: string;
  option_text: string;
  vote_count: number;
}

export interface GlobalPollMapData {
  poll_id: string;
  poll_title: string;
  locations: VoteLocation[];
  total_votes: number;
}

export const useGlobalPollMap = (pollId?: string) => {
  const [mapData, setMapData] = useState<GlobalPollMapData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMapData = async () => {
    if (!pollId) {
      setMapData(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get poll info
      const { data: poll, error: pollError } = await supabase
        .from('polls')
        .select('id, title')
        .eq('id', pollId)
        .eq('is_global', true)
        .single();

      if (pollError) throw pollError;

      // Get votes with location and option info
      const { data: votes, error: votesError } = await supabase
        .from('votes')
        .select(`
          country_code,
          city,
          latitude,
          longitude,
          option_id,
          poll_options!inner(text)
        `)
        .eq('poll_id', pollId)
        .not('latitude', 'is', null)
        .not('longitude', 'is', null)
        .not('country_code', 'is', null);

      if (votesError) throw votesError;

      // Group votes by location and option
      const locationMap = new Map<string, VoteLocation>();
      
      votes?.forEach((vote: any) => {
        const key = `${vote.latitude}-${vote.longitude}-${vote.option_id}`;
        
        if (locationMap.has(key)) {
          locationMap.get(key)!.vote_count += 1;
        } else {
          locationMap.set(key, {
            country_code: vote.country_code,
            city: vote.city,
            latitude: vote.latitude,
            longitude: vote.longitude,
            option_id: vote.option_id,
            option_text: vote.poll_options.text,
            vote_count: 1
          });
        }
      });

      const locations = Array.from(locationMap.values());
      const total_votes = locations.reduce((sum, loc) => sum + loc.vote_count, 0);

      setMapData({
        poll_id: poll.id,
        poll_title: poll.title,
        locations,
        total_votes
      });

    } catch (err: any) {
      console.error('Error fetching map data:', err);
      setError(err.message || 'Error loading map data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMapData();
  }, [pollId]);

  // Real-time subscription for new votes
  useEffect(() => {
    if (!pollId) return;

    const channel = supabase
      .channel('vote-location-updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'votes',
          filter: `poll_id=eq.${pollId}`
        },
        () => {
          // Refetch data when new votes come in
          fetchMapData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [pollId]);

  return {
    mapData,
    loading,
    error,
    refetch: fetchMapData
  };
};