import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../theme/tokens';
import { Button } from './Button';
import { Card } from './Card';

export function LoadingState({ message = 'Carregando...' }: { message?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.subtitle}>{message}</Text>
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Card style={styles.card}>
      <Ionicons name="alert-circle-outline" size={32} color={colors.danger} />
      <Text style={styles.title}>Algo deu errado</Text>
      <Text style={styles.subtitle}>{message}</Text>
      {onRetry ? (
        <Button label="Tentar novamente" onPress={onRetry} style={styles.retryButton} />
      ) : null}
    </Card>
  );
}

export function EmptyState({
  title = 'Nada por aqui ainda',
  message = 'Não há registros para exibir no momento.',
  icon = 'sparkles-outline',
}: {
  title?: string;
  message?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <Card style={styles.card}>
      <Ionicons name={icon} size={30} color={colors.primary} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{message}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  center: {
    paddingVertical: spacing.xxl * 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  card: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryButton: {
    marginTop: spacing.sm,
  },
});
