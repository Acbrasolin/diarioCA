import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { FormInput } from '../components/FormInput';
import { Button } from '../components/Button';
import { ScreenContainer } from '../components/ScreenContainer';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { reservationsService } from '../services/endpoints';
import { queryKeys } from '../services/queryKeys';
import { ApiError, Room } from '../types';
import { getTodayIsoDate } from '../utils/date';
import { colors, radii, shadows, spacing } from '../theme/tokens';
import {
  ReservationFormValues,
  reservationSchema,
} from '../utils/validation';

const TIME_SLOTS = [
  { label: '10:00 – 11:30', start: '10:00', end: '11:30' },
  { label: '13:30 – 15:00', start: '13:30', end: '15:00' },
  { label: '15:00 – 16:30', start: '15:00', end: '16:30' },
];

export function NewReservationScreen() {
  const queryClient = useQueryClient();
  const navigation = useNavigation();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadRooms = useCallback(() => reservationsService.listRooms(), []);
  const {
    data: rooms,
    loading: loadingRooms,
    error: roomsError,
    reload: reloadRooms,
  } = useAsyncResource<Room[]>(queryKeys.rooms, loadRooms, []);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ReservationFormValues>({
    resolver: zodResolver(reservationSchema),
    defaultValues: {
      titulo: '',
      id_sala: 0,
      data_evento: getTodayIsoDate(),
      hora_inicio: '15:00',
      hora_fim: '16:30',
      descricao: '',
    },
  });

  const selectedRoomId = useWatch({ control, name: 'id_sala' });
  const startTime = useWatch({ control, name: 'hora_inicio' });
  const endTime = useWatch({ control, name: 'hora_fim' });

  const onSubmit = async (values: ReservationFormValues) => {
    setSubmitError(null);
    try {
      await reservationsService.create(values);
      await queryClient.invalidateQueries({ queryKey: ['reservations'] });
      Alert.alert(
        'Solicitação enviada',
        'Sua solicitação ficará pendente até a aprovação da coordenação.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (err) {
      const apiErr = err as ApiError;
      setSubmitError(apiErr.message ?? 'Não foi possível enviar a reserva.');
    }
  };

  return (
    <ScreenContainer keyboardAvoiding edges={['bottom']}>
      {loadingRooms ? (
        <LoadingState message="Carregando espaços disponíveis..." />
      ) : roomsError ? (
        <ErrorState message={roomsError} onRetry={reloadRooms} />
      ) : rooms.length === 0 ? (
        <EmptyState
          title="Nenhum espaço disponível"
          message="A escola ainda não cadastrou espaços para solicitação."
          icon="business-outline"
        />
      ) : (
        <View style={styles.card}>
          <Text style={styles.intro}>
            Conte o que você precisa e a coordenação vai analisar seu pedido.
          </Text>

          {submitError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{submitError}</Text>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Espaço</Text>
            <View style={styles.chipsWrap}>
              {rooms.map((room) => {
                const active = selectedRoomId === room.id;
                return (
                  <Pressable
                    key={room.id}
                    accessibilityRole="radio"
                    accessibilityLabel={room.descritivo}
                    accessibilityState={{ selected: active }}
                    onPress={() =>
                      setValue('id_sala', room.id, { shouldValidate: true })
                    }
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {room.descritivo}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {errors.id_sala?.message ? (
              <Text style={styles.errorText}>{errors.id_sala.message}</Text>
            ) : null}
          </View>

          <FormInput
            control={control}
            name="titulo"
            label="Título da atividade"
            placeholder="Ex.: Ensaio da Feira de Ciências"
            error={errors.titulo?.message}
          />

          <FormInput
            control={control}
            name="data_evento"
            label="Data (AAAA-MM-DD)"
            placeholder="2026-11-25"
            keyboardType="numbers-and-punctuation"
            error={errors.data_evento?.message}
          />

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Sugestões de horário</Text>
            <View style={styles.chipsWrap}>
              {TIME_SLOTS.map((slot) => {
                const active =
                  startTime === slot.start && endTime === slot.end;
                return (
                  <Pressable
                    key={slot.label}
                    accessibilityRole="radio"
                    accessibilityLabel={slot.label}
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      setValue('hora_inicio', slot.start, {
                        shouldValidate: true,
                      });
                      setValue('hora_fim', slot.end, { shouldValidate: true });
                    }}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {slot.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.half}>
              <FormInput
                control={control}
                name="hora_inicio"
                label="Início (HH:MM)"
                placeholder="15:00"
                error={errors.hora_inicio?.message}
              />
            </View>
            <View style={styles.half}>
              <FormInput
                control={control}
                name="hora_fim"
                label="Término (HH:MM)"
                placeholder="16:30"
                error={errors.hora_fim?.message}
              />
            </View>
          </View>

          <FormInput
            control={control}
            name="descricao"
            label="Para que você precisa do espaço?"
            placeholder="Descreva brevemente seu objetivo..."
            multiline
            error={errors.descricao?.message}
          />

          <Button
            label="Enviar solicitação"
            onPress={() => void handleSubmit(onSubmit)()}
            loading={isSubmitting}
            style={styles.submitBtn}
          />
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
    gap: spacing.lg,
    ...shadows.card,
  },
  intro: {
    fontSize: 14,
    color: colors.inkSecondary,
    lineHeight: 20,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  errorBannerText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '500',
  },
  fieldGroup: {
    gap: spacing.xs + 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  chipTextActive: {
    color: colors.surface,
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  half: {
    flex: 1,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md + 2,
    borderRadius: radii.pill,
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.75,
  },
  submitText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '700',
  },
});
