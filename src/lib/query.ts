import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { onlineManager, QueryClient } from '@tanstack/react-query';

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => {
    setOnline(Boolean(state.isConnected && state.isInternetReachable !== false));
  })
);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: false,
      refetchOnWindowFocus: false,
      networkMode: 'offlineFirst'
    },
    mutations: {
      retry: false,
      networkMode: 'online'
    }
  }
});

const publicCatalogKeys = new Set([
  'branches',
  'specialties',
  'doctors',
  'doctor',
  'available-days',
  'slots'
]);

const publicCatalogPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'ma3n_public_catalog_cache_v1',
  throttleTime: 1_000
});

export const clearPersistedCatalog = () =>
  AsyncStorage.removeItem('ma3n_public_catalog_cache_v1');

export const queryPersistOptions = {
  persister: publicCatalogPersister,
  maxAge: 24 * 60 * 60_000,
  buster: 'public-catalog-v1',
  dehydrateOptions: {
    shouldDehydrateQuery: (query: { queryKey: readonly unknown[]; state: { status: string } }) =>
      query.state.status === 'success' &&
      publicCatalogKeys.has(String(query.queryKey[0]))
  }
};
