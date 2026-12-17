import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Keyboard, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { ScryfallSearch } from './ScryfallSearch';
import { ThemedText } from './ThemedText';

interface Props {
  visible: boolean;
  title: string;
  subtitle?: string;
  selectedUri?: string;
  onSelect: (url: string) => void;
  onClose: () => void;
}

/**
 * Full-screen Scryfall search above everything else (other modals included), with the field
 * at the top and the grid shrinking above the keyboard, so nothing is ever covered by it.
 */
export function ScryfallSearchModal({ visible, title, subtitle, selectedUri, onSelect, onClose }: Props) {
  const { colors, spacing, typography, radius, size } = useTheme();
  const insets = useSafeAreaInsets();
  const [screenH, setScreenH] = useState(0);
  const [kbTop, setKbTop] = useState<number | null>(null);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKbTop(e.endCoordinates.screenY));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKbTop(null));
    return () => { show.remove(); hide.remove(); };
  }, []);

  // Works whether or not the system already resized the window for the keyboard
  const kbOverlap = kbTop === null || screenH === 0 ? 0 : Math.max(0, screenH - kbTop);

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View
        style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + spacing['2'] }}
        onLayout={(e) => setScreenH(e.nativeEvent.layout.height)}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing['4'], paddingBottom: spacing['3'], gap: spacing['3'] }}>
          <View style={{ flex: 1 }}>
            <ThemedText style={{ fontSize: typography.size.xl, fontWeight: typography.weight.extrabold }}>{title}</ThemedText>
            {subtitle && <ThemedText variant="caption">{subtitle}</ThemedText>}
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close search"
            style={({ pressed }) => ({ width: size.avatarMd, height: size.avatarMd, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceElevated, opacity: pressed ? 0.6 : 1 })}
          >
            <Ionicons name="close" size={typography.size.xl} color={colors.text} />
          </Pressable>
        </View>
        <ScryfallSearch
          autoFocus
          selectedUri={selectedUri}
          onSelect={onSelect}
          bottomPadding={Math.max(kbOverlap, insets.bottom)}
        />
      </View>
    </Modal>
  );
}
