export const colors = {
  background: '#F5F8FF',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF3FF',
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primarySoft: '#DBEAFE',
  ink: '#0F172A',
  inkSecondary: '#475569',
  muted: '#64748B',
  border: '#E2E8F0',
  success: '#10B981',
  successSoft: '#D1FAE5',
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
  danger: '#EF4444',
  dangerSoft: '#FEE2E2',
  coral: '#FB7185',
  coralSoft: '#FFE4E6',
  lilac: '#8B5CF6',
  lilacSoft: '#EDE9FE',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const shadows = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
} as const;
