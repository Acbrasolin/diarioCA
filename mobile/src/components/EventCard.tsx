import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { EventItem } from '../types';
import { formatDayMonth, formatTimeShort } from '../utils/date';
import { colors, radii, shadows, spacing } from '../theme/tokens';
import { Badge } from './Badge';

interface EventCardProps {
  event: EventItem;
  onPress: () => void;
  onToggleSubscribe?: () => void;
  subscribing?: boolean;
}

function getKindMeta(event: EventItem): {
  label: string;
  tone: 'warning' | 'lilac' | 'primary';
} {
  if (event.kind === 'notice') {
    return { label: 'AVISO', tone: 'warning' };
  }
  if (event.kind === 'class') {
    return {
      label: event.classe ? `TURMA · ${event.classe}` : 'MINHA TURMA',
      tone: 'primary',
    };
  }
  return { label: 'EVENTO · TODA A ESCOLA', tone: 'lilac' };
}

export function EventCard({
  event,
  onPress,
  onToggleSubscribe,
  subscribing = false,
}: EventCardProps) {
  const meta = getKindMeta(event);
  const { day, month } = formatDayMonth(event.data_evento);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${event.titulo}. ${meta.label}. ${formatTimeShort(event.hora_inicio)}.`}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.topRow}>
        <Badge label={meta.label} tone={meta.tone} style={styles.badgeShrink} />
        <Text style={styles.timeText} numberOfLines={1}>
          {formatTimeShort(event.hora_inicio)} – {formatTimeShort(event.hora_fim)}
        </Text>
      </View>

      <Text style={styles.title}>{event.titulo}</Text>
      <Text style={styles.description} numberOfLines={2}>
        {event.descricao}
      </Text>

      <View style={styles.footer}>
        <View style={styles.dateAndPlace}>
          <View style={styles.dateBox}>
            <Text style={styles.dateDay}>{day}</Text>
            <Text style={styles.dateMonth}>{month}</Text>
          </View>
          <View style={styles.placeWrap}>
            <Text style={styles.placeText} numberOfLines={1}>
              {event.sala || 'Local a definir'}
            </Text>
            {event.autor ? (
              <Text style={styles.authorText} numberOfLines={1}>
                Por {event.autor}
              </Text>
            ) : null}
          </View>
        </View>

        {event.kind !== 'notice' && onToggleSubscribe ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onToggleSubscribe();
            }}
            disabled={subscribing}
            accessibilityRole={Platform.OS === 'web' ? undefined : 'button'}
            accessibilityLabel={event.inscrito ? 'Cancelar inscrição' : 'Inscrever-se'}
            accessibilityState={{ disabled: subscribing, busy: subscribing }}
            style={({ pressed }) => [
              styles.subscribeBtn,
              event.inscrito ? styles.subscribedBtn : styles.unsubscribedBtn,
              pressed && styles.cardPressed,
            ]}
          >
            {subscribing ? (
              <ActivityIndicator
                size="small"
                color={event.inscrito ? colors.success : colors.surface}
              />
            ) : (
              <>
                <Ionicons
                  name={event.inscrito ? 'checkmark-circle' : 'add-circle-outline'}
                  size={16}
                  color={event.inscrito ? '#047857' : colors.surface}
                />
                <Text
                  style={[
                    styles.subscribeText,
                    event.inscrito ? styles.subscribedText : styles.unsubscribedText,
                  ]}
                >
                  {event.inscrito ? 'Inscrito' : 'Inscrever-se'}
                </Text>
              </>
            )}
          </Pressable>
        ) : (
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm + 2,
    ...shadows.card,
  },
  cardPressed: {
    opacity: 0.9,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  badgeShrink: {
    flexShrink: 1,
    minWidth: 0,
  },
  timeText: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
    flexShrink: 0,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  description: {
    fontSize: 14,
    color: colors.inkSecondary,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    gap: spacing.sm,
  },
  dateAndPlace: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    flex: 1,
  },
  dateBox: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDay: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
    lineHeight: 17,
  },
  dateMonth: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  placeWrap: {
    flex: 1,
  },
  placeText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  authorText: {
    fontSize: 12,
    color: colors.muted,
  },
  subscribeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
  },
  unsubscribedBtn: {
    backgroundColor: colors.primary,
  },
  subscribedBtn: {
    backgroundColor: colors.successSoft,
  },
  subscribeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  unsubscribedText: {
    color: colors.surface,
  },
  subscribedText: {
    color: '#047857',
  },
});
