/** S-05 生成中 — タネ→芽→花の演出＋進捗。物語は先に読め、挿絵は出来次第差し込み。キャンセル可 */
import { BACK_COVER_PAGE_NUMBER, COVER_PAGE_NUMBER, tokens } from '@ehontane/shared';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { repo } from '../../src/data';
import { ErrorView, LoadingView, Screen, SecondaryButton, spacing } from '../../src/ui/common';

const GROW = ['🌰', '🌱', '🌿', '🌷'];

export default function Generating() {
  const { bookId } = useLocalSearchParams<{ bookId: string }>();

  // Phase 3でRealtime購読に差し替え。Phase 2はポーリングでプログレッシブ表示を再現
  const pagesQuery = useQuery({
    queryKey: ['pages', bookId],
    queryFn: () => repo.listPages(bookId!),
    enabled: !!bookId,
    refetchInterval: 600,
  });
  const bookQuery = useQuery({
    queryKey: ['book', bookId],
    queryFn: () => repo.getBook(bookId!),
    enabled: !!bookId,
    refetchInterval: 1200,
  });

  const storyPages = useMemo(
    () =>
      (pagesQuery.data ?? []).filter(
        (p) => p.page_number !== COVER_PAGE_NUMBER && p.page_number !== BACK_COVER_PAGE_NUMBER,
      ),
    [pagesQuery.data],
  );
  const doneCount = storyPages.filter((p) => p.illustration_status === 'done').length;
  const total = storyPages.length;
  const isComplete = bookQuery.data?.status === 'complete';

  useEffect(() => {
    if (isComplete && bookId) {
      const t = setTimeout(() => router.replace(`/book/${bookId}/preview`), 600);
      return () => clearTimeout(t);
    }
  }, [isComplete, bookId]);

  if (!bookId) return <Screen><ErrorView message="本がみつかりません" /></Screen>;
  if (pagesQuery.isError) return <Screen><ErrorView onRetry={() => pagesQuery.refetch()} /></Screen>;
  if (pagesQuery.isPending) return <Screen><LoadingView message="おはなしを 考えています…" /></Screen>;

  const stage = total === 0 ? 0 : Math.min(GROW.length - 1, Math.floor((doneCount / total) * GROW.length));

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.grow}>{GROW[stage]}</Text>
        <Text style={styles.progress}>
          {doneCount < total ? `絵を描いています… ${doneCount}/${total}` : 'できあがり！'}
        </Text>
        <Text style={styles.note}>おはなしは先に読めます</Text>
      </View>

      <FlatList
        data={storyPages}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xl }}
        renderItem={({ item }) => (
          <View style={styles.pageRow}>
            <Text style={styles.pageIllust}>
              {item.illustration_status === 'done' ? '🖼️' : '⏳'}
            </Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.pageNo}>{item.page_number}ページ</Text>
              <Text style={styles.pageText}>{item.text}</Text>
            </View>
          </View>
        )}
      />

      {!isComplete && (
        <SecondaryButton
          label="キャンセル（つくりかけ保存）"
          onPress={() => router.replace('/(tabs)')}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: spacing.xs, marginBottom: spacing.md },
  grow: { fontSize: 64 },
  progress: { fontFamily: tokens.fonts.ui, fontSize: 18, fontWeight: '700', color: tokens.colors.text },
  note: { fontFamily: tokens.fonts.ui, fontSize: 13, color: tokens.colors.text },
  pageRow: {
    flexDirection: 'row',
    gap: spacing.md,
    borderRadius: tokens.radius.card,
    borderWidth: 1,
    borderColor: tokens.colors.secondary,
    padding: spacing.md,
    alignItems: 'center',
  },
  pageIllust: { fontSize: 28 },
  pageNo: { fontFamily: tokens.fonts.ui, fontSize: 12, color: tokens.colors.text, opacity: 0.7 },
  pageText: { fontFamily: tokens.fonts.ui, fontSize: 15, lineHeight: 22, color: tokens.colors.text },
});
