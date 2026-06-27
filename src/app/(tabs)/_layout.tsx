import { Tabs, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable } from "react-native";
import { useTheme } from "../../hooks/useTheme";

export default function TabLayout() {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="draft"
        options={{
          title: "Draft",
          tabBarIcon: ({ color, size }) => (
            <SymbolView name="square.grid.2x2" size={size} tintColor={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: "Statistiche",
          tabBarIcon: ({ color, size }) => (
            <SymbolView name="chart.bar.fill" size={size} tintColor={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="storia"
        options={{
          title: "Storico",
          tabBarIcon: ({ color, size }) => (
            <SymbolView name="clock.arrow.trianglehead.counterclockwise.rotate.90" size={size} tintColor={color} />
          ),
        }}
      />
      {/*
      <Tabs.Screen
        name="test"
        options={{
          title: "Componenti",
          tabBarIcon: ({ color, size }) => (
            <SymbolView name="slider.horizontal.3" size={size} tintColor={color} />
          ),
        }}
      />
    */}
      <Tabs.Screen
        name="tracker-tab"
        options={{
          title: "Tracker",
          tabBarIcon: ({ color, size }) => (
            <SymbolView name="heart.fill" size={size} tintColor={color} />
          ),
          tabBarButton: ({ children, style }) => (
            <Pressable
              onPress={() => router.push('/tracker' as any)}
              style={style as any}
            >
              {children}
            </Pressable>
          ),
        }}
      />
    </Tabs>
  );
}
