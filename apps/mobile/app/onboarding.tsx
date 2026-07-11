/** S-01 オンボーディング — 3画面チュートリアル（作る→編集→PDF）＋はじめるボタン */
import { tokens } from '@ehontane/shared';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Dimensions, FlatList, StyleSheet, Text, View } from 'react-native';
import { PrimaryButton, Screen, SecondaryButton, spacing } from '../src/ui/common';
import { useAppState } from '../src/state/app';

const slides = [
  { emoji: '🌱', title: 'なまえと すきなものを おしえてね', body: '入力は3つだけ。AIがその子だけの絵本のタネを育てます' },
  { emoji: '🎨', title: 'じぶんらしく へんしゅう', body: '文章も挿絵も、あとから自由に手直しできます' },
  { emoji: '📖', title: 'いんさつして 本もののえほんに', body: 'PDFに出力して、おうちやコンビニでプリントできます' },
];

const { width } = Dimensions.get('window');

export default function Onboarding() {
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList>(null);
  const completeOnboarding = useAppState((s) => s.completeOnboarding);

  const start = () => {
    completeOnboarding();
    router.replace('/(tabs)');
  };

  return (
    <Screen style={styles.screen}>
      <FlatList
        ref={listRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(s) => s.title}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: width - spacing.md * 2 }]}>
            <Text style={styles.emoji}>{item.emoji}</Text>
            <Text style={styles.slideTitle}>{item.title}</Text>
            <Text style={styles.slideBody}>{item.body}</Text>
          </View>
        )}
      />
      <View style={styles.dots}>
        {slides.map((s, i) => (
          <View key={s.title} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>
      <View style={styles.footer}>
        {index < slides.length - 1 ? (
          <SecondaryButton
            label="つぎへ"
            onPress={() => listRef.current?.scrollToIndex({ index: index + 1 })}
          />
        ) : (
          <PrimaryButton label="はじめる" onPress={start} />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { justifyContent: 'center' },
  slide: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg },
  emoji: { fontSize: 72 },
  slideTitle: {
    fontFamily: tokens.fonts.ui,
    fontSize: 22,
    fontWeight: '700',
    color: tokens.colors.text,
    textAlign: 'center',
  },
  slideBody: {
    fontFamily: tokens.fonts.ui,
    fontSize: 15,
    lineHeight: 24,
    color: tokens.colors.text,
    textAlign: 'center',
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, marginVertical: spacing.md },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: tokens.colors.secondary,
    opacity: 0.35,
  },
  dotActive: { opacity: 1 },
  footer: { padding: spacing.md },
});
