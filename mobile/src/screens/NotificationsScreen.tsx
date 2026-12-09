import { Ionicons } from '@expo/vector-icons';
import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { notificationsService } from '../services/endpoints';
import { NotificationItem } from '../types';
import { colors, radii, shadows, spacing } from '../utils/theme';

export function NotificationsScreen() {
  const fetcher = useCallback(() => notificationsService.list(), []);
  const { data, loading, refreshing, error, reload, refresh, setData } =
    useAsyncResource<NotificationItem[]>(fetcher, []);

  const handleMarkAsRead = async (item: NotificationItem) => {
    if (item.visualizada) return;
    await notificationsService.markAsRead(item.id);
    setData((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, visualizada: true } : n)),
    );
  };

  return (
    <ScreenContainer scrollable={false} edges={['bottom']}>
      {loading ? (
        <View style={styles.padded}>
          <LoadingState message="Carregando notificações..." />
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
              title="Nenhuma notificação"
              message="Você está em dia com os avisos da escola."
              icon="notifications-off-outline"
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handleMarkAsRead(item)}
              style={[styles.card, !item.visualizada && styles.unreadCard]}
            >
              <View style={styles.row}>
                <Ionicons
                  name={item.visualizada ? 'mail-open-outline' : 'mail-unread'}
                  size={18}
                  color={item.visualizada ? colors.muted : colors.primary}
                />
                <Text style={styles.title}>{item.titulo}</Text>
                {!item.visualizada ? <View style={styles.dot} /> : null}
              </View>
              <Text style={styles.message}>{item.mensagem}</Text>
            </Pressable>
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs + 2,
    ...shadows.card,
  },
  unreadCard: {
    borderColor: colors.primarySoft,
    backgroundColor: '#F8FBFF',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  message: {
    fontSize: 14,
    color: colors.inkSecondary,
    lineHeight: 20,
  },
});
