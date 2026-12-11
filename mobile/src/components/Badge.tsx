import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radii, spacing } from '../theme/tokens';

type BadgeTone = 'primary' | 'success' | 'warning' | 'danger' | 'lilac' | 'neutral';

const TONE_STYLES: Record<BadgeTone, { bg: string; text: string }> = {
  primary: { bg: colors.primarySoft, text: colors.primaryDark },
  success: { bg: colors.successSoft, text: '#047857' },
  warning: { bg: colors.warningSoft, text: '#B45309' },
  danger: { bg: colors.dangerSoft, text: '#B91C1C' },
  lilac: { bg: colors.lilacSoft, text: '#6D28D9' },
  neutral: { bg: colors.surfaceMuted, text: colors.inkSecondary },
};

export function Badge({
  label,
  tone = 'neutral',
  style,
}: {
  label: string;
  tone?: BadgeTone;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = TONE_STYLES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }, style]}>
      <Text style={[styles.text, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
