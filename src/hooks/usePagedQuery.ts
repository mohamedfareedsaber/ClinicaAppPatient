import { useInfiniteQuery } from '@tanstack/react-query';

import type { PageMeta } from '@/api/types';

export function usePagedQuery<T>(
  queryKey: readonly unknown[],
  loader: (page: number) => Promise<{ data: T[]; meta?: PageMeta | null }>
) {
  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => loader(pageParam),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnReconnect: 'always',
    getNextPageParam: (lastPage, pages) =>
      lastPage.meta?.hasMore ? lastPage.meta.page + 1 : undefined
  });

  return {
    ...query,
    items: query.data?.pages.flatMap((page) => page.data) ?? []
  };
}
