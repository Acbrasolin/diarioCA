import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FormInput } from '../components/FormInput';
import { ScreenContainer } from '../components/ScreenContainer';
import { useAuth } from '../hooks/useAuth';
import { ApiError } from '../types';
import { colors, radii, shadows, spacing } from '../utils/theme';
import { LoginFormValues, loginSchema } from '../utils/validation';

export function LoginScreen() {
  const { signIn } = useAuth();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hidePassword, setHidePassword] = useState(true);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null);
    try {
      await signIn(values.email.trim(), values.password);
    } catch (err) {
      const apiErr = err as ApiError;
      setSubmitError(apiErr.message ?? 'Não foi possível entrar.');
    }
  };

  return (
    <ScreenContainer keyboardAvoiding edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.brandBadge}>
          <Ionicons name="school" size={28} color={colors.surface} />
        </View>
        <Text style={styles.brandTitle}>
          diário<Text style={styles.brandAccent}>CA</Text>
        </Text>
        <Text style={styles.brandSubtitle}>Portal Escolar</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Entrar na sua conta</Text>
        <Text style={styles.cardDescription}>
          Acompanhe avisos, eventos, aulas e reservas de espaço em um só lugar.
        </Text>

        {submitError ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={18} color={colors.danger} />
            <Text style={styles.errorBannerText}>{submitError}</Text>
          </View>
        ) : null}

        <FormInput
          control={control}
          name="email"
          label="E-mail institucional"
          placeholder="aluno@etec.sp.gov.br"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email?.message}
        />

        <View>
          <FormInput
            control={control}
            name="password"
            label="Senha"
            placeholder="••••••••"
            secureTextEntry={hidePassword}
            autoCapitalize="none"
            autoComplete="password"
            error={errors.password?.message}
          />
          <Pressable
            onPress={() => setHidePassword((prev) => !prev)}
            style={styles.togglePassword}
          >
            <Ionicons
              name={hidePassword ? 'eye-outline' : 'eye-off-outline'}
              size={16}
              color={colors.muted}
            />
            <Text style={styles.togglePasswordText}>
              {hidePassword ? 'Mostrar senha' : 'Ocultar senha'}
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => void handleSubmit(onSubmit)()}
          disabled={isSubmitting}
          style={({ pressed }) => [
            styles.submitButton,
            (pressed || isSubmitting) && styles.submitDisabled,
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.surface} />
          ) : (
            <>
              <Text style={styles.submitText}>Acessar portal</Text>
              <Ionicons name="arrow-forward" size={18} color={colors.surface} />
            </>
          )}
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginTop: spacing.xl,
    gap: spacing.xs,
  },
  brandBadge: {
    width: 60,
    height: 60,
    borderRadius: radii.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
    ...shadows.card,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.ink,
  },
  brandAccent: {
    color: colors.primary,
  },
  brandSubtitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: colors.muted,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.lg,
    ...shadows.card,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
  cardDescription: {
    fontSize: 14,
    color: colors.inkSecondary,
    lineHeight: 20,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#B91C1C',
    fontWeight: '500',
  },
  togglePassword: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 4,
    marginTop: spacing.xs,
  },
  togglePasswordText: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md + 2,
    borderRadius: radii.pill,
    marginTop: spacing.xs,
  },
  submitDisabled: {
    opacity: 0.75,
  },
  submitText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '700',
  },
});
