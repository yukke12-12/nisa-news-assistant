import {
  ZenMaruGothic_400Regular,
  ZenMaruGothic_700Bold,
  useFonts,
} from '@expo-google-fonts/zen-maru-gothic';
import { tokens } from '@ehontane/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());
  const [fontsLoaded] = useFonts({
    // tokens.fonts.ui = 'Zen Maru Gothic' の実体
    'Zen Maru Gothic': ZenMaruGothic_400Regular,
    'Zen Maru Gothic Bold': ZenMaruGothic_700Bold,
  });

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: tokens.colors.bg },
            animation: 'fade', // 子ども向け: 優しい画面遷移
          }}
        >
          <Stack.Screen name="auth" options={{ presentation: 'modal' }} />
          <Stack.Screen
            name="book/[id]/edit/[page]/assets"
            options={{ presentation: 'modal' }}
          />
        </Stack>
        <StatusBar style="dark" />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
