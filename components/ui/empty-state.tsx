import { ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors, Radius, Shadow, Spacing, Typography, useTheme } from '@/constants/colors';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
  compact?: boolean;
  style?: ViewStyle;
}

export function ErrorState({ message, onRetry, compact = false, style }: ErrorStateProps) {
  const theme = useTheme();
  return (
    <View
      style={[styles.wrap, compact && styles.compact, style]}
      accessibilityRole="alert"
      accessibilityLabel={message ?? 'Something went wrong'}>
      <View style={[styles.iconWrap, { backgroundColor: Colors.dangerLight }]}>
        <Ionicons name="alert-circle-outline" size={compact ? 26 : 34} color={Colors.danger} />
      </View>
      <Text style={[styles.title, { color: theme.text }]}>Something went wrong</Text>
      {message ? <Text style={[styles.message, { color: theme.textSub }]}>{message}</Text> : null}
      {onRetry ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Retry"
          activeOpacity={0.82}
          onPress={onRetry}
          style={[styles.action, { backgroundColor: theme.bgCard, borderColor: Colors.danger + '40' }, Shadow.xs]}>
          <Ionicons name="refresh-outline" size={16} color={Colors.danger} />
          <Text style={[styles.actionText, { color: Colors.danger }]}>Try Again</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

type IconName = keyof typeof Ionicons.glyphMap;

interface EmptyStateProps {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
  style?: ViewStyle;
  footer?: ReactNode;
}

export function EmptyState({
  icon = 'home-outline',
  title,
  message,
  actionLabel,
  onAction,
  compact = false,
  style,
  footer,
}: EmptyStateProps) {
  const theme = useTheme();

  return (
    <View
      style={[styles.wrap, compact && styles.compact, style]}
      accessibilityRole="summary"
      accessibilityLabel={message ? `${title}. ${message}` : title}>
      <View style={[
        styles.iconWrap,
        { backgroundColor: theme.isDark ? 'rgba(10,132,255,0.16)' : Colors.primaryGhost },
      ]}>
        <Ionicons name={icon} size={compact ? 26 : 34} color={Colors.primary} />
      </View>

      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      {message ? <Text style={[styles.message, { color: theme.textSub }]}>{message}</Text> : null}

      {actionLabel && onAction ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          activeOpacity={0.82}
          onPress={onAction}
          style={[styles.action, { backgroundColor: theme.bgCard }, Shadow.xs]}>
          <Text style={styles.actionText}>{actionLabel}</Text>
          <Ionicons name="arrow-forward" size={16} color={Colors.primary} />
        </TouchableOpacity>
      ) : null}

      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
  },
  compact: {
    paddingVertical: Spacing.lg,
  },
  iconWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.lg,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  message: {
    ...Typography.sm,
    textAlign: 'center',
    maxWidth: 300,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: Spacing.lg,
    borderColor: Colors.primary + '30',
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
  },
});
