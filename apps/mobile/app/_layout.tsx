import { tokens } from '@ehontane/shared';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: tokens.colors.bg },
        }}
      />
      <StatusBar style="dark" />
    </>
  );
}
