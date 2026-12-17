import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { type ComponentProps, useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FloatingTabBar, TAB_BAR_SPACE } from '../../components/FloatingTabBar';
import { ThemedView } from '../../components/ThemedView';
import { TabBarContext } from '../../hooks/useTabBar';
import { useTheme } from '../../hooks/useTheme';
import { alpha } from '../../lib/color';
import DraftScreen from './draft';
import HistoryScreen from './storia';
import StatsScreen from './stats';

// ─── Constants ───────────────────────────────────────────────────────────────

const PAGE_KEY = '@nav/page';
const { width: W } = Dimensions.get('window');

const PAGES = [
  { key: 'draft',  Screen: DraftScreen,   title: 'Draft',      icon: 'grid' },
  { key: 'stats',  Screen: StatsScreen,   title: 'Statistics', icon: 'stats-chart' },
  { key: 'storia', Screen: HistoryScreen, title: 'History',    icon: 'time' },
] as const;

// Carousel pages + the Tracker (a pushed route)
const TAB_ITEMS: ComponentProps<typeof FloatingTabBar>['items'] = [
  ...PAGES.map(({ key, title, icon }) => ({ key, title, icon })),
  { key: 'tracker', title: 'Tracker', icon: 'heart' },
];

// ─── Layout ──────────────────────────────────────────────────────────────────

export default function CarouselLayout() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);

  const [pageIndex, setPageIndex] = useState(0);
  const [carouselH, setCarouselH] = useState(0);
  const [ready, setReady] = useState(false);
  const [barHidden, setBarHidden] = useState(false);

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

  
  return (
    <TabBarContext.Provider value={{ bottomSpace: TAB_BAR_SPACE + insets.bottom, setHidden: setBarHidden }}>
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

      {/* Status bar: pages scroll under it, so fade them out there too, like under the tab bar */}
      <LinearGradient
        pointerEvents="none"
        colors={[colors.background, alpha(colors.background, 0.85), alpha(colors.background, 0)]}
        locations={[0, 0.6, 1]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + spacing['4'] }}
      />

      {/* Floating tab bar over the pages; they leave useTabBar().bottomSpace free at the bottom */}
        <FloatingTabBar
          hidden={barHidden}
          items={TAB_ITEMS}
          active={PAGES[pageIndex].key}
          onSelect={(key) => {
            const idx = PAGES.findIndex((p) => p.key === key);
            if (idx >= 0) navigateTo(idx);
            else if (key === 'tracker') router.push('/tracker');
          }}
        />
    </ThemedView>
    </TabBarContext.Provider>
  );
}
