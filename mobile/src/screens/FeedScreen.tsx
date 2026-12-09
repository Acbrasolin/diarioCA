import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { EventCard } from '../components/EventCard';
import { ScreenContainer } from '../components/ScreenContainer';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { AppStackParamList, MainTabParamList } from '../navigation/types';
import { eventsService } from '../services/endpoints';
import { queryKeys } from '../services/queryKeys';
import { EventFilterKind, EventItem } from '../types';
import { colors, radii, spacing } from '../theme/tokens';

const FILTERS: { key: EventFilterKind; label: string }[] = [
  { key: 'all', label: 'Tudo' },
  { key: 'notice', label: 'Avisos' },
  { key: 'public', label: 'Eventos públicos' },
  { key: 'class', label: 'Minha turma' },
];

export function FeedScreen() {
  const queryClient = useQueryClient();
  const route = useRoute<RouteProp<MainTabParamList, 'Feed'>>();
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const [filter, setFilter] = useState<EventFilterKind>(
    route.params?.initialFilter ?? 'all',
  );
  const [subscribingId, setSubscribingId] = useState<number | null>(null);

  const fetchFeed = useCallback(
    () => eventsService.list(filter),
    [filter],
  );

  const { data, loading, refreshing, error, reload, refresh, setData } =
    useAsyncResource<EventItem[]>(queryKeys.events(filter), fetchFeed, []);

  const handleToggleSubscribe = async (item: EventItem) => {
    setSubscribingId(item.id);
    try {
      if (item.inscrito) {
        await eventsService.unsubscribe(item.id);
      } else {
        await eventsService.subscribe(item.id);
      }
      setData((prev) =>
        prev.map((ev) =>
          ev.id === item.id ? { ...ev, inscrito: !ev.inscrito } : ev,
        ),
      );
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['calendar'] });
    } catch {
      Alert.alert('Não foi possível atualizar a inscrição', 'Tente novamente.');
    } finally {
      setSubscribingId(null);
    }
  };

  return (
    <ScreenContainer scrollable={false}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>FIQUE POR DENTRO</Text>
        <Text style={styles.title}>Mural da escola</Text>

        <View style={styles.filterRow}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={f.label}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text
                  style={[styles.filterText, active && styles.filterTextActive]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {loading ? (
        <View style={styles.padded}>
          <LoadingState message="Carregando publicações..." />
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
              title="Nada por aqui ainda"
              message="Não há publicações nesta categoria."
              icon="newspaper-outline"
            />
          }
          renderItem={({ item }) => (
            <EventCard
              event={item}
              onPress={() =>
                navigation.navigate('EventDetail', { eventId: item.id })
              }
              onToggleSubscribe={() => handleToggleSubscribe(item)}
              subscribing={subscribingId === item.id}
            />
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: colors.primary,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.ink,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  filterPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  filterTextActive: {
    color: colors.surface,
  },
  padded: {
    paddingHorizontal: spacing.lg,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
});
