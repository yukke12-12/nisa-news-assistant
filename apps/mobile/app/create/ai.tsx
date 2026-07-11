/** S-04 AIおまかせ設定 — 3ステップ（だれ？/どんなお話？/どんな絵？）＋残りクォータ表示 */
import { PAGE_COUNTS, tokens, type PageCount, type StylePreset } from '@ehontane/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { repo } from '../../src/data';
import {
  Chip,
  ErrorView,
  LoadingView,
  PrimaryButton,
  Screen,
  ScreenTitle,
  spacing,
} from '../../src/ui/common';

const THEMES = [
  'きょうりゅう', 'うちゅう', 'うみ', 'もり', 'でんしゃ', 'おかし',
  'まほう', 'どうぶつ', 'のりもの', 'おばけ(かわいい)', 'おやすみ', 'ぼうけん',
];

const STYLES: { key: StylePreset; label: string; emoji: string }[] = [
  { key: 'watercolor', label: 'すいさい', emoji: '🎨' },
  { key: 'crayon', label: 'クレヨン', emoji: '🖍️' },
  { key: 'anime', label: 'アニメちょう', emoji: '🌟' },
  { key: 'kirie', label: 'きりえ', emoji: '✂️' },
];

export default function AiSetup() {
  const profiles = useQuery({ queryKey: ['profiles'], queryFn: () => repo.listProfiles() });
  const quota = useQuery({ queryKey: ['quota'], queryFn: () => repo.getQuota() });

  const [profileId, setProfileId] = useState<string | null>(null);
  const [theme, setTheme] = useState<string | null>(null);
  const [freeTheme, setFreeTheme] = useState('');
  const [pageCount, setPageCount] = useState<PageCount>(8);
  const [style, setStyle] = useState<StylePreset>('watercolor');

  const generate = useMutation({
    mutationFn: () =>
      repo.generateStory({
        child_profile_id: profileId!,
        theme: (freeTheme.trim() || theme)!,
        page_count: pageCount,
        style_preset: style,
      }),
    onSuccess: ({ book_id }) => router.replace(`/create/generating?bookId=${book_id}`),
  });

  if (profiles.isPending || quota.isPending) return <Screen><LoadingView /></Screen>;
  if (profiles.isError || quota.isError) {
    return (
      <Screen>
        <ErrorView onRetry={() => { profiles.refetch(); quota.refetch(); }} />
      </Screen>
    );
  }

  const effectiveTheme = freeTheme.trim() || theme;
  const remaining = Math.floor(quota.data.remaining_credits);
  const canSubmit = !!profileId && !!effectiveTheme && remaining >= 1 && !generate.isPending;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
        <ScreenTitle>AIおまかせ</ScreenTitle>

        {/* Step 1: だれのお話？ */}
        <View style={styles.stepCard}>
          <Text style={styles.stepTitle}>1. だれの おはなし？</Text>
          {profiles.data.length === 0 ? (
            <View style={{ gap: spacing.sm }}>
              <Text style={styles.note}>まだプロフィールがありません</Text>
              <PrimaryButton label="プロフィールをつくる" onPress={() => router.push('/(tabs)/profiles')} />
            </View>
          ) : (
            <View style={styles.chips}>
              {profiles.data.map((p) => (
                <Chip
                  key={p.id}
                  label={`${p.name}（${p.age}さい）`}
                  selected={profileId === p.id}
                  onPress={() => setProfileId(p.id)}
                />
              ))}
            </View>
          )}
        </View>

        {/* Step 2: どんなお話？ */}
        <View style={styles.stepCard}>
          <Text style={styles.stepTitle}>2. どんな おはなし？</Text>
          <View style={styles.chips}>
            {THEMES.map((t) => (
              <Chip
                key={t}
                label={t}
                selected={theme === t && !freeTheme.trim()}
                onPress={() => setTheme(t)}
              />
            ))}
          </View>
          <TextInput
            placeholder="じゆうに かいてもOK（例: パンやさんになる）"
            placeholderTextColor={tokens.colors.text + '88'}
            value={freeTheme}
            onChangeText={setFreeTheme}
            maxLength={100}
            style={styles.input}
            accessibilityLabel="自由入力のテーマ"
          />
          <Text style={styles.stepTitle}>ながさ</Text>
          <View style={styles.chips}>
            {PAGE_COUNTS.map((n) => (
              <Chip key={n} label={`${n}ページ`} selected={pageCount === n} onPress={() => setPageCount(n)} />
            ))}
          </View>
        </View>

        {/* Step 3: どんな絵？ */}
        <View style={styles.stepCard}>
          <Text style={styles.stepTitle}>3. どんな え？</Text>
          <View style={styles.chips}>
            {STYLES.map((s) => (
              <Chip
                key={s.key}
                label={`${s.emoji} ${s.label}`}
                selected={style === s.key}
                onPress={() => setStyle(s.key)}
              />
            ))}
          </View>
        </View>

        {generate.isError && <ErrorView message={String((generate.error as Error).message)} onRetry={() => generate.reset()} />}

        <View style={{ gap: spacing.sm }}>
          <PrimaryButton
            label={generate.isPending ? 'じゅんびちゅう…' : '絵本をつくる'}
            disabled={!canSubmit}
            onPress={() => generate.mutate()}
          />
          <Text style={styles.note}>
            {remaining >= 1 ? `今月あと${remaining}冊つくれます` : '今月のむりょう分をつかいきりました'}
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stepCard: {
    borderRadius: tokens.radius.card,
    backgroundColor: tokens.colors.bg,
    borderWidth: 1,
    borderColor: tokens.colors.secondary,
    padding: spacing.md,
    gap: spacing.sm,
  },
  stepTitle: { fontFamily: tokens.fonts.ui, fontSize: 17, fontWeight: '700', color: tokens.colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: tokens.colors.primary,
    borderRadius: tokens.radius.card / 2,
    minHeight: tokens.a11y.minTapTarget,
    paddingHorizontal: spacing.md,
    fontFamily: tokens.fonts.ui,
    fontSize: 15,
    color: tokens.colors.text,
  },
  note: { fontFamily: tokens.fonts.ui, fontSize: 13, color: tokens.colors.text, textAlign: 'center' },
});
