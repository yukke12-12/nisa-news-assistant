import { tokens } from '@ehontane/shared';
import { StyleSheet, Text, View } from 'react-native';

/**
 * Phase 0 の起動確認用プレースホルダ。
 * Phase 2 で S-02 本棚（/(tabs)/index）ほか 03_screens.md の12画面に置き換える。
 */
export default function Placeholder() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>えほんのたね</Text>
      <Text style={styles.subtitle}>きみが主人公の絵本を、3分で。</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colors.bg,
    gap: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: tokens.colors.primary,
  },
  subtitle: {
    fontSize: 16,
    color: tokens.colors.text,
  },
});
