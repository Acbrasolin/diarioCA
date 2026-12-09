import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge } from '../components/Badge';
import { ScreenContainer } from '../components/ScreenContainer';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { useAuth } from '../hooks/useAuth';
import { eventsService, scheduleService } from '../services/endpoints';
import { queryKeys } from '../services/queryKeys';
import { EventItem, ScheduleClassItem } from '../types';
import { formatDateBR, formatTimeShort } from '../utils/date';
import { colors, radii, shadows, spacing } from '../theme/tokens';

const WEEK_DAYS = [
  { id: 1, short: 'SEG', label: 'Segunda-feira' },
  { id: 2, short: 'TER', label: 'Terça-feira' },
  { id: 3, short: 'QUA', label: 'Quarta-feira' },
  { id: 4, short: 'QUI', label: 'Quinta-feira' },
  { id: 5, short: 'SEX', label: 'Sexta-feira' },
];

interface CalendarData {
  classes: ScheduleClassItem[];
  events: EventItem[];
}

export function CalendarScreen() {
  const { user } = useAuth();
  const todayJs = new Date().getDay(); // 0=Dom..6=Sab
  const initialDay = todayJs >= 1 && todayJs <= 5 ? todayJs : 1;
  const [selectedDay, setSelectedDay] = useState<number>(initialDay);

  const fetcher = useCallback(async (): Promise<CalendarData> => {
    const [classes, events] = await Promise.all([
      scheduleService.getWeekSchedule(),
      eventsService.listSubscribed(),
    ]);
    return { classes, events };
  }, []);

  const { data, loading, refreshing, error, reload, refresh } =
    useAsyncResource<CalendarData>(queryKeys.calendar(user?.id), fetcher, {
      classes: [], events: [],
    });

  const dayClasses = data.classes.filter((c) => c.dia_semana_id === selectedDay);

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>SUA SEMANA</Text>
        <Text style={styles.title}>Calendário e Aulas</Text>
      </View>

      <View style={styles.dayStrip}>
        {WEEK_DAYS.map((day) => {
          const active = selectedDay === day.id;
          return (
            <Pressable
              key={day.id}
              onPress={() => setSelectedDay(day.id)}
                accessibilityRole="button"
                accessibilityLabel={day.label}
                accessibilityState={{ selected: active }}
              style={[styles.dayButton, active && styles.dayButtonActive]}
            >
              <Text style={[styles.dayShort, active && styles.dayShortActive]}>
                {day.short}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <LoadingState message="Carregando sua grade..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Aulas · {WEEK_DAYS.find((d) => d.id === selectedDay)?.label}
            </Text>

            {dayClasses.length === 0 ? (
              <EmptyState
                title="Sem aulas cadastradas"
                message="Nenhuma aula encontrada para este dia da semana."
                icon="calendar-outline"
              />
            ) : (
              dayClasses.map((cls) => (
                <View key={cls.id} style={styles.classCard}>
                  <View style={styles.timeCol}>
                    <Text style={styles.timeStart}>
                      {formatTimeShort(cls.hora_inicio)}
                    </Text>
                    <Text style={styles.timeEnd}>
                      {formatTimeShort(cls.hora_fim)}
                    </Text>
                  </View>
                  <View style={styles.classBody}>
                    <Text style={styles.className}>{cls.materia}</Text>
                    <Text style={styles.classRoom}>
                      {cls.sala || 'Sala não informada'}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Eventos inscritos</Text>
            {data.events.length === 0 ? (
              <EmptyState
                title="Nenhum evento inscrito"
                message="Inscreva-se em eventos no Mural para acompanhá-los aqui."
                icon="sparkles-outline"
              />
            ) : (
              data.events.map((ev) => (
                <View key={ev.id} style={styles.eventRow}>
                  <Badge
                    label={formatDateBR(ev.data_evento)}
                    tone="lilac"
                  />
                  <Text style={styles.eventTitle}>{ev.titulo}</Text>
                  <Text style={styles.eventMeta}>
                    {formatTimeShort(ev.hora_inicio)} – {formatTimeShort(ev.hora_fim)} ·{' '}
                    {ev.sala || 'Local a definir'}
                  </Text>
                </View>
              ))
            )}
          </View>
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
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
  dayStrip: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dayButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  dayButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dayShort: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkSecondary,
  },
  dayShortActive: {
    color: colors.surface,
  },
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
  },
  classCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    gap: spacing.md,
    ...shadows.card,
  },
  timeCol: {
    paddingRight: spacing.md,
    borderRightWidth: 2,
    borderRightColor: colors.primarySoft,
    alignItems: 'center',
  },
  timeStart: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  timeEnd: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
  },
  classBody: {
    flex: 1,
    gap: 2,
  },
  className: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  classRoom: {
    fontSize: 13,
    color: colors.inkSecondary,
  },
  eventRow: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs + 2,
    ...shadows.card,
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 2,
  },
  eventMeta: {
    fontSize: 13,
    color: colors.inkSecondary,
  },
});
