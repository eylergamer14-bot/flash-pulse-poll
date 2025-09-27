import { useState, useCallback } from 'react';

interface LoadingState {
  isLoading: boolean;
  error: string | null;
  data: any;
}

interface UseLoadingStateOptions {
  initialLoading?: boolean;
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
}

export function useLoadingState(options: UseLoadingStateOptions = {}) {
  const { initialLoading = false, onSuccess, onError } = options;
  
  const [state, setState] = useState<LoadingState>({
    isLoading: initialLoading,
    error: null,
    data: null,
  });

  const setLoading = useCallback((loading: boolean) => {
    setState(prev => ({ ...prev, isLoading: loading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error, isLoading: false }));
    if (error && onError) {
      onError(error);
    }
  }, [onError]);

  const setData = useCallback((data: any) => {
    setState(prev => ({ ...prev, data, error: null, isLoading: false }));
    if (onSuccess) {
      onSuccess(data);
    }
  }, [onSuccess]);

  const executeAsync = useCallback(async (asyncFunction: () => Promise<any>) => {
    setLoading(true);
    try {
      const result = await asyncFunction();
      setData(result);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      throw err;
    }
  }, [setLoading, setData, setError]);

  const reset = useCallback(() => {
    setState({
      isLoading: false,
      error: null,
      data: null,
    });
  }, []);

  return {
    ...state,
    setLoading,
    setError,
    setData,
    executeAsync,
    reset,
  };
}