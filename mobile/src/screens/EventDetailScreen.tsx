import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useRoute } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge } from '../components/Badge';
import { ScreenContainer } from '../components/ScreenContainer';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { AppStackParamList } from '../navigation/types';
import { eventsService } from '../services/endpoints';
import { queryKeys } from '../services/queryKeys';
import { EventItem } from '../types';
import { formatDateBR, formatTimeShort } from '../utils/date';
import { colors, radii, shadows, spacing } from '../theme/tokens';

export function EventDetailScreen() {
  const queryClient = useQueryClient();
  const route = useRoute<RouteProp<AppStackParamList, 'EventDetail'>>();
  const { eventId } = route.params;
  const [subscribing, setSubscribing] = useState(false);

  const fetcher = useCallback(() => eventsService.getById(eventId), [eventId]);
  const { data, loading, error, reload, setData } =
    useAsyncResource<EventItem | null>(queryKeys.event(eventId), fetcher, null);

  const handleToggle = async () => {
    if (!data) return;
    setSubscribing(true);
    try {
      if (data.inscrito) {
        await eventsService.unsubscribe(data.id);
      } else {
        await eventsService.subscribe(data.id);
      }
      setData((prev) => (prev ? { ...prev, inscrito: !prev.inscrito } : prev));
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['calendar'] });
    } catch {
      Alert.alert('Não foi possível atualizar a inscrição', 'Tente novamente.');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <ScreenContainer edges={['bottom']}>
      {loading ? (
        <LoadingState message="Carregando detalhes..." />
      ) : error || !data ? (
        <ErrorState
          message={error ?? 'Publicação não encontrada.'}
          onRetry={reload}
        />
      ) : (
        <View style={styles.card}>
          <Badge
            label={
              data.kind === 'notice'
                ? 'AVISO'
                : data.kind === 'class'
                  ? `TURMA · ${data.classe ?? ''}`
                  : 'EVENTO · TODA A ESCOLA'
            }
            tone={
              data.kind === 'notice'
                ? 'warning'
                : data.kind === 'class'
                  ? 'primary'
                  : 'lilac'
            }
          />
          <Text style={styles.title}>{data.titulo}</Text>
          <Text style={styles.description}>{data.descricao}</Text>

          <View style={styles.metaList}>
            <View style={styles.metaRow}>
              <Ionicons name="calendar-outline" size={18} color={colors.primary} />
              <Text style={styles.metaText}>{formatDateBR(data.data_evento)}</Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="time-outline" size={18} color={colors.primary} />
              <Text style={styles.metaText}>
                {formatTimeShort(data.hora_inicio)} – {formatTimeShort(data.hora_fim)}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={18} color={colors.primary} />
              <Text style={styles.metaText}>{data.sala || 'Local a definir'}</Text>
            </View>
            {data.autor ? (
              <View style={styles.metaRow}>
                <Ionicons name="person-outline" size={18} color={colors.primary} />
                <Text style={styles.metaText}>Publicado por {data.autor}</Text>
              </View>
            ) : null}
          </View>

          {data.kind !== 'notice' ? (
            <Pressable
              onPress={handleToggle}
              disabled={subscribing}
              style={({ pressed }) => [
                styles.actionButton,
                data.inscrito ? styles.subscribedBtn : styles.unsubscribedBtn,
                pressed && styles.pressed,
              ]}
            >
              {subscribing ? (
                <ActivityIndicator
                  color={data.inscrito ? '#047857' : colors.surface}
                />
              ) : (
                <Text
                  style={[
                    styles.actionText,
                    data.inscrito
                      ? styles.subscribedText
                      : styles.unsubscribedText,
                  ]}
                >
                  {data.inscrito ? 'Inscrito ✓ (Toque para cancelar)' : 'Inscrever-se neste evento'}
                </Text>
              )}
            </Pressable>
          ) : null}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
    ...shadows.card,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.ink,
  },
  description: {
    fontSize: 15,
    color: colors.inkSecondary,
    lineHeight: 22,
  },
  metaList: {
    marginTop: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm + 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  metaText: {
    fontSize: 14,
    color: colors.ink,
    fontWeight: '500',
  },
  actionButton: {
    marginTop: spacing.md,
    paddingVertical: spacing.md + 2,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unsubscribedBtn: {
    backgroundColor: colors.primary,
  },
  subscribedBtn: {
    backgroundColor: colors.successSoft,
  },
  actionText: {
    fontSize: 15,
    fontWeight: '700',
  },
  unsubscribedText: {
    color: colors.surface,
  },
  subscribedText: {
    color: '#047857',
  },
  pressed: {
    opacity: 0.9,
  },
});
