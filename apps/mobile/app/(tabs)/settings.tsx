/** S-11 設定 — クォータ表示・サインイン状態・開発用トグル（モックエラー再現） */
import { tokens } from '@ehontane/shared';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { repo } from '../../src/data';
import { useAppState } from '../../src/state/app';
import {
  ErrorView,
  LoadingView,
  PrimaryButton,
  Screen,
  ScreenTitle,
  SecondaryButton,
  spacing,
} from '../../src/ui/common';

export default function Settings() {
  const quota = useQuery({ queryKey: ['quota'], queryFn: () => repo.getQuota() });
  const { signedIn, signOut, triggerMockError } = useAppState();

  return (
    <Screen>
      <ScreenTitle>せってい</ScreenTitle>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>今月のさくせい</Text>
        {quota.isPending ? (
          <LoadingView message="" />
        ) : quota.isError ? (
          <ErrorView onRetry={() => quota.refetch()} />
        ) : (
          <Text style={styles.body}>
            {quota.data.used_credits} / {quota.data.limit_credits} クレジット（あと
            {Math.floor(quota.data.remaining_credits)}冊つくれます）
          </Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>アカウント</Text>
        {signedIn ? (
          <>
            <Text style={styles.body}>サインイン済み（モック）</Text>
            <SecondaryButton label="サインアウト" onPress={signOut} />
          </>
        ) : (
          <>
            <Text style={styles.body}>保存やPDF出力にはサインインが必要です</Text>
            <PrimaryButton label="サインイン" onPress={() => router.push('/auth')} />
          </>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>プライバシー</Text>
        <Text style={styles.body}>
          お子さまのお名前は物語の生成にだけ使い、AIの学習には使いません。
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>開発用（Phase 2）</Text>
        <SecondaryButton label="次の通信をエラーにする（3状態確認用）" onPress={triggerMockError} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    borderRadius: tokens.radius.card,
    borderWidth: 1,
    borderColor: tokens.colors.secondary,
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionTitle: { fontFamily: tokens.fonts.ui, fontSize: 16, fontWeight: '700', color: tokens.colors.text },
  body: { fontFamily: tokens.fonts.ui, fontSize: 14, lineHeight: 21, color: tokens.colors.text },
});
