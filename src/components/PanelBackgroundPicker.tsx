import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { PanelBackground } from '../types/lifeTracker';
import { ScryfallSearch } from './ScryfallSearch';
import { ThemedText } from './ThemedText';

type Tab = 'color' | 'gradient' | 'scryfall';

const SOLID_COLORS = [
  '#1A1A2E', '#16213E', '#0D3B66', '#6B46C1',
  '#2C2236', '#8B0000', '#1B4332', '#744210',
  '#1A3A4A', '#2D1B4E', '#3D1A00', '#0A2618',
  '#E74C3C', '#E67E22', '#F1C40F', '#2ECC71',
];

const GRADIENT_PRESETS: Array<{ label: string; colors: [string, string] }> = [
  { label: 'Notte',       colors: ['#0A0A0F', '#1C1C28'] },
  { label: 'Fuoco',       colors: ['#8B0000', '#E67E22'] },
  { label: 'Oceano',      colors: ['#0D3B66', '#1B6CA8'] },
  { label: 'Foresta',     colors: ['#1B4332', '#2ECC71'] },
  { label: 'Viola',       colors: ['#2D1B4E', '#6B46C1'] },
  { label: 'Alba',        colors: ['#C0392B', '#F39C12'] },
  { label: 'Ghiaccio',    colors: ['#1A3A4A', '#5AADFF'] },
  { label: 'Tramonto',    colors: ['#744210', '#E67E22'] },
];

interface Props {
  visible: boolean;
  playerName: string;
  onSelect: (bg: PanelBackground) => void;
  onClose: () => void;
}

export function PanelBackgroundPicker({ visible, playerName, onSelect, onClose }: Props) {
  const { colors, spacing, radius, typography } = useTheme();
  const [activeTab, setActiveTab] = useState<Tab>('color');

  const tabs: { key: Tab; label: string }[] = [
    { key: 'color',    label: 'Colore' },
    { key: 'gradient', label: 'Gradiente' },
    { key: 'scryfall', label: 'Carta' },
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <ThemedText style={{ fontSize: typography.size.lg, fontWeight: typography.weight.semibold }}>
            Sfondo — {playerName}
          </ThemedText>
          <Pressable onPress={onClose} hitSlop={12}>
            <ThemedText style={{ color: colors.accent, fontWeight: typography.weight.semibold }}>
              Chiudi
            </ThemedText>
          </Pressable>
        </View>

        {/* Tab bar */}
        <View style={[styles.tabBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          {tabs.map(t => (
            <Pressable
              key={t.key}
              onPress={() => setActiveTab(t.key)}
              style={[
                styles.tab,
                activeTab === t.key && { borderBottomColor: colors.accent, borderBottomWidth: 2 },
              ]}
            >
              <ThemedText
                style={{
                  fontWeight: typography.weight.semibold,
                  color: activeTab === t.key ? colors.accent : colors.textMuted,
                }}
              >
                {t.label}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        {/* Colore solido */}
        {activeTab === 'color' && (
          <ScrollView contentContainerStyle={styles.colorGrid}>
            {SOLID_COLORS.map(hex => (
              <Pressable
                key={hex}
                onPress={() => { onSelect({ type: 'color', value: hex }); onClose(); }}
                style={[styles.colorSwatch, { backgroundColor: hex, borderColor: colors.border }]}
              />
            ))}
          </ScrollView>
        )}

        {/* Gradiente */}
        {activeTab === 'gradient' && (
          <ScrollView contentContainerStyle={{ padding: spacing['4'], gap: spacing['3'] }}>
            {GRADIENT_PRESETS.map(g => (
              <Pressable
                key={g.label}
                onPress={() => { onSelect({ type: 'gradient', colors: g.colors }); onClose(); }}
                style={({ pressed }) => [styles.gradientRow, { opacity: pressed ? 0.7 : 1, borderRadius: radius.lg, overflow: 'hidden' }]}
              >
                <View style={[styles.gradientPreview, { backgroundColor: g.colors[0] }]}>
                  <View
                    style={[
                      StyleSheet.absoluteFillObject,
                      { backgroundColor: g.colors[1], opacity: 0.6 },
                    ]}
                  />
                </View>
                <ThemedText style={{ marginLeft: spacing['4'], fontWeight: typography.weight.medium }}>
                  {g.label}
                </ThemedText>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Scryfall */}
        {activeTab === 'scryfall' && (
          <View style={{ flex: 1, paddingTop: spacing['3'] }}>
            <ScryfallSearch
              onSelect={uri => { onSelect({ type: 'scryfall', uri }); onClose(); }}
              bottomPadding={32}
            />
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
    justifyContent: 'center',
  },
  colorSwatch: {
    width: 72,
    height: 72,
    borderRadius: 12,
    borderWidth: 1,
  },
  gradientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  gradientPreview: {
    width: 80,
    height: 56,
    overflow: 'hidden',
  },
});
