import { useEffect, useMemo, useRef } from 'react';
import { useGlobalPollForMap } from './useGlobalPollForMap';
import { usePollOptionStats } from './usePollOptionStats';
import { useChoroplethData } from './useChoroplethData';

type MapStatus = 'idle' | 'loading' | 'ready' | 'error' | 'no-poll';

interface UseMapDataResult {
  status: MapStatus;
  pollId: string | undefined;
  pollOptions: ReturnType<typeof usePollOptionStats>['data'];
  choroplethData: ReturnType<typeof useChoroplethData>['data'];
  error: Error | null;
  worldFeatures: number;
  usFeatures: number;
  refetch: () => void;
}

/**
 * Centralized hook for map data loading and state management
 * Handles automatic pollId resolution, data fetching, and status tracking
 */
export const useMapData = (explicitPollId?: string, viewMode?: 'world' | 'us'): UseMapDataResult => {
  const abortControllerRef = useRef<AbortController | null>(null);

  // Step 1: Get or fetch pollId
  const { 
    pollId, 
    isLoading: pollIdLoading, 
    error: pollIdError,
    status: pollIdStatus 
  } = useGlobalPollForMap(explicitPollId);

  // Step 2: Fetch poll options with the resolved pollId
  const { 
    data: pollOptions, 
    isLoading: optionsLoading, 
    error: optionsError,
    refetch: refetchOptions 
  } = usePollOptionStats(pollId);

  // Step 3: Fetch choropleth data with the resolved pollId
  const { 
    data: choroplethData, 
    isLoading: dataLoading, 
    error: dataError,
    refetch: refetchData 
  } = useChoroplethData(pollId);

  // Cancel previous fetches when viewMode changes
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      if (import.meta.env.DEV) {
        console.log('🗺️ useMapData: Aborted previous fetch due to viewMode change');
      }
    }
    abortControllerRef.current = new AbortController();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [viewMode]);

  // Calculate feature counts
  const worldFeatures = useMemo(() => 
    choroplethData?.world?.features?.length || 0, 
    [choroplethData]
  );

  const usFeatures = useMemo(() => 
    choroplethData?.us?.features?.length || 0, 
    [choroplethData]
  );

  // Determine overall status
  const status: MapStatus = useMemo(() => {
    // If pollId is still loading
    if (pollIdLoading) {
      return 'loading';
    }

    // If there's no pollId available (no global poll found)
    if (pollIdStatus === 'idle' || !pollId) {
      return 'no-poll';
    }

    // If any data is still loading
    if (optionsLoading || dataLoading) {
      return 'loading';
    }

    // If there's any error
    const error = pollIdError || optionsError || dataError;
    if (error) {
      return 'error';
    }

    // Check if we have all required data
    const hasOptions = (pollOptions?.length || 0) > 0;
    const hasFeatures = worldFeatures > 0 || usFeatures > 0;

    if (hasOptions && hasFeatures) {
      return 'ready';
    }

    // Data loaded but empty
    return 'no-poll';
  }, [
    pollIdLoading,
    pollIdStatus,
    pollId,
    optionsLoading,
    dataLoading,
    pollIdError,
    optionsError,
    dataError,
    pollOptions,
    worldFeatures,
    usFeatures
  ]);

  // Combined error
  const error = pollIdError || optionsError || dataError;

  // Debug logging
  useEffect(() => {
    if (import.meta.env.DEV) {
      console.log('🗺️ useMapData state:', {
        status,
        pollId,
        pollIdStatus,
        optionsCount: pollOptions?.length || 0,
        worldFeatures,
        usFeatures,
        error: error?.message || null
      });
      
      // Log when fetching data for a specific pollId
      if (pollId && (optionsLoading || dataLoading)) {
        console.log('🗺️ Fetching map data for pollId:', pollId);
      }
      
      // Log when no data is returned
      if (pollId && !optionsLoading && !dataLoading && status === 'no-poll') {
        console.log(`🗺️ No data for pollId ${pollId}`);
      }
    }
  }, [status, pollId, pollIdStatus, pollOptions, worldFeatures, usFeatures, error, optionsLoading, dataLoading]);

  // Refetch function
  const refetch = () => {
    refetchOptions();
    refetchData();
  };

  return {
    status,
    pollId,
    pollOptions,
    choroplethData,
    error: error as Error | null,
    worldFeatures,
    usFeatures,
    refetch
  };
};
