import { Dispatch, SetStateAction, useCallback } from 'react';
import { QueryKey, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../types';

export interface AsyncResourceState<T> {
  data: T;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  reload: () => Promise<void>;
  refresh: () => Promise<void>;
  setData: Dispatch<SetStateAction<T>>;
}

export function useAsyncResource<T>(
  queryKey: QueryKey,
  fetcher: () => Promise<T>,
  initialValue: T,
): AsyncResourceState<T> {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey, queryFn: fetcher });
  const { refetch } = query;
  const reload = useCallback(async () => {
    await refetch();
  }, [refetch]);
  const refresh = reload;
  const setData = useCallback(
    (updater: SetStateAction<T>) => {
      queryClient.setQueryData<T>(queryKey, (current) => {
        const currentData = current ?? initialValue;
        return typeof updater === 'function'
          ? (updater as (value: T) => T)(currentData)
          : updater;
      });
    },
    [initialValue, queryClient, queryKey],
  );
  const apiError = query.error as ApiError | null;

  return {
    data: query.data ?? initialValue,
    loading: query.isLoading,
    refreshing: query.isRefetching,
    error: apiError?.message ?? (query.error ? 'Erro ao carregar dados.' : null),
    reload,
    refresh,
    setData: setData as Dispatch<SetStateAction<T>>,
  };
}
