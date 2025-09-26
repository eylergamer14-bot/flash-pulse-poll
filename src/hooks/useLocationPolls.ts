import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useGeolocation } from './useGeolocation';

interface LocationPoll {
  id: string;
  title: string;
  description?: string;
  created_at: string;
  votes_count: number;
  likes_count: number;
  distance?: number;
  location_info?: {
    country: string;
    region?: string;
    city?: string;
  };
}

export function useLocationPolls() {
  const [polls, setPolls] = useState<LocationPoll[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { coordinates, requestLocation, getLocationInfo } = useGeolocation();

  // Get polls near user's location
  const fetchNearbyPolls = async (lat?: number, lng?: number, radius = 50) => {
    setLoading(true);
    setError(null);

    try {
      // If no coordinates provided, try to get current location
      let latitude = lat;
      let longitude = lng;

      if (!latitude || !longitude) {
        if (coordinates) {
          latitude = coordinates.latitude;
          longitude = coordinates.longitude;
        } else {
          try {
            const coords = await requestLocation();
            latitude = coords?.latitude;
            longitude = coords?.longitude;
          } catch (err) {
            // Fallback to global polls if location not available
            return fetchGlobalPolls();
          }
        }
      }

      if (!latitude || !longitude) {
        return fetchGlobalPolls();
      }

      // Get user's location info for context
      const locationInfo = await getLocationInfo(latitude, longitude);

      // Fetch polls with location filtering
      // This is a simplified version - in production you might want to use PostGIS
      const { data: allPolls, error: pollsError } = await supabase
        .from('polls')
        .select(`
          id,
          title,
          description,
          created_at,
          votes_count,
          likes_count,
          poll_options (
            id,
            text,
            votes_count
          ),
          profiles (
            username,
            display_name,
            is_verified
          )
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(20);

      if (pollsError) throw pollsError;

      // For now, return all polls but prioritize those from same country/region
      // In a real implementation, you'd store location data with polls
      const processedPolls: LocationPoll[] = (allPolls || []).map(poll => ({
        id: poll.id,
        title: poll.title,
        description: poll.description,
        created_at: poll.created_at,
        votes_count: poll.votes_count,
        likes_count: poll.likes_count,
        location_info: locationInfo
      }));

      setPolls(processedPolls);
    } catch (err) {
      console.error('Error fetching nearby polls:', err);
      setError('Error al cargar encuestas cercanas');
      // Fallback to global polls
      fetchGlobalPolls();
    } finally {
      setLoading(false);
    }
  };

  // Fallback to global polls
  const fetchGlobalPolls = async () => {
    try {
      const { data: globalPolls, error } = await supabase
        .from('polls')
        .select(`
          id,
          title,
          description,
          created_at,
          votes_count,
          likes_count,
          poll_options (
            id,
            text,
            votes_count
          ),
          profiles (
            username,
            display_name,
            is_verified
          )
        `)
        .eq('is_active', true)
        .eq('is_global', true)
        .order('trending_score', { ascending: false })
        .limit(15);

      if (error) throw error;

      const processedPolls: LocationPoll[] = (globalPolls || []).map(poll => ({
        id: poll.id,
        title: poll.title,
        description: poll.description,
        created_at: poll.created_at,
        votes_count: poll.votes_count,
        likes_count: poll.likes_count,
        location_info: { country: 'Global' }
      }));

      setPolls(processedPolls);
    } catch (err) {
      console.error('Error fetching global polls:', err);
      setError('Error al cargar encuestas');
    }
  };

  // Auto-fetch on mount
  useEffect(() => {
    fetchNearbyPolls();
  }, [coordinates]);

  return {
    polls,
    loading,
    error,
    fetchNearbyPolls,
    fetchGlobalPolls,
    refetch: () => fetchNearbyPolls()
  };
}