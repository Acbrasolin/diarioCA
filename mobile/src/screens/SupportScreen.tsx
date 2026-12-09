import { zodResolver } from '@hookform/resolvers/zod';
import React, { useCallback, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Badge } from '../components/Badge';
import { FormInput } from '../components/FormInput';
import { Button } from '../components/Button';
import { ScreenContainer } from '../components/ScreenContainer';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { complaintsService } from '../services/endpoints';
import { queryKeys } from '../services/queryKeys';
import { ApiError, ComplaintCategory, ComplaintItem } from '../types';
import { colors, radii, shadows, spacing } from '../theme/tokens';
import { ComplaintFormValues, complaintSchema } from '../utils/validation';

interface SupportData {
  categories: ComplaintCategory[];
  items: ComplaintItem[];
}

export function SupportScreen() {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetcher = useCallback(async (): Promise<SupportData> => {
    const [categories, items] = await Promise.all([
      complaintsService.listCategories(),
      complaintsService.list(),
    ]);
    return { categories, items };
  }, []);

  const { data, loading, refreshing, error, reload, refresh, setData } =
    useAsyncResource<SupportData>(queryKeys.support, fetcher, {
      categories: [], items: [],
    });

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ComplaintFormValues>({
    resolver: zodResolver(complaintSchema),
    defaultValues: {
      id_categoria: 0,
      descricao: '',
    },
  });

  const selectedCategoryId = useWatch({ control, name: 'id_categoria' });

  const onSubmit = async (values: ComplaintFormValues) => {
    setSubmitError(null);
    try {
      const created = await complaintsService.create(values);
      setData((prev) => ({ ...prev, items: [created, ...prev.items] }));
      reset({ id_categoria: 0, descricao: '' });
      Alert.alert('Enviado', 'Sua mensagem foi encaminhada para a coordenação.');
    } catch (err) {
      const apiErr = err as ApiError;
      setSubmitError(apiErr.message ?? 'Não foi possível enviar.');
    }
  };

  return (
    <ScreenContainer
      scrollable={false}
      keyboardAvoiding
      edges={['bottom']}
    >
      {loading ? (
        <LoadingState message="Carregando suporte..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={data.items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshing={refreshing}
          onRefresh={refresh}
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Fale com a coordenação</Text>
                <Text style={styles.cardSub}>
                  Registre dúvidas, sugestões ou ocorrências para a equipe escolar.
                </Text>

                {submitError ? (
                  <View style={styles.errorBanner}>
                    <Text style={styles.errorBannerText}>{submitError}</Text>
                  </View>
                ) : null}

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Categoria</Text>
                  <View style={styles.chips}>
                    {data.categories.length === 0 ? (
                      <Text style={styles.cardSub}>Nenhuma categoria disponível.</Text>
                    ) : data.categories.map((cat) => {
                      const active = selectedCategoryId === cat.id;
                      return (
                        <Pressable
                          key={cat.id}
                          accessibilityRole="radio"
                          accessibilityLabel={cat.nome}
                          accessibilityState={{ selected: active }}
                          onPress={() =>
                            setValue('id_categoria', cat.id, {
                              shouldValidate: true,
                            })
                          }
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextActive,
                            ]}
                          >
                            {cat.nome}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {errors.id_categoria?.message ? (
                    <Text style={styles.errorText}>
                      {errors.id_categoria.message}
                    </Text>
                  ) : null}
                </View>

                <FormInput
                  control={control}
                  name="descricao"
                  label="Descrição"
                  placeholder="Explique como podemos ajudar..."
                  multiline
                  error={errors.descricao?.message}
                />

                <Button
                  label="Enviar mensagem"
                  onPress={() => void handleSubmit(onSubmit)()}
                  loading={isSubmitting}
                  style={styles.submitBtn}
                />
              </View>

              <Text style={styles.sectionTitle}>Meus chamados</Text>
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              title="Nenhum chamado aberto"
              message="Suas mensagens enviadas à coordenação aparecerão aqui."
              icon="chatbubble-outline"
            />
          }
          renderItem={({ item }) => (
            <View style={styles.itemCard}>
              <View style={styles.itemTop}>
                <Badge label={item.categoria} tone="neutral" />
                <Badge
                  label={item.status}
                  tone={item.resposta ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.itemDesc}>{item.descricao}</Text>
              {item.resposta ? (
                <View style={styles.replyBox}>
                  <Text style={styles.replyLabel}>Resposta da coordenação</Text>
                  <Text style={styles.replyText}>{item.resposta}</Text>
                </View>
              ) : null}
            </View>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  listHeader: { gap: spacing.lg, paddingBottom: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
    ...shadows.card,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
  },
  cardSub: {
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
  },
  fieldGroup: {
    gap: spacing.xs + 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  chips: {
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
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
  },
  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadows.card,
  },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  itemDesc: {
    fontSize: 14,
    color: colors.ink,
    lineHeight: 20,
  },
  replyBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 2,
  },
  replyLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  replyText: {
    fontSize: 13,
    color: colors.inkSecondary,
    lineHeight: 19,
  },
});
