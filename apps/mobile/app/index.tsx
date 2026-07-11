import { Redirect } from 'expo-router';
import { useAppState } from '../src/state/app';

/** 初回のみS-01オンボーディング、以降はS-02本棚へ */
export default function Index() {
  const hasOnboarded = useAppState((s) => s.hasOnboarded);
  return <Redirect href={hasOnboarded ? '/(tabs)' : '/onboarding'} />;
}
