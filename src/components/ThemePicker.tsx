import { Modal, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { THEMES, type ThemeId } from '../constants/theme';
import { useThemeStore } from '../store/themeStore';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';

// ─── Ordered theme list ───────────────────────────────────────────────────────

const BASE_THEMES: ThemeId[] = ['dark', 'light'];

const GUILD_ORDER: ThemeId[] = [
  'azorius', 'dimir', 'rakdos', 'gruul', 'selesnya',
  'orzhov', 'izzet', 'golgari', 'boros', 'simic',
];

const MAGIC_THEMES: ThemeId[] = ['phyrexia', 'eldrazi', ...GUILD_ORDER];

// ─── Swatch preview ───────────────────────────────────────────────────────────

function Swatch({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.15)',
      }}
    />
  );
}

// ─── Single theme row ─────────────────────────────────────────────────────────

function ThemeRow({
  id,
  selected,
  onSelect,
}: {
  id: ThemeId;
  selected: boolean;
  onSelect: () => void;
}) {
  const { colors, spacing, radius } = useTheme();
  const def = THEMES[id];

  return (
    <Pressable
      onPress={onSelect}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing['3'],
        paddingVertical: spacing['3'],
        paddingHorizontal: spacing['4'],
        borderRadius: radius.lg,
        backgroundColor: selected
          ? colors.primary + '22'
          : pressed
          ? colors.surfaceElevated
          : 'transparent',
        borderWidth: 1,
        borderColor: selected ? colors.primary + '88' : colors.border,
        marginBottom: spacing['2'],
      })}
    >
      {/* Color swatches */}
      <View style={{ flexDirection: 'row', gap: -6 }}>
        {def.previewColors.map((c, i) => (
          <Swatch key={i} color={c} size={20} />
        ))}
      </View>

      {/* Name */}
      <ThemedText
        style={{
          flex: 1,
          fontSize: 15,
          fontWeight: selected ? '600' : '400',
          color: selected ? colors.primary : colors.text,
        }}
      >
        {def.label}
      </ThemedText>

      {/* Check */}
      {selected && (
        <ThemedText style={{ color: colors.primary, fontSize: 16, fontWeight: '700' }}>
          ✓
        </ThemedText>
      )}
    </Pressable>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
  const { colors, spacing, typography } = useTheme();
  return (
    <ThemedText
      style={{
        fontSize: typography.size.xs,
        fontWeight: typography.weight.semibold,
        color: colors.textMuted,
        letterSpacing: 0.8,
        paddingHorizontal: spacing['4'],
        paddingTop: spacing['4'],
        paddingBottom: spacing['2'],
      }}
    >
      {title}
    </ThemedText>
  );
}

// ─── Main picker ──────────────────────────────────────────────────────────────

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function ThemePicker({ visible, onClose }: Props) {
  const { colors, spacing, typography } = useTheme();
  const { themeId, setTheme } = useThemeStore();

  const handleSelect = (id: ThemeId) => {
    setTheme(id);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        {/* Header */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: spacing['5'],
            paddingVertical: spacing['4'],
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          }}
        >
          <ThemedText
            style={{ fontSize: typography.size.lg, fontWeight: typography.weight.semibold }}
          >
            Appearance
          </ThemedText>
          <Pressable onPress={onClose} hitSlop={12}>
            <ThemedText
              style={{ color: colors.primary, fontWeight: typography.weight.semibold }}
            >
              Done
            </ThemedText>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={{ paddingHorizontal: spacing['4'], paddingBottom: spacing['8'] }}
          showsVerticalScrollIndicator={false}
        >
          <SectionHeader title="BASE" />
          {BASE_THEMES.map((id) => (
            <ThemeRow
              key={id}
              id={id}
              selected={themeId === id}
              onSelect={() => handleSelect(id)}
            />
          ))}

          <SectionHeader title="MAGIC: THE GATHERING" />
          {MAGIC_THEMES.map((id) => (
            <ThemeRow
              key={id}
              id={id}
              selected={themeId === id}
              onSelect={() => handleSelect(id)}
            />
          ))}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
