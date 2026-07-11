/** S-12 サインイン（モーダル）— Apple / Google（Phase 3でSupabase Authに結線。今はモック） */
import { tokens } from '@ehontane/shared';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useAppState } from '../src/state/app';
import { PrimaryButton, Screen, ScreenTitle, SecondaryButton, spacing } from '../src/ui/common';

export default function Auth() {
  const signIn = useAppState((s) => s.signIn);

  const complete = () => {
    signIn();
    router.back();
  };

  return (
    <Screen style={styles.screen}>
      <View style={styles.box}>
        <Text style={styles.emoji}>🔑</Text>
        <ScreenTitle>サインイン</ScreenTitle>
        <Text style={styles.note}>
          作った絵本の保存とPDF出力に使います（Phase 3でSupabase Authへ結線。今はモックです）
        </Text>
        <PrimaryButton label=" Appleでサインイン" onPress={complete} />
        <PrimaryButton label="G Googleでサインイン" onPress={complete} />
        <SecondaryButton label="あとで" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { justifyContent: 'center' },
  box: { gap: spacing.md, alignItems: 'stretch' },
  emoji: { fontSize: 56, textAlign: 'center' },
  note: {
    fontFamily: tokens.fonts.ui,
    fontSize: 13,
    lineHeight: 20,
    color: tokens.colors.text,
    textAlign: 'center',
  },
});
