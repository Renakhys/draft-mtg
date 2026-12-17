import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentProps, type ComponentType } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabBarContext } from '../hooks/useTabBar';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { useSpaceStore, type Space } from '../store/spaceStore';
import { FloatingTabBar, TAB_BAR_SPACE } from './FloatingTabBar';
import { SpaceSwitcher } from './SpaceSwitcher';
import { ThemedView } from './ThemedView';

type TabItem = ComponentProps<typeof FloatingTabBar>['items'][number];

export interface CarouselPage extends TabItem {
  Screen: ComponentType;
}

interface Props {
  pages: CarouselPage[];
  /** Which area this is: shown by the switcher and remembered as the last one used. */
  space: Space;
  /** AsyncStorage key for the last page shown. */
  storageKey: string;
}

/**
 * An area of the app: its pages side by side in a horizontal carousel (swipe or tap a tab),
 * the floating tab bar with the area switcher, and the Tracker as an extra tab that opens
 * on top. Remembers the last page.
 */
export function TabCarousel({ pages, space, storageKey }: Props) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: W } = useWindowDimensions();
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [carouselH, setCarouselH] = useState(0);
  const [ready, setReady] = useState(false);
  const [barHidden, setBarHidden] = useState(false);

  const setSpace = useSpaceStore((s) => s.setSpace);
  useEffect(() => {
    setSpace(space);
  }, [space, setSpace]);

  useEffect(() => {
    AsyncStorage.getItem(storageKey).then((val) => {
      const idx = val == null ? NaN : parseInt(val, 10);
      if (idx > 0 && idx < pages.length) setPageIndex(idx);
      setReady(true);
    });
  }, [storageKey, pages.length]);

  const persistPage = (idx: number) => {
    setPageIndex(idx);
    void AsyncStorage.setItem(storageKey, String(idx));
  };

  const navigateTo = (idx: number) => {
    scrollRef.current?.scrollTo({ x: idx * W, animated: true });
    persistPage(idx);
  };

  const items: TabItem[] = [...pages.map(({ key, title, icon }) => ({ key, title, icon })), { key: 'tracker', title: 'Tracker', icon: 'heart' }];

  return (
    <TabBarContext.Provider value={{ bottomSpace: TAB_BAR_SPACE + insets.bottom, setHidden: setBarHidden }}>
      <ThemedView style={{ flex: 1 }}>
        {/* rendered once the height and the saved page are both known */}
        <View style={{ flex: 1 }} onLayout={(e) => setCarouselH(e.nativeEvent.layout.height)}>
          {ready && carouselH > 0 && (
            <ScrollView
              ref={scrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onMomentumScrollEnd={(e) => persistPage(Math.round(e.nativeEvent.contentOffset.x / W))}
              contentOffset={{ x: pageIndex * W, y: 0 }}
              style={{ flex: 1 }}
            >
              {pages.map(({ key, Screen }) => (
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
          items={items}
          active={pages[pageIndex]?.key ?? pages[0].key}
          leading={<SpaceSwitcher space={space} />}
          onSelect={(key) => {
            const idx = pages.findIndex((p) => p.key === key);
            if (idx >= 0) navigateTo(idx);
            else if (key === 'tracker') router.push('/tracker');
          }}
        />
      </ThemedView>
    </TabBarContext.Provider>
  );
}
