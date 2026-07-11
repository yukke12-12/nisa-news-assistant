/** S-03 作成入口 — AIおまかせ or 手作り */
import { tokens } from '@ehontane/shared';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { repo } from '../../src/data';
import { ErrorView, LoadingView, Screen, ScreenTitle, spacing } from '../../src/ui/common';

export default function CreateEntry() {
  const createManual = useMutation({
    mutationFn: () => repo.createManualBook('あたらしいえほん'),
    onSuccess: (book) => router.replace(`/book/${book.id}/edit/1`),
  });

  if (createManual.isPending) return <Screen><LoadingView message="えほんを じゅんびちゅう…" /></Screen>;
  if (createManual.isError) {
    return (
      <Screen>
        <ErrorView onRetry={() => createManual.reset()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenTitle>どうやって つくる？</ScreenTitle>
      <View style={styles.cards}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="AIおまかせで作る"
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          onPress={() => router.push('/create/ai')}
        >
          <Text style={styles.cardEmoji}>✨</Text>
          <Text style={styles.cardTitle}>AIおまかせ</Text>
          <Text style={styles.cardBody}>なまえとテーマを入れるだけ。3分でその子だけの絵本に</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="手作りで作る"
          style={({ pressed }) => [styles.card, styles.cardAlt, pressed && styles.pressed]}
          onPress={() => createManual.mutate()}
        >
          <Text style={styles.cardEmoji}>✂️</Text>
          <Text style={styles.cardTitle}>てづくり</Text>
          <Text style={styles.cardBody}>素材をならべて1ページずつじっくり。あとからAIの下書きも直せます</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cards: { flex: 1, gap: spacing.md, justifyContent: 'center' },
  card: {
    borderRadius: tokens.radius.card,
    backgroundColor: tokens.colors.primary,
    padding: spacing.lg,
    gap: spacing.sm,
    minHeight: 140,
  },
  cardAlt: { backgroundColor: tokens.colors.secondary },
  cardEmoji: { fontSize: 40 },
  cardTitle: { fontFamily: tokens.fonts.ui, fontSize: 22, fontWeight: '700', color: tokens.colors.text },
  cardBody: { fontFamily: tokens.fonts.ui, fontSize: 14, lineHeight: 21, color: tokens.colors.text },
  pressed: { opacity: 0.85 },
});
