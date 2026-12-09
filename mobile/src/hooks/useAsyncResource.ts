import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../types';

export interface AsyncResourceState<T> {
  data: T;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  reload: () => Promise<void>;
  refresh: () => Promise<void>;
  setData: React.Dispatch<React.SetStateAction<T>>;
}

export function useAsyncResource<T>(
  fetcher: () => Promise<T>,
  initialValue: T,
  deps: React.DependencyList = [],
): AsyncResourceState<T> {
  const [data, setData] = useState<T>(initialValue);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(
    async (isRefresh: boolean) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const result = await fetcher();
        setData(result);
      } catch (err) {
        const apiErr = err as ApiError;
        setError(apiErr?.message ?? 'Erro ao carregar dados.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps,
  );

  useEffect(() => {
    void execute(false);
  }, [execute]);

  const reload = useCallback(() => execute(false), [execute]);
  const refresh = useCallback(() => execute(true), [execute]);

  return {
    data,
    loading,
    refreshing,
    error,
    reload,
    refresh,
    setData,
  };
}
