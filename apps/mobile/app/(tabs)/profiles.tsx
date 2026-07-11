/** S-10 子どもプロフィール — 一覧＋追加（名前・年齢・好きなもの3つまで） */
import { MAX_FAVORITES, tokens } from '@ehontane/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { repo } from '../../src/data';
import {
  Chip,
  EmptyView,
  ErrorView,
  LoadingView,
  PrimaryButton,
  Screen,
  ScreenTitle,
  spacing,
} from '../../src/ui/common';

const AGES = [2, 3, 4, 5, 6, 7, 8] as const;

export default function Profiles() {
  const queryClient = useQueryClient();
  const profilesQuery = useQuery({ queryKey: ['profiles'], queryFn: () => repo.listProfiles() });

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState<number>(4);
  const [favorite, setFavorite] = useState('');
  const [favorites, setFavorites] = useState<string[]>([]);

  const create = useMutation({
    mutationFn: () => repo.createProfile({ name: name.trim(), age, favorites }),
    onSuccess: () => {
      setShowForm(false);
      setName('');
      setFavorites([]);
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => repo.deleteProfile(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profiles'] }),
  });

  const addFavorite = () => {
    const f = favorite.trim();
    if (f && favorites.length < MAX_FAVORITES && !favorites.includes(f)) {
      setFavorites([...favorites, f]);
    }
    setFavorite('');
  };

  return (
    <Screen>
      <ScreenTitle>プロフィール</ScreenTitle>

      {profilesQuery.isPending ? (
        <LoadingView />
      ) : profilesQuery.isError ? (
        <ErrorView onRetry={() => profilesQuery.refetch()} />
      ) : (
        <FlatList
          data={profilesQuery.data}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xl }}
          ListEmptyComponent={
            <EmptyView message="お子さんのプロフィールをつくると、その子が主人公の絵本がつくれます" />
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.name}のプロフィール`}
              style={styles.card}
              onLongPress={() =>
                Alert.alert(item.name, undefined, [
                  { text: 'さくじょ', style: 'destructive', onPress: () => remove.mutate(item.id) },
                  { text: 'とじる', style: 'cancel' },
                ])
              }
            >
              <Text style={styles.cardName}>
                {item.name}（{item.age}さい）
              </Text>
              <Text style={styles.cardFavorites}>
                すきなもの: {item.favorites.length ? item.favorites.join('、') : 'とうろくなし'}
              </Text>
            </Pressable>
          )}
        />
      )}

      {showForm ? (
        <View style={styles.form}>
          <TextInput
            placeholder="なまえ（ニックネームOK）"
            placeholderTextColor={tokens.colors.text + '88'}
            value={name}
            onChangeText={setName}
            maxLength={20}
            style={styles.input}
            accessibilityLabel="名前"
          />
          <View style={styles.chips}>
            {AGES.map((a) => (
              <Chip key={a} label={`${a}さい`} selected={age === a} onPress={() => setAge(a)} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <TextInput
              placeholder={`すきなもの（あと${MAX_FAVORITES - favorites.length}つ）`}
              placeholderTextColor={tokens.colors.text + '88'}
              value={favorite}
              onChangeText={setFavorite}
              onSubmitEditing={addFavorite}
              maxLength={15}
              style={[styles.input, { flex: 1 }]}
              accessibilityLabel="好きなもの"
            />
            <PrimaryButton label="＋" onPress={addFavorite} disabled={favorites.length >= MAX_FAVORITES} />
          </View>
          <View style={styles.chips}>
            {favorites.map((f) => (
              <Chip key={f} label={`${f} ✕`} selected onPress={() => setFavorites(favorites.filter((x) => x !== f))} />
            ))}
          </View>
          {create.isError && <Text style={styles.error}>とうろくできませんでした。もういちどためしてね</Text>}
          <PrimaryButton
            label={create.isPending ? 'とうろくちゅう…' : 'とうろくする'}
            disabled={!name.trim() || create.isPending}
            onPress={() => create.mutate()}
          />
        </View>
      ) : (
        <PrimaryButton label="＋ プロフィールをつくる" onPress={() => setShowForm(true)} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: tokens.radius.card,
    borderWidth: 1,
    borderColor: tokens.colors.secondary,
    padding: spacing.md,
    gap: spacing.xs,
    minHeight: tokens.a11y.minTapTarget,
  },
  cardName: { fontFamily: tokens.fonts.ui, fontSize: 17, fontWeight: '700', color: tokens.colors.text },
  cardFavorites: { fontFamily: tokens.fonts.ui, fontSize: 13, color: tokens.colors.text },
  form: { gap: spacing.sm, paddingTop: spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: tokens.colors.primary,
    borderRadius: tokens.radius.card / 2,
    minHeight: tokens.a11y.minTapTarget,
    paddingHorizontal: spacing.md,
    fontFamily: tokens.fonts.ui,
    fontSize: 15,
    color: tokens.colors.text,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  error: { fontFamily: tokens.fonts.ui, fontSize: 13, color: tokens.colors.text },
});
