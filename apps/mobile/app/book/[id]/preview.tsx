/** S-06 プレビュー — 見開きスワイプめくり・上部バー（戻る/タイトル/編集/PDF）・ページインジケータ */
import { COVER_PAGE_NUMBER, tokens } from '@ehontane/shared';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Dimensions, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { repo } from '../../../src/data';
import { EmptyView, ErrorView, LoadingView, Screen, spacing } from '../../../src/ui/common';

const { width } = Dimensions.get('window');

export default function Preview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [index, setIndex] = useState(0);

  const bookQuery = useQuery({ queryKey: ['book', id], queryFn: () => repo.getBook(id!), enabled: !!id });
  const pagesQuery = useQuery({ queryKey: ['pages', id], queryFn: () => repo.listPages(id!), enabled: !!id });

  if (bookQuery.isPending || pagesQuery.isPending) return <Screen><LoadingView /></Screen>;
  if (bookQuery.isError || pagesQuery.isError) {
    return (
      <Screen>
        <ErrorView onRetry={() => { bookQuery.refetch(); pagesQuery.refetch(); }} />
      </Screen>
    );
  }
  const book = bookQuery.data;
  const pages = pagesQuery.data;
  if (!book) return <Screen><EmptyView message="本がみつかりません" actionLabel="ほんだなへ" onAction={() => router.replace('/(tabs)')} /></Screen>;

  const pageWidth = width - spacing.md * 2;
  const current = pages[index];

  return (
    <Screen>
      {/* 上部バー */}
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" accessibilityLabel="戻る" style={styles.topButton} onPress={() => router.back()}>
          <Text style={styles.topButtonLabel}>←</Text>
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>{book.title}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="このページを編集"
          style={styles.topButton}
          onPress={() => router.push(`/book/${book.id}/edit/${current?.page_number ?? 1}`)}
        >
          <Text style={styles.topButtonLabel}>✏️</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="PDF出力"
          style={styles.topButton}
          onPress={() => router.push(`/book/${book.id}/export`)}
        >
          <Text style={styles.topButtonLabel}>📄</Text>
        </Pressable>
      </View>

      {/* 見開き（スワイプでめくり） */}
      <FlatList
        data={pages}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => p.id}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / pageWidth))}
        snapToInterval={pageWidth}
        renderItem={({ item }) => (
          <View style={[styles.page, { width: pageWidth }]}>
            <View style={styles.illustBox}>
              <Text style={styles.illustEmoji}>
                {item.illustration_status === 'done' ? '🖼️' : item.illustration_status === 'failed' ? '🌫️' : '⏳'}
              </Text>
            </View>
            <Text style={styles.pageText}>{item.text || (item.page_number === COVER_PAGE_NUMBER ? book.title : ' ')}</Text>
          </View>
        )}
      />

      {/* ページインジケータ */}
      <View style={styles.indicator}>
        {pages.map((p, i) => (
          <View key={p.id} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  topButton: {
    minWidth: tokens.a11y.minTapTarget,
    minHeight: tokens.a11y.minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topButtonLabel: { fontSize: 22, color: tokens.colors.text },
  title: { flex: 1, fontFamily: tokens.fonts.ui, fontSize: 17, fontWeight: '700', color: tokens.colors.text },
  page: { padding: spacing.sm, gap: spacing.md },
  illustBox: {
    flex: 1,
    borderRadius: tokens.radius.card,
    backgroundColor: tokens.colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustEmoji: { fontSize: 72 },
  pageText: {
    fontFamily: tokens.fonts.ui,
    fontSize: 17,
    lineHeight: 28,
    color: tokens.colors.text,
    textAlign: 'center',
    minHeight: 84,
  },
  indicator: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingVertical: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: tokens.colors.secondary, opacity: 0.4 },
  dotActive: { opacity: 1, backgroundColor: tokens.colors.primary },
});
