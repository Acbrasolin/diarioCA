import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge } from '../components/Badge';
import { ScreenContainer } from '../components/ScreenContainer';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { AppStackParamList } from '../navigation/types';
import { reservationsService } from '../services/endpoints';
import { queryKeys } from '../services/queryKeys';
import { ReservationRequest } from '../types';
import { formatDateBR, formatTimeShort } from '../utils/date';
import { colors, radii, shadows, spacing } from '../theme/tokens';

export function ReservationsScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();

  const fetcher = useCallback(() => reservationsService.list(), []);
  const { data, loading, refreshing, error, reload, refresh } =
    useAsyncResource<ReservationRequest[]>(queryKeys.reservations, fetcher, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return (
    <ScreenContainer scrollable={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>ESPAÇOS DA ESCOLA</Text>
          <Text style={styles.title}>Minhas reservas</Text>
        </View>
        <Pressable
          onPress={() => navigation.navigate('NewReservation')}
          style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
        >
          <Ionicons name="add" size={18} color={colors.surface} />
          <Text style={styles.addBtnText}>Nova</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.padded}>
          <LoadingState message="Carregando reservas..." />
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
              title="Nenhuma reserva solicitada"
              message="Toque em Nova para solicitar o uso de um laboratório, auditório ou sala."
              icon="business-outline"
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <Badge
                  label={item.status}
                  tone={
                    item.status === 'Aprovado'
                      ? 'success'
                      : item.status === 'Rejeitado'
                        ? 'danger'
                        : 'warning'
                  }
                />
                <Text style={styles.dateText}>
                  {formatDateBR(item.data_evento)} ·{' '}
                  {formatTimeShort(item.hora_inicio)}–
                  {formatTimeShort(item.hora_fim)}
                </Text>
              </View>
              <Text style={styles.cardTitle}>{item.titulo}</Text>
              <Text style={styles.roomText}>
                {item.sala || 'Espaço a definir'}
              </Text>
              <Text style={styles.descText}>{item.descricao}</Text>
            </View>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.pill,
  },
  addBtnText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.9,
  },
  padded: {
    paddingHorizontal: spacing.lg,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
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
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  dateText: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 2,
  },
  roomText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  descText: {
    fontSize: 14,
    color: colors.inkSecondary,
    lineHeight: 20,
  },
});
