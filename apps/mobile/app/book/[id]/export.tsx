/** S-09 PDF出力設定 — 判型・透かし説明・面付けトグル→進捗→完了（共有はPhase 3で実PDF後） */
import { tokens, type BookFormat } from '@ehontane/shared';
import { useMutation } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { repo } from '../../../src/data';
import {
  Chip,
  ErrorView,
  LoadingView,
  PrimaryButton,
  Screen,
  ScreenTitle,
  SecondaryButton,
  spacing,
} from '../../../src/ui/common';

export default function ExportPdf() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [format, setFormat] = useState<BookFormat>('square148');
  const [imposition, setImposition] = useState(false);

  const exportMutation = useMutation({
    mutationFn: () => repo.exportPdf(id!, { format, imposition }),
  });

  if (exportMutation.isPending) {
    return <Screen><LoadingView message="PDFを つくっています…" /></Screen>;
  }

  if (exportMutation.isSuccess) {
    return (
      <Screen>
        <View style={styles.doneBox}>
          <Text style={styles.doneEmoji}>🎉</Text>
          <ScreenTitle>できあがり！</ScreenTitle>
          <Text style={styles.note}>
            共有シートからの保存・印刷はPhase 3で結線します（モック: {exportMutation.data.url}）
          </Text>
          <PrimaryButton label="コンビニで印刷する方法" onPress={() => { /* ガイドはPhase 4で用意 */ }} />
          <SecondaryButton label="ほんだなへもどる" onPress={() => router.replace('/(tabs)')} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenTitle>PDFしゅつりょく</ScreenTitle>

      {exportMutation.isError && <ErrorView onRetry={() => exportMutation.reset()} />}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>はんけい</Text>
        <View style={styles.chips}>
          <Chip label="ましかく 148mm（コンビニ対応）" selected={format === 'square148'} onPress={() => setFormat('square148')} />
          <Chip label="A5 よこ" selected={format === 'a5_landscape'} onPress={() => setFormat('a5_landscape')} />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>中とじ印刷用の面付け</Text>
            <Text style={styles.note}>ホチキスどめの冊子にするならON</Text>
          </View>
          <Switch
            value={imposition}
            onValueChange={setImposition}
            trackColor={{ true: tokens.colors.primary, false: tokens.colors.secondary }}
            accessibilityLabel="面付けの切り替え"
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.note}>
          むりょうプランでは、さいごのページに小さなロゴが入ります
        </Text>
      </View>

      <View style={{ flex: 1 }} />
      <PrimaryButton label="PDFをつくる" onPress={() => exportMutation.mutate()} />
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  note: { fontFamily: tokens.fonts.ui, fontSize: 13, lineHeight: 19, color: tokens.colors.text },
  doneBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  doneEmoji: { fontSize: 64 },
});
