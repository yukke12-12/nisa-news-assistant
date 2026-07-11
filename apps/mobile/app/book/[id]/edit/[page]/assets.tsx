/** S-08 素材ピッカー（モーダル）— カテゴリタブ（背景/キャラ/小物）＋グリッド。タップでキャンバスへ追加 */
import { tokens, type AssetCategory } from '@ehontane/shared';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { repo } from '../../../../../src/data';
import { assetEmoji } from '../../../../../src/data/mock/mockRepo';
import { useEditor } from '../../../../../src/state/editor';
import {
  Chip,
  EmptyView,
  ErrorView,
  LoadingView,
  Screen,
  ScreenTitle,
  spacing,
} from '../../../../../src/ui/common';

const CATEGORIES: { key: AssetCategory; label: string }[] = [
  { key: 'background', label: 'はいけい' },
  { key: 'character', label: 'キャラ' },
  { key: 'prop', label: 'こもの' },
];

export default function AssetPicker() {
  const [category, setCategory] = useState<AssetCategory>('character');
  const assetsQuery = useQuery({ queryKey: ['assets'], queryFn: () => repo.listAssets() });
  const addAssetElement = useEditor((s) => s.addAssetElement);

  const items = (assetsQuery.data ?? [])
    .filter((a) => a.category === category)
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <Screen>
      <ScreenTitle>そざいをえらぶ</ScreenTitle>

      <View style={styles.tabs}>
        {CATEGORIES.map((c) => (
          <Chip key={c.key} label={c.label} selected={category === c.key} onPress={() => setCategory(c.key)} />
        ))}
      </View>

      {assetsQuery.isPending ? (
        <LoadingView />
      ) : assetsQuery.isError ? (
        <ErrorView onRetry={() => assetsQuery.refetch()} />
      ) : items.length === 0 ? (
        <EmptyView message="このカテゴリの素材はまだありません" />
      ) : (
        <FlatList
          data={items}
          numColumns={3}
          keyExtractor={(a) => a.id}
          columnWrapperStyle={{ gap: spacing.sm }}
          contentContainerStyle={{ gap: spacing.sm }}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`素材 ${item.name} を追加`}
              style={({ pressed }) => [styles.tile, pressed && { opacity: 0.8 }]}
              onPress={() => {
                addAssetElement(item.id);
                router.back();
              }}
            >
              <Text style={styles.tileEmoji}>{assetEmoji(item.id)}</Text>
              <Text style={styles.tileName}>{item.name}</Text>
            </Pressable>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  tile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: tokens.radius.card,
    borderWidth: 1,
    borderColor: tokens.colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: tokens.a11y.minTapTarget,
  },
  tileEmoji: { fontSize: 36 },
  tileName: { fontFamily: tokens.fonts.ui, fontSize: 12, color: tokens.colors.text },
});
