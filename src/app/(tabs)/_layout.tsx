import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import {
  Dimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useTheme } from '../../hooks/useTheme';
import DraftScreen from './draft';
import HistoryScreen from './storia';
import StatsScreen from './stats';

// ─── Constants ───────────────────────────────────────────────────────────────

const PAGE_KEY = '@nav/page';
const { width: W } = Dimensions.get('window');

const PAGES = [
  { key: 'draft',  Screen: DraftScreen,   title: 'Draft',      icon: 'square.grid.2x2' },
  { key: 'stats',  Screen: StatsScreen,   title: 'Statistics', icon: 'chart.bar.fill' },
  { key: 'storia', Screen: HistoryScreen, title: 'History',    icon: 'clock.arrow.trianglehead.counterclockwise.rotate.90' },
] as const;

// ─── Layout ──────────────────────────────────────────────────────────────────

export default function CarouselLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);

  const [pageIndex, setPageIndex] = useState(0);
  const [carouselH, setCarouselH] = useState(0);
  const [ready, setReady] = useState(false);

  // Restore persisted page index before first render
  useEffect(() => {
    AsyncStorage.getItem(PAGE_KEY).then((val) => {
      if (val != null) {
        const idx = parseInt(val, 10);
        if (!isNaN(idx) && idx > 0 && idx < PAGES.length) {
          setPageIndex(idx);
        }
      }
      setReady(true);
    });
  }, []);

  const persistPage = useCallback((idx: number) => {
    setPageIndex(idx);
    void AsyncStorage.setItem(PAGE_KEY, String(idx));
  }, []);

  const navigateTo = useCallback(
    (idx: number) => {
      scrollRef.current?.scrollTo({ x: idx * W, animated: true });
      persistPage(idx);
    },
    [persistPage],
  );

  const onMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const idx = Math.round(e.nativeEvent.contentOffset.x / W);
      persistPage(idx);
    },
    [persistPage],
  );

  const TAB_H = 49 + insets.bottom;

  return (
    <ThemedView style={{ flex: 1 }}>

      {/* Carousel — rendered once height and saved index are both known */}
      <View
        style={{ flex: 1 }}
        onLayout={(e) => setCarouselH(e.nativeEvent.layout.height)}
      >
        {ready && carouselH > 0 && (
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onMomentumScrollEnd={onMomentumScrollEnd}
            contentOffset={{ x: pageIndex * W, y: 0 }}
            style={{ flex: 1 }}
          >
            {PAGES.map(({ key, Screen }) => (
              <View key={key} style={{ width: W, height: carouselH }}>
                <Screen />
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Custom tab bar */}
      <View
        style={{
          height: TAB_H,
          flexDirection: 'row',
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingBottom: insets.bottom,
        }}
      >
        {PAGES.map(({ key, title, icon }, idx) => {
          const active = pageIndex === idx;
          const tint = active ? colors.primary : colors.textMuted;
          return (
            <Pressable
              key={key}
              onPress={() => navigateTo(idx)}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}
            >
              {/* Active indicator — bar at top of tab */}
              <View style={{
                position: 'absolute', top: 0, left: '18%', right: '18%',
                height: 2.5, borderBottomLeftRadius: 2, borderBottomRightRadius: 2,
                backgroundColor: active ? colors.primary : 'transparent',
              }} />
              <SymbolView name={icon as any} size={active ? 23 : 21} tintColor={tint} />
              <ThemedText style={{ fontSize: 10, fontWeight: active ? '700' : '400', color: tint }}>
                {title}
              </ThemedText>
            </Pressable>
          );
        })}

        {/* Tracker — push route, not a carousel page */}
        <Pressable
          onPress={() => router.push('/tracker' as any)}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}
        >
          <SymbolView name="heart.fill" size={21} tintColor={colors.textMuted} />
          <ThemedText style={{ fontSize: 10, color: colors.textMuted }}>Tracker</ThemedText>
        </Pressable>
      </View>

    </ThemedView>
  );
}
