import { FlatList, Platform, View, type ListRenderItem } from 'react-native';

import { ListFooter } from '@/components/ListFooter';
import { StateView } from '@/components/ui';

interface PagedQueryState<T> {
  items: T[];
  isLoading: boolean;
  isRefetching: boolean;
  isFetchingNextPage: boolean;
  hasNextPage?: boolean;
  error: unknown;
  refetch: () => Promise<unknown>;
  fetchNextPage: () => Promise<unknown>;
}

export function PagedFlatList<T>({
  query,
  renderItem,
  keyExtractor
}: {
  query: PagedQueryState<T>;
  renderItem: ListRenderItem<T>;
  keyExtractor: (item: T, index: number) => string;
}) {
  if (query.isLoading && !query.items.length) {
    return <StateView loading />;
  }

  if (query.error && !query.items.length) {
    return (
      <StateView
        error={query.error}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  }

  return (
    <FlatList
      className="flex-1"
      contentContainerStyle={{
        flexGrow: query.items.length ? 0 : 1,
        paddingBottom: 24
      }}
      data={query.items}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      ItemSeparatorComponent={() => <View className="h-3.5" />}
      ListEmptyComponent={<StateView empty />}
      ListFooterComponent={
        query.items.length ? (
          <ListFooter
            hasMore={query.hasNextPage}
            loading={query.isFetchingNextPage}
            onPress={() => {
              if (!query.isFetchingNextPage && query.hasNextPage) {
                void query.fetchNextPage();
              }
            }}
          />
        ) : null
      }
      refreshing={query.isRefetching && !query.isFetchingNextPage}
      onRefresh={() => {
        void query.refetch();
      }}
      onEndReached={() => {
        if (!query.isFetchingNextPage && query.hasNextPage) {
          void query.fetchNextPage();
        }
      }}
      onEndReachedThreshold={0.35}
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      updateCellsBatchingPeriod={40}
      windowSize={7}
      removeClippedSubviews={Platform.OS === 'android'}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    />
  );
}
