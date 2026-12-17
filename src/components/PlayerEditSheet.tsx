import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, TextInput, View, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import type { PanelBackground, PlayerState } from '../types/lifeTracker';
import { PanelArt } from './PanelArt';
import { ScryfallSearchModal } from './ScryfallSearchModal';
import { SeatMap } from './SeatMap';
import { ThemedText } from './ThemedText';

const artUri = (bg?: PanelBackground) => (bg?.type === 'scryfall' ? bg.uri : undefined);

interface Props {
  players: PlayerState[];
  initialPlayer: number;
  isCommander: boolean;
  onSaveName: (index: number, name: string) => void;
  onSetBackground: (index: number, bg: PanelBackground) => void;
  onSetPartnerBackground: (index: number, bg: PanelBackground | null) => void;
  onSwap: (a: number, b: number) => void;
  onClose: () => void;
}

/**
 * Edit sheet for the tracker: the table in miniature (tap to pick a player, long press +
 * drag to swap seats), the name, and the background. In commander games there are two
 * background slots: a second one makes the player's commanders partners.
 */
export function PlayerEditSheet({ players, initialPlayer, isCommander, onSaveName, onSetBackground, onSetPartnerBackground, onSwap, onClose }: Props) {
  const { colors, spacing, radius, typography, size, onArt } = useTheme();
  const { width } = useWindowDimensions();
  const [sel, setSel] = useState(initialPlayer);
  const [name, setName] = useState(players[initialPlayer]?.name ?? '');
  // which art slot the Scryfall search is open for
  const [search, setSearch] = useState<0 | 1 | null>(null);
  const insets = useSafeAreaInsets();
  const player = players[sel];

  const pick = (i: number) => { setSel(i); setName(players[i].name); };
  const swap = (a: number, b: number) => {
    onSwap(a, b);
    // keep editing the same person, wherever they moved
    if (sel === a) setSel(b);
    else if (sel === b) setSel(a);
  };
  const save = () => onSaveName(sel, name.trim() || player.name);

  const mapW = width - spacing['6'] * 2;
  const mapH = players.length > 2 ? 170 : 130;

  const slotView = (i: 0 | 1) => {
    const bg = i === 0 ? player.background : player.background2;
    return (
      <Pressable
        key={i}
        onPress={() => setSearch(i)}
        accessibilityRole="button"
        accessibilityLabel={i === 0 ? 'Change commander art' : bg ? 'Change partner art' : 'Add a partner'}
        style={{
          flex: 1,
          height: 84,
          borderRadius: radius.lg,
          borderCurve: 'continuous',
          overflow: 'hidden',
          borderWidth: size.hairline,
          borderStyle: bg ? 'solid' : 'dashed',
          borderColor: colors.border,
          backgroundColor: colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {bg && <PanelArt bg={bg} />}
        {!bg && <Ionicons name="add" size={typography.size['2xl']} color={colors.textMuted} />}
        <View style={{ position: 'absolute', left: spacing['2'], bottom: spacing['1'] }}>
          <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.bold, letterSpacing: 1, color: bg ? onArt.text : colors.textMuted, textShadowColor: onArt.shadow, textShadowRadius: 4 }}>
            {i === 0 ? 'COMMANDER' : bg ? 'PARTNER' : 'ADD PARTNER'}
          </ThemedText>
        </View>
        {bg && (
          <View style={{ position: 'absolute', right: spacing['2'], bottom: spacing['1'] + 2 }}>
            <Ionicons name="search" size={typography.size.md} color={onArt.text} style={{ textShadowColor: onArt.shadow, textShadowRadius: 4 }} />
          </View>
        )}
        {i === 1 && bg && (
          <Pressable
            onPress={() => onSetPartnerBackground(sel, null)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Remove partner"
            style={{ position: 'absolute', top: spacing['1'], right: spacing['1'], width: size.avatarSm - 4, height: size.avatarSm - 4, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(colors.background, 0.8) }}
          >
            <Ionicons name="close" size={typography.size.md} color={colors.text} />
          </Pressable>
        )}
      </Pressable>
    );
  };

  return (
    <Modal visible transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      {/* Modals live outside the app's root gesture view on Android */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={{ flex: 1, backgroundColor: alpha(onArt.scrim, 0.55) }} onPress={onClose} accessibilityLabel="Close" />
          <View style={{ padding: spacing['6'], paddingBottom: insets.bottom + spacing['6'], gap: spacing['4'], backgroundColor: colors.background, borderTopLeftRadius: radius['2xl'], borderTopRightRadius: radius['2xl'] }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <ThemedText style={{ fontWeight: typography.weight.extrabold, fontSize: typography.size.xl }}>Edit players</ThemedText>
              <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button">
                <ThemedText style={{ color: colors.accent, fontWeight: typography.weight.bold }}>Done</ThemedText>
              </Pressable>
            </View>

            <View style={{ gap: spacing['2'] }}>
              <SeatMap players={players} selected={sel} onSelect={pick} onSwap={swap} width={mapW} height={mapH} />
              <ThemedText variant="caption" style={{ textAlign: 'center' }}>
                Tap to edit · long press and drag to change seat
              </ThemedText>
            </View>

            {/* Name */}
            <View style={{ flexDirection: 'row', gap: spacing['2'] }}>
              <TextInput
                value={name}
                onChangeText={setName}
                returnKeyType="done"
                onSubmitEditing={save}
                onBlur={save}
                style={{
                  flex: 1, borderWidth: size.hairline, borderColor: colors.border, borderRadius: radius.md,
                  paddingHorizontal: spacing['3'], paddingVertical: spacing['2'],
                  color: colors.text, fontSize: typography.size.md, backgroundColor: colors.surface,
                }}
                placeholder="Name"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Player name"
              />
            </View>

            {/* Backgrounds */}
            {isCommander ? (
              <View style={{ gap: spacing['2'] }}>
                <View style={{ flexDirection: 'row', gap: spacing['2'] }}>
                  {slotView(0)}
                  {slotView(1)}
                </View>
                <ThemedText variant="caption">
                  {player.background2 ? 'Two commanders: damage from each is tracked separately.' : 'Add a second art if this player has partner commanders.'}
                </ThemedText>
              </View>
            ) : (
              <Pressable
                onPress={() => setSearch(0)}
                accessibilityRole="button"
                accessibilityLabel="Change background"
                style={{ height: 84, borderRadius: radius.lg, borderCurve: 'continuous', overflow: 'hidden', borderWidth: size.hairline, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}
              >
                <PanelArt bg={player.background} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['1'], paddingHorizontal: spacing['3'], paddingVertical: spacing['1'], borderRadius: radius.full, backgroundColor: alpha(onArt.scrim, 0.55) }}>
                  <Ionicons name="search" size={typography.size.sm} color={onArt.text} />
                  <ThemedText style={{ color: onArt.text, fontSize: typography.size.sm, fontWeight: typography.weight.bold }}>Change background</ThemedText>
                </View>
              </Pressable>
            )}
          </View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
      <ScryfallSearchModal
        visible={search !== null}
        title={!isCommander ? 'Background' : search === 1 ? 'Partner commander' : 'Commander'}
        subtitle={player.name}
        selectedUri={artUri(search === 1 ? player.background2 : player.background)}
        onSelect={(uri) => {
          const bg: PanelBackground = { type: 'scryfall', uri };
          if (search === 1) onSetPartnerBackground(sel, bg);
          else onSetBackground(sel, bg);
          setSearch(null);
        }}
        onClose={() => setSearch(null)}
      />
    </Modal>
  );
}
