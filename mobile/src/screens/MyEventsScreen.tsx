import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { EventCard } from '../components/EventCard';
import { ScreenContainer } from '../components/ScreenContainer';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { AppStackParamList } from '../navigation/types';
import { eventsService } from '../services/endpoints';
import { queryKeys } from '../services/queryKeys';
import { EventItem } from '../types';
import { spacing } from '../theme/tokens';

export function MyEventsScreen() {
  const queryClient = useQueryClient();
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const [subscribingId, setSubscribingId] = useState<number | null>(null);

  const fetcher = useCallback(() => eventsService.listSubscribed(), []);
  const { data, loading, refreshing, error, reload, refresh, setData } =
    useAsyncResource<EventItem[]>(queryKeys.subscribedEvents, fetcher, []);

  const handleUnsubscribe = async (item: EventItem) => {
    setSubscribingId(item.id);
    try {
      await eventsService.unsubscribe(item.id);
      setData((prev) => prev.filter((ev) => ev.id !== item.id));
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['calendar'] });
    } catch {
      Alert.alert('Não foi possível cancelar a inscrição', 'Tente novamente.');
    } finally {
      setSubscribingId(null);
    }
  };

  return (
    <ScreenContainer scrollable={false} edges={['bottom']}>
      {loading ? (
        <View style={styles.padded}>
          <LoadingState message="Carregando seus eventos..." />
        </View>
      ) : error ? (
        <View style={styles.padded}>
          <ErrorState message={error} onRetry={reload} />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshing={refreshing}
          onRefresh={refresh}
          ListEmptyComponent={
            <EmptyState
              title="Nenhum evento inscrito"
              message="Explore o Mural para se inscrever nos eventos da escola ou da sua turma."
              icon="heart-outline"
            />
          }
          renderItem={({ item }) => (
            <EventCard
              event={item}
              onPress={() =>
                navigation.navigate('EventDetail', { eventId: item.id })
              }
              onToggleSubscribe={() => handleUnsubscribe(item)}
              subscribing={subscribingId === item.id}
            />
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  padded: {
    padding: spacing.lg,
  },
  listContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
});
