/**
 * 共通UI部品。色・角丸・フォントは必ず @ehontane/shared の tokens 経由（ハードコード禁止）。
 * 子ども向け配慮: タップ領域は tokens.a11y.minTapTarget(44pt) 以上。
 */
import { tokens } from '@ehontane/shared';
import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export function Screen({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <SafeAreaView style={[styles.screen, style]}>{children}</SafeAreaView>;
}

export function ScreenTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function BodyText({ children, style }: { children: ReactNode; style?: object }) {
  return <Text style={[styles.body, style]}>{children}</Text>;
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.primaryButton,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={styles.primaryButtonLabel}>{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
    >
      <Text style={styles.secondaryButtonLabel}>{label}</Text>
    </Pressable>
  );
}

/** 選択チップ（S-04テーマ等）。44pt確保 */
export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>{label}</Text>
    </Pressable>
  );
}

// ---- 3状態（loading / empty / error）--------------------------------------

export function LoadingView({ message = 'よみこみちゅう…' }: { message?: string }) {
  return (
    <View style={styles.stateBox} accessibilityLabel="読み込み中">
      <ActivityIndicator size="large" color={tokens.colors.primary} />
      <Text style={styles.stateText}>{message}</Text>
    </View>
  );
}

export function EmptyView({
  message,
  actionLabel,
  onAction,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.stateBox}>
      <Text style={styles.seed}>🌱</Text>
      <Text style={styles.stateText}>{message}</Text>
      {actionLabel && onAction ? <PrimaryButton label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <View style={styles.stateBox}>
      <Text style={styles.seed}>☁️</Text>
      <Text style={styles.stateText}>{message ?? 'うまくいきませんでした。もういちど ためしてね'}</Text>
      {onRetry ? <SecondaryButton label="もういちど" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: tokens.colors.bg,
    padding: spacing.md,
  },
  title: {
    fontFamily: tokens.fonts.ui,
    fontSize: 24,
    fontWeight: '700',
    color: tokens.colors.text,
    marginBottom: spacing.md,
  },
  body: {
    fontFamily: tokens.fonts.ui,
    fontSize: 16,
    lineHeight: 24,
    color: tokens.colors.text,
  },
  primaryButton: {
    minHeight: tokens.a11y.minTapTarget + 4,
    borderRadius: tokens.radius.card,
    backgroundColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  primaryButtonLabel: {
    fontFamily: tokens.fonts.ui,
    fontSize: 18,
    fontWeight: '700',
    color: tokens.colors.bg,
  },
  secondaryButton: {
    minHeight: tokens.a11y.minTapTarget,
    borderRadius: tokens.radius.card,
    borderWidth: 2,
    borderColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  secondaryButtonLabel: {
    fontFamily: tokens.fonts.ui,
    fontSize: 16,
    fontWeight: '700',
    color: tokens.colors.primary,
  },
  chip: {
    minHeight: tokens.a11y.minTapTarget,
    borderRadius: tokens.radius.card,
    borderWidth: 1,
    borderColor: tokens.colors.primary,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    backgroundColor: tokens.colors.bg,
  },
  chipSelected: {
    backgroundColor: tokens.colors.primary,
  },
  chipLabel: {
    fontFamily: tokens.fonts.ui,
    fontSize: 15,
    color: tokens.colors.text,
  },
  chipLabelSelected: {
    color: tokens.colors.bg,
    fontWeight: '700',
  },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.4 },
  stateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  stateText: {
    fontFamily: tokens.fonts.ui,
    fontSize: 16,
    color: tokens.colors.text,
    textAlign: 'center',
  },
  seed: { fontSize: 48 },
});
