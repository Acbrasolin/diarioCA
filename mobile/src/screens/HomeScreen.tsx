import { Ionicons } from '@expo/vector-icons';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge } from '../components/Badge';
import { EventCard } from '../components/EventCard';
import { ScreenContainer } from '../components/ScreenContainer';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { useAuth } from '../hooks/useAuth';
import { AppStackParamList, MainTabParamList } from '../navigation/types';
import {
  eventsService,
  notificationsService,
  reservationsService,
} from '../services/endpoints';
import { queryKeys } from '../services/queryKeys';
import { EventItem, NotificationItem, ReservationRequest } from '../types';
import { formatDateBR, formatHeaderToday, formatTimeShort } from '../utils/date';
import { colors, radii, shadows, spacing } from '../theme/tokens';

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<AppStackParamList>
>;

interface HomeDashboardData {
  events: EventItem[];
  reservations: ReservationRequest[];
  notifications: NotificationItem[];
}

export function HomeScreen() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const navigation = useNavigation<HomeNavProp>();
  const [subscribingId, setSubscribingId] = useState<number | null>(null);

  const loadDashboard = useCallback(async (): Promise<HomeDashboardData> => {
    const [events, reservations, notifications] = await Promise.all([
      eventsService.list('all'),
      reservationsService.list(),
      notificationsService.list(),
    ]);
    return { events, reservations, notifications };
  }, []);

  const { data, loading, refreshing, error, reload, refresh, setData } =
    useAsyncResource<HomeDashboardData>(queryKeys.dashboard(user?.id), loadDashboard, {
      events: [], reservations: [], notifications: [],
    });

  const handleToggleSubscribe = async (item: EventItem) => {
    setSubscribingId(item.id);
    try {
      if (item.inscrito) {
        await eventsService.unsubscribe(item.id);
      } else {
        await eventsService.subscribe(item.id);
      }
      setData((prev) => ({
        ...prev,
        events: prev.events.map((ev) =>
          ev.id === item.id ? { ...ev, inscrito: !ev.inscrito } : ev,
        ),
      }));
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['calendar'] });
    } catch {
      Alert.alert('Não foi possível atualizar a inscrição', 'Tente novamente.');
    } finally {
      setSubscribingId(null);
    }
  };

  const unreadCount = data.notifications.filter((n) => !n.visualizada).length;
  const subscribedEvents = data.events.filter((ev) => ev.inscrito);
  const nextEvent = subscribedEvents[0];
  const latestReservation = data.reservations[0];
  const firstName = user?.nome?.split(' ')[0] || 'Estudante';

  return (
    <ScreenContainer refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.eyebrow}>{formatHeaderToday()}</Text>
          <Text style={styles.greeting}>Olá, {firstName}</Text>
          <Text style={styles.subGreeting}>
            {user?.classe?.nome
              ? `Turma ${user.classe.nome}${user.etec ? ` · ${user.etec}` : ''}`
              : 'Tudo em um só lugar para sua rotina escolar.'}
          </Text>
        </View>
        <Pressable
          onPress={() => navigation.navigate('Notifications')}
          style={styles.bellButton}
          accessibilityRole="button"
          accessibilityLabel="Notificações"
        >
          <Ionicons name="notifications-outline" size={22} color={colors.ink} />
          {unreadCount > 0 ? <View style={styles.bellDot} /> : null}
        </Pressable>
      </View>

      <Pressable
        onPress={() => navigation.navigate('NewReservation')}
        style={({ pressed }) => [
          styles.primaryCta,
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="add-circle-outline" size={20} color={colors.surface} />
        <Text style={styles.primaryCtaText}>Reservar um espaço</Text>
      </Pressable>

      {loading ? (
        <LoadingState message="Carregando seu painel..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          <View style={styles.statsGrid}>
            <Pressable
              onPress={() => navigation.navigate('Feed', { initialFilter: 'all' })}
              style={styles.statCard}
            >
              <View style={[styles.statIcon, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="newspaper-outline" size={18} color={colors.primaryDark} />
              </View>
              <Text style={styles.statLabel}>Mural</Text>
              <Text style={styles.statValue}>{data.events.length} itens</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('MyEvents')}
              style={styles.statCard}
            >
              <View style={[styles.statIcon, { backgroundColor: colors.coralSoft }]}>
                <Ionicons name="heart-outline" size={18} color="#BE123C" />
              </View>
              <Text style={styles.statLabel}>Inscritos</Text>
              <Text style={styles.statValue}>{subscribedEvents.length} eventos</Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Calendar')}
              style={styles.statCard}
            >
              <View style={[styles.statIcon, { backgroundColor: colors.lilacSoft }]}>
                <Ionicons name="calendar-outline" size={18} color="#6D28D9" />
              </View>
              <Text style={styles.statLabel}>Próximo</Text>
              <Text style={styles.statValue} numberOfLines={1}>
                {nextEvent ? formatTimeShort(nextEvent.hora_inicio) : 'Livre'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate('Reservations')}
              style={styles.statCard}
            >
              <View style={[styles.statIcon, { backgroundColor: colors.successSoft }]}>
                <Ionicons name="business-outline" size={18} color="#047857" />
              </View>
              <Text style={styles.statLabel}>Reservas</Text>
              <Text style={styles.statValue}>{data.reservations.length}</Text>
            </Pressable>
          </View>

          {latestReservation ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Minha reserva recente</Text>
                <Pressable onPress={() => navigation.navigate('Reservations')}>
                  <Text style={styles.sectionLink}>Ver todas</Text>
                </Pressable>
              </View>
              <View style={styles.reservationCard}>
                <View style={styles.reservationTop}>
                  <Badge
                    label={latestReservation.status}
                    tone={
                      latestReservation.status === 'Aprovado'
                        ? 'success'
                        : latestReservation.status === 'Rejeitado'
                          ? 'danger'
                          : 'warning'
                    }
                  />
                  <Text style={styles.reservationDate}>
                    {formatDateBR(latestReservation.data_evento)} ·{' '}
                    {formatTimeShort(latestReservation.hora_inicio)}–
                    {formatTimeShort(latestReservation.hora_fim)}
                  </Text>
                </View>
                <Text style={styles.reservationTitle}>
                  {latestReservation.sala || latestReservation.titulo}
                </Text>
                <Text style={styles.reservationSub} numberOfLines={2}>
                  {latestReservation.titulo}
                </Text>
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Destaques do mural</Text>
              <Pressable onPress={() => navigation.navigate('Feed')}>
                <Text style={styles.sectionLink}>Ver mural</Text>
              </Pressable>
            </View>

            {data.events.length === 0 ? (
              <EmptyState
                title="Sem publicações no mural"
                message="Quando a coordenação ou sua turma publicar algo, aparecerá aqui."
              />
            ) : (
              data.events.slice(0, 3).map((item) => (
                <EventCard
                  key={item.id}
                  event={item}
                  onPress={() =>
                    navigation.navigate('EventDetail', { eventId: item.id })
                  }
                  onToggleSubscribe={() => handleToggleSubscribe(item)}
                  subscribing={subscribingId === item.id}
                />
              ))
            )}
          </View>
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: colors.primary,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.ink,
    marginTop: 2,
  },
  subGreeting: {
    fontSize: 14,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  bellButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.coral,
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md + 2,
    borderRadius: radii.pill,
    ...shadows.card,
  },
  primaryCtaText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.9,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  statCard: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    gap: spacing.xs + 2,
    ...shadows.card,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  reservationCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs + 2,
    ...shadows.card,
  },
  reservationTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  reservationDate: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
  },
  reservationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 2,
  },
  reservationSub: {
    fontSize: 14,
    color: colors.inkSecondary,
  },
});
