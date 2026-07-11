/** S-02 本棚（ホーム）— 表紙グリッド・つくりかけバッジ・FAB・長押しメニュー・空状態CTA */
import { tokens, type Book } from '@ehontane/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { repo } from '../../src/data';
import {
  EmptyView,
  ErrorView,
  LoadingView,
  PrimaryButton,
  Screen,
  ScreenTitle,
  SecondaryButton,
  spacing,
} from '../../src/ui/common';

export default function Bookshelf() {
  const queryClient = useQueryClient();
  const booksQuery = useQuery({ queryKey: ['books'], queryFn: () => repo.listBooks() });
  const [renaming, setRenaming] = useState<Book | null>(null);
  const [newTitle, setNewTitle] = useState('');

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['books'] });
  const duplicate = useMutation({ mutationFn: (id: string) => repo.duplicateBook(id), onSuccess: invalidate });
  const remove = useMutation({ mutationFn: (id: string) => repo.deleteBook(id), onSuccess: invalidate });
  const rename = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => repo.renameBook(id, title),
    onSuccess: () => {
      setRenaming(null);
      invalidate();
    },
  });

  const openContextMenu = (book: Book) => {
    Alert.alert(book.title, undefined, [
      { text: 'ふくせい', onPress: () => duplicate.mutate(book.id) },
      {
        text: 'なまえをかえる',
        onPress: () => {
          setNewTitle(book.title);
          setRenaming(book);
        },
      },
      {
        text: 'さくじょ',
        style: 'destructive',
        onPress: () =>
          Alert.alert('ほんとうに けしますか？', 'もとに もどせません', [
            { text: 'やめる', style: 'cancel' },
            { text: 'けす', style: 'destructive', onPress: () => remove.mutate(book.id) },
          ]),
      },
      { text: 'とじる', style: 'cancel' },
    ]);
  };

  return (
    <Screen>
      <ScreenTitle>ほんだな</ScreenTitle>

      {booksQuery.isPending ? (
        <LoadingView />
      ) : booksQuery.isError ? (
        <ErrorView onRetry={() => booksQuery.refetch()} />
      ) : booksQuery.data.length === 0 ? (
        <EmptyView
          message="さいしょの絵本をつくってみよう"
          actionLabel="＋ つくる"
          onAction={() => router.push('/create')}
        />
      ) : (
        <FlatList
          data={booksQuery.data}
          numColumns={2}
          columnWrapperStyle={{ gap: spacing.md }}
          contentContainerStyle={{ gap: spacing.md, paddingBottom: 96 }}
          keyExtractor={(b) => b.id}
          refreshing={booksQuery.isRefetching}
          onRefresh={() => booksQuery.refetch()}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`絵本 ${item.title}`}
              style={({ pressed }) => [styles.cover, pressed && { opacity: 0.85 }]}
              onPress={() => router.push(`/book/${item.id}/preview`)}
              onLongPress={() => openContextMenu(item)}
            >
              <Text style={styles.coverEmoji}>📕</Text>
              <Text style={styles.coverTitle} numberOfLines={2}>
                {item.title}
              </Text>
              {item.status !== 'complete' && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>つくりかけ</Text>
                </View>
              )}
            </Pressable>
          )}
        />
      )}

      {/* FAB ＋つくる（S-03へ） */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="絵本をつくる"
        style={({ pressed }) => [styles.fab, pressed && { opacity: 0.9 }]}
        onPress={() => router.push('/create')}
      >
        <Text style={styles.fabLabel}>＋ つくる</Text>
      </Pressable>

      {/* 名前変更モーダル */}
      <Modal visible={renaming !== null} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>なまえをかえる</Text>
            <TextInput
              value={newTitle}
              onChangeText={setNewTitle}
              style={styles.input}
              maxLength={30}
              accessibilityLabel="新しいタイトル"
            />
            <View style={{ gap: spacing.sm }}>
              <PrimaryButton
                label="けってい"
                disabled={!newTitle.trim()}
                onPress={() => renaming && rename.mutate({ id: renaming.id, title: newTitle.trim() })}
              />
              <SecondaryButton label="やめる" onPress={() => setRenaming(null)} />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cover: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: tokens.radius.card,
    backgroundColor: tokens.colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    gap: spacing.xs,
  },
  coverEmoji: { fontSize: 40 },
  coverTitle: {
    fontFamily: tokens.fonts.ui,
    fontSize: 14,
    fontWeight: '700',
    color: tokens.colors.text,
    textAlign: 'center',
  },
  badge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    backgroundColor: tokens.colors.bg,
    borderRadius: tokens.radius.card / 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  badgeText: { fontFamily: tokens.fonts.ui, fontSize: 11, color: tokens.colors.text },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    minHeight: tokens.a11y.minTapTarget + 12,
    borderRadius: tokens.radius.card * 2,
    backgroundColor: tokens.colors.primary,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  fabLabel: { fontFamily: tokens.fonts.ui, fontSize: 18, fontWeight: '700', color: tokens.colors.bg },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 63, 53, 0.5)', // tokens.colors.text ベースの半透明
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    borderRadius: tokens.radius.card,
    backgroundColor: tokens.colors.bg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalTitle: { fontFamily: tokens.fonts.ui, fontSize: 18, fontWeight: '700', color: tokens.colors.text },
  input: {
    borderWidth: 1,
    borderColor: tokens.colors.primary,
    borderRadius: tokens.radius.card / 2,
    minHeight: tokens.a11y.minTapTarget,
    paddingHorizontal: spacing.md,
    fontFamily: tokens.fonts.ui,
    fontSize: 16,
    color: tokens.colors.text,
  },
});
