import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge } from '../components/Badge';
import { ScreenContainer } from '../components/ScreenContainer';
import { useAuth } from '../hooks/useAuth';
import { AppStackParamList } from '../navigation/types';
import { getInitials } from '../utils/date';
import { colors, radii, shadows, spacing } from '../theme/tokens';

export function ProfileScreen() {
  const { user, signOut } = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      const confirmar =
        typeof window !== 'undefined' &&
        window.confirm('Deseja encerrar sua sessão?');
      if (confirmar) {
        void signOut();
      }
      return;
    }

    Alert.alert('Sair da conta', 'Deseja encerrar sua sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () => {
          void signOut();
        },
      },
    ]);
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>MINHA CONTA</Text>
        <Text style={styles.title}>Perfil e Acesso Rápido</Text>
      </View>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {getInitials(user?.nome ?? 'Diário CA')}
          </Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.name}>{user?.nome ?? 'Estudante'}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.badges}>
            <Badge
              label={user?.cargo === 'coordenador' ? 'Coordenação' : 'Aluno'}
              tone="primary"
            />
            {user?.classe?.nome ? (
              <Badge label={user.classe.nome} tone="neutral" />
            ) : null}
          </View>
        </View>
      </View>

      {user?.rm || user?.etec ? (
        <View style={styles.metaCard}>
          {user?.rm ? (
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>RM</Text>
              <Text style={styles.metaValue}>{user.rm}</Text>
            </View>
          ) : null}
          {user?.etec ? (
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Unidade</Text>
              <Text style={styles.metaValue}>{user.etec}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.menuCard}>
        <Pressable
          onPress={() => navigation.navigate('MyEvents')}
          style={styles.menuItem}
        >
          <View style={styles.menuLeft}>
            <Ionicons name="heart-outline" size={20} color={colors.coral} />
            <Text style={styles.menuLabel}>Meus eventos inscritos</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>

        <View style={styles.divider} />

        <Pressable
          onPress={() => navigation.navigate('Notifications')}
          style={styles.menuItem}
        >
          <View style={styles.menuLeft}>
            <Ionicons
              name="notifications-outline"
              size={20}
              color={colors.primary}
            />
            <Text style={styles.menuLabel}>Notificações</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>

        <View style={styles.divider} />

        <Pressable
          onPress={() => navigation.navigate('Support')}
          style={styles.menuItem}
        >
          <View style={styles.menuLeft}>
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={20}
              color={colors.lilac}
            />
            <Text style={styles.menuLabel}>Ajuda e suporte</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
      </View>

      <Pressable
        onPress={handleLogout}
        style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressed]}
      >
        <Ionicons name="log-out-outline" size={18} color={colors.danger} />
        <Text style={styles.logoutText}>Sair da conta</Text>
      </Pressable>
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
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
  },
  email: {
    fontSize: 13,
    color: colors.muted,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 4,
  },
  metaCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  metaLabel: {
    fontSize: 13,
    color: colors.muted,
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 13,
    color: colors.ink,
    fontWeight: '700',
  },
  menuCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.card,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 4,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginHorizontal: spacing.lg,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    paddingVertical: spacing.md + 2,
    borderRadius: radii.pill,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#B91C1C',
  },
  pressed: {
    opacity: 0.9,
  },
});
