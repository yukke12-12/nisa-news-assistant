/**
 * S-07 ページエディタ — 中央キャンバス（判型比率固定・Skia背景）＋上部ページサムネイル＋
 * 下部ツールバー（素材/テキスト/さしかえ/背景色）。要素選択時は複製・前後・反転・削除。
 * 自動保存2秒デバウンス、undo/redo（最大50）。
 */
import { BACK_COVER_PAGE_NUMBER, COVER_PAGE_NUMBER, tokens } from '@ehontane/shared';
import { Canvas, Fill, RoundedRect } from '@shopify/react-native-skia';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { repo } from '../../../../../src/data';
import { useEditor } from '../../../../../src/state/editor';
import { CanvasElement } from '../../../../../src/ui/editor/CanvasElement';
import {
  ErrorView,
  LoadingView,
  PrimaryButton,
  Screen,
  SecondaryButton,
  spacing,
} from '../../../../../src/ui/common';

/** 背景色パレット（生成り基調のやさしい色。先頭はtokens.bg） */
const BG_COLORS = [tokens.colors.bg, '#FFEFD8', '#EAF6E8', '#E8F1F8', '#F8E8F0'];

export default function PageEditor() {
  const { id, page } = useLocalSearchParams<{ id: string; page: string }>();
  const pageNumber = Number(page);
  const { width } = useWindowDimensions();
  const queryClient = useQueryClient();

  const bookQuery = useQuery({ queryKey: ['book', id], queryFn: () => repo.getBook(id!), enabled: !!id });
  const pagesQuery = useQuery({ queryKey: ['pages', id], queryFn: () => repo.listPages(id!), enabled: !!id });

  const currentPage = useMemo(
    () => pagesQuery.data?.find((p) => p.page_number === pageNumber) ?? null,
    [pagesQuery.data, pageNumber],
  );

  const elementsQuery = useQuery({
    queryKey: ['elements', currentPage?.id],
    queryFn: () => repo.listPageElements(currentPage!.id),
    enabled: !!currentPage,
  });

  const editor = useEditor();
  useEffect(() => {
    if (currentPage && elementsQuery.data) {
      editor.load(currentPage.id, elementsQuery.data);
    }
    // 画面離脱時は未保存分を書き切る
    return () => {
      void useEditor.getState().flushSave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage?.id, elementsQuery.data]);

  const [textModal, setTextModal] = useState(false);
  const [textDraft, setTextDraft] = useState('');
  const saveText = useMutation({
    mutationFn: () => repo.updatePageText(currentPage!.id, textDraft),
    onSuccess: () => {
      setTextModal(false);
      queryClient.invalidateQueries({ queryKey: ['pages', id] });
    },
  });
  const setBackground = useMutation({
    mutationFn: (color: string) => repo.updatePageBackground(currentPage!.id, color),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['pages', id] }),
  });
  const addPage = useMutation({
    mutationFn: () => repo.addPage(id!),
    onSuccess: (p) => {
      queryClient.invalidateQueries({ queryKey: ['pages', id] });
      router.setParams({ page: String(p.page_number) });
    },
  });

  if (bookQuery.isPending || pagesQuery.isPending) return <Screen><LoadingView /></Screen>;
  if (bookQuery.isError || pagesQuery.isError) {
    return <Screen><ErrorView onRetry={() => { bookQuery.refetch(); pagesQuery.refetch(); }} /></Screen>;
  }
  const book = bookQuery.data;
  if (!book || !currentPage) {
    return <Screen><ErrorView message="ページがみつかりません" onRetry={() => router.replace('/(tabs)')} /></Screen>;
  }

  // 判型比率固定（square148=1:1 / a5_landscape=√2:1）
  const canvasWidth = width - spacing.md * 2;
  const canvasHeight = book.format === 'a5_landscape' ? canvasWidth / 1.414 : canvasWidth;
  const bgColor = currentPage.background_color || tokens.colors.bg;
  const selected = editor.elements.find((e) => e.id === editor.selectedId) ?? null;
  const sortedElements = [...editor.elements].sort((a, b) => a.z_index - b.z_index);

  const pageLabel = (n: number) =>
    n === COVER_PAGE_NUMBER ? 'ひょうし' : n === BACK_COVER_PAGE_NUMBER ? 'うら' : `${n}`;

  return (
    <Screen>
      {/* 上部バー */}
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" accessibilityLabel="戻る" style={styles.iconButton} onPress={() => router.back()}>
          <Text style={styles.icon}>←</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="元に戻す"
          style={[styles.iconButton, !editor.undoStack.length && styles.iconDisabled]}
          onPress={editor.undo}
        >
          <Text style={styles.icon}>↩️</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="やり直す"
          style={[styles.iconButton, !editor.redoStack.length && styles.iconDisabled]}
          onPress={editor.redo}
        >
          <Text style={styles.icon}>↪️</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <Text style={styles.saveState}>
          {editor.saveState === 'saving' ? 'ほぞんちゅう…'
            : editor.saveState === 'saved' ? 'ほぞんずみ'
            : editor.saveState === 'dirty' ? 'へんこうあり'
            : editor.saveState === 'error' ? 'ほぞんしっぱい' : ''}
        </Text>
      </View>

      {/* ページサムネイル（追加ボタン付き） */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbRow} contentContainerStyle={{ gap: spacing.sm }}>
        {pagesQuery.data.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityLabel={`${pageLabel(p.page_number)}ページへ`}
            style={[styles.thumb, p.page_number === pageNumber && styles.thumbActive]}
            onPress={() => router.setParams({ page: String(p.page_number) })}
          >
            <Text style={styles.thumbLabel}>{pageLabel(p.page_number)}</Text>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="ページを追加" style={styles.thumb} onPress={() => addPage.mutate()}>
          <Text style={styles.thumbLabel}>＋</Text>
        </Pressable>
      </ScrollView>

      {/* キャンバス（Skia背景＋要素レイヤ） */}
      <View style={[styles.canvasWrap, { width: canvasWidth, height: canvasHeight }]}>
        <Canvas style={{ width: canvasWidth, height: canvasHeight }}>
          <Fill color={tokens.colors.secondary} />
          <RoundedRect
            x={2}
            y={2}
            width={canvasWidth - 4}
            height={canvasHeight - 4}
            r={tokens.radius.card}
            color={bgColor}
          />
        </Canvas>
        <View style={StyleSheet.absoluteFill}>
          {elementsQuery.isPending ? (
            <LoadingView message="" />
          ) : (
            sortedElements.map((el) => (
              <CanvasElement
                key={el.id}
                element={el}
                canvasWidth={canvasWidth}
                canvasHeight={canvasHeight}
                selected={el.id === editor.selectedId}
              />
            ))
          )}
        </View>
        {/* 空状態のヒント */}
        {!elementsQuery.isPending && editor.elements.length === 0 && (
          <View pointerEvents="none" style={styles.canvasHint}>
            <Text style={styles.canvasHintText}>したの「そざい」から えらんでね</Text>
          </View>
        )}
      </View>

      {/* 本文プレビュー（タップで編集） */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="本文を編集"
        style={styles.textPreview}
        onPress={() => {
          setTextDraft(currentPage.text);
          setTextModal(true);
        }}
      >
        <Text style={styles.textPreviewLabel} numberOfLines={2}>
          {currentPage.text || 'タップして ぶんしょうを かく'}
        </Text>
      </Pressable>

      {/* 選択中要素の操作 or ツールバー */}
      {selected ? (
        <View style={styles.toolbar}>
          <ToolButton label="まえへ" onPress={() => editor.changeZ(selected.id, 'front')} />
          <ToolButton label="うしろへ" onPress={() => editor.changeZ(selected.id, 'back')} />
          <ToolButton label="はんてん" onPress={() => editor.toggleFlip(selected.id)} />
          <ToolButton label="ふくせい" onPress={() => editor.duplicate(selected.id)} />
          <ToolButton label="けす" onPress={() => editor.remove(selected.id)} />
          <ToolButton label="とじる" onPress={() => editor.select(null)} />
        </View>
      ) : (
        <View style={styles.toolbar}>
          <ToolButton label="🎨 そざい" onPress={() => router.push(`/book/${id}/edit/${pageNumber}/assets`)} />
          <ToolButton label="✏️ ぶんしょう" onPress={() => { setTextDraft(currentPage.text); setTextModal(true); }} />
          <ToolButton label="🖼️ さしかえ" onPress={() => { /* AI再生成はPhase 3（0.1クレジット） */ }} disabled />
          {BG_COLORS.map((c) => (
            <Pressable
              key={c}
              accessibilityRole="button"
              accessibilityLabel={`背景色 ${c}`}
              style={[styles.swatch, { backgroundColor: c }, bgColor === c && styles.swatchActive]}
              onPress={() => setBackground.mutate(c)}
            />
          ))}
        </View>
      )}

      {/* 本文編集モーダル（F-04の一部。フォント切替等はPhase 3） */}
      <Modal visible={textModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>ぶんしょう</Text>
            <TextInput
              value={textDraft}
              onChangeText={setTextDraft}
              multiline
              maxLength={120}
              style={styles.textArea}
              accessibilityLabel="本文"
            />
            {saveText.isError && <Text style={styles.errorText}>ほぞんできませんでした</Text>}
            <PrimaryButton
              label={saveText.isPending ? 'ほぞんちゅう…' : 'ほぞん'}
              disabled={saveText.isPending}
              onPress={() => saveText.mutate()}
            />
            <SecondaryButton label="やめる" onPress={() => setTextModal(false)} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function ToolButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.toolButton, pressed && { opacity: 0.8 }, disabled && { opacity: 0.35 }]}
    >
      <Text style={styles.toolLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  iconButton: {
    minWidth: tokens.a11y.minTapTarget,
    minHeight: tokens.a11y.minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDisabled: { opacity: 0.3 },
  icon: { fontSize: 20, color: tokens.colors.text },
  saveState: { fontFamily: tokens.fonts.ui, fontSize: 12, color: tokens.colors.text, opacity: 0.7 },
  thumbRow: { flexGrow: 0, marginVertical: spacing.sm },
  thumb: {
    minWidth: tokens.a11y.minTapTarget,
    height: tokens.a11y.minTapTarget,
    borderRadius: tokens.radius.card / 2,
    borderWidth: 1,
    borderColor: tokens.colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  thumbActive: { borderColor: tokens.colors.primary, borderWidth: 2 },
  thumbLabel: { fontFamily: tokens.fonts.ui, fontSize: 13, color: tokens.colors.text },
  canvasWrap: { alignSelf: 'center', overflow: 'hidden' },
  canvasHint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvasHintText: { fontFamily: tokens.fonts.ui, fontSize: 14, color: tokens.colors.text, opacity: 0.6 },
  textPreview: {
    minHeight: tokens.a11y.minTapTarget,
    justifyContent: 'center',
    borderRadius: tokens.radius.card / 2,
    borderWidth: 1,
    borderColor: tokens.colors.secondary,
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  textPreviewLabel: { fontFamily: tokens.fonts.ui, fontSize: 14, color: tokens.colors.text },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  toolButton: {
    minHeight: tokens.a11y.minTapTarget,
    borderRadius: tokens.radius.card / 2,
    borderWidth: 1,
    borderColor: tokens.colors.primary,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
  },
  toolLabel: { fontFamily: tokens.fonts.ui, fontSize: 13, color: tokens.colors.text },
  swatch: {
    width: tokens.a11y.minTapTarget - 6,
    height: tokens.a11y.minTapTarget - 6,
    borderRadius: (tokens.a11y.minTapTarget - 6) / 2,
    borderWidth: 1,
    borderColor: tokens.colors.secondary,
  },
  swatchActive: { borderWidth: 3, borderColor: tokens.colors.primary },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 63, 53, 0.5)',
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
  textArea: {
    borderWidth: 1,
    borderColor: tokens.colors.primary,
    borderRadius: tokens.radius.card / 2,
    minHeight: 96,
    padding: spacing.md,
    fontFamily: tokens.fonts.ui,
    fontSize: 15,
    color: tokens.colors.text,
    textAlignVertical: 'top',
  },
  errorText: { fontFamily: tokens.fonts.ui, fontSize: 13, color: tokens.colors.text },
});
