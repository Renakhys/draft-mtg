import { ConvexProvider } from 'convex/react';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { Appearance } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ToastProvider } from '../components/ToastProvider';
import { THEMES } from '../constants/theme';
import { convex } from '../lib/convex';
import { useThemeStore } from '../store/themeStore';

function AppearanceSync() {
  const themeId = useThemeStore((s) => s.themeId);
  useEffect(() => {
    Appearance.setColorScheme(THEMES[themeId].isDark ? 'dark' : 'light');
  }, [themeId]);
  return null;
}

export default function RootLayout() {
  return (
    <ConvexProvider client={convex}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ToastProvider>
          <AppearanceSync />
          <Stack screenOptions={{ headerShown: false }}>
            {/* first = initial route: index sends to the area used last */}
            <Stack.Screen name="index" />
            {/* the two areas replace each other (area switcher): cross-fade instead of a push */}
            <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
            <Stack.Screen name="league" options={{ animation: 'fade' }} />
          </Stack>
        </ToastProvider>
      </GestureHandlerRootView>
    </ConvexProvider>
  );
}
