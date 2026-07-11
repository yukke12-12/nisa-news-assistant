import { tokens } from '@ehontane/shared';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';

function TabIcon({ glyph, focused }: { glyph: string; focused: boolean }) {
  return <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.45 }}>{glyph}</Text>;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: tokens.colors.primary,
        tabBarInactiveTintColor: tokens.colors.text,
        tabBarStyle: {
          backgroundColor: tokens.colors.bg,
          minHeight: tokens.a11y.minTapTarget + 12,
        },
        tabBarLabelStyle: { fontFamily: tokens.fonts.ui, fontSize: 12 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'ほんだな',
          tabBarIcon: ({ focused }) => <TabIcon glyph="📚" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profiles"
        options={{
          title: 'プロフィール',
          tabBarIcon: ({ focused }) => <TabIcon glyph="🧒" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'せってい',
          tabBarIcon: ({ focused }) => <TabIcon glyph="⚙️" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
