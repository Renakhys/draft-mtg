import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import type { NewGameSetup as Setup } from '../store/lifeTrackerStore';
import type { GameMode } from '../types/lifeTracker';
import { SegmentedControl } from './SegmentedControl';
import { ThemedText } from './ThemedText';

const LIFE_PRESETS = [20, 30, 40] as const;
const DEFAULT_LIFE: Record<'standard' | 'commander', number> = { standard: 20, commander: 40 };

interface Props {
  /** Current game, to pre-fill the form. */
  initial: { playerCount: number; mode: GameMode; startingLife: number };
  onStart: (setup: Setup) => void;
  onCancel?: () => void;
}

/** Form for a new tracker game: players, format (standard / commander) and starting life. */
export function NewGameSetup({ initial, onStart, onCancel }: Props) {
  const { colors, spacing, radius, typography } = useTheme();
  const [players, setPlayers] = useState(Math.min(4, Math.max(2, initial.playerCount)));
  const [format, setFormat] = useState<'standard' | 'commander'>(initial.mode === 'commander' ? 'commander' : 'standard');
  const [life, setLife] = useState(initial.startingLife);

  const chooseFormat = (f: 'standard' | 'commander') => {
    setFormat(f);
    setLife(DEFAULT_LIFE[f]); // commander starts at 40, standard at 20 (still editable)
  };

  const start = () => onStart({
    config: {
      mode: format === 'commander' ? 'commander' : players > 2 ? 'multiplayer' : '1v1',
      startingLife: life,
      playerCount: players,
    },
  });

  const label = (text: string) => (
    <ThemedText variant="caption" style={{ letterSpacing: 1.5, fontWeight: typography.weight.bold, marginBottom: spacing['2'] }}>
      {text}
    </ThemedText>
  );

  return (
    <ScrollView contentContainerStyle={{ gap: spacing['5'] }} keyboardShouldPersistTaps="handled">
      <ThemedText style={{ fontSize: typography.size['2xl'], fontWeight: typography.weight.extrabold }}>New game</ThemedText>

      <View>
        {label('PLAYERS')}
        <SegmentedControl options={[2, 3, 4].map((n) => ({ value: n, label: String(n) }))} value={players} onChange={setPlayers} />
      </View>

      <View>
        {label('FORMAT')}
        <SegmentedControl
          options={[
            { value: 'standard' as const, label: 'Standard', hint: '20 life' },
            { value: 'commander' as const, label: 'Commander', hint: '40 life · cmd damage' },
          ]}
          value={format}
          onChange={chooseFormat}
        />
      </View>

      <View>
        {label('STARTING LIFE')}
        <SegmentedControl options={LIFE_PRESETS.map((n) => ({ value: n, label: String(n) }))} value={life} onChange={setLife} size="sm" />
      </View>

      <View style={{ gap: spacing['2'], marginTop: spacing['2'] }}>
        <Pressable
          onPress={start}
          accessibilityRole="button"
          style={({ pressed }) => ({ alignItems: 'center', paddingVertical: spacing['4'], borderRadius: radius.lg, backgroundColor: colors.accent, opacity: pressed ? 0.8 : 1 })}
        >
          <ThemedText style={{ color: colors.textInverse, fontWeight: typography.weight.extrabold, fontSize: typography.size.lg }}>Start game</ThemedText>
        </Pressable>
        {onCancel && (
          <Pressable onPress={onCancel} accessibilityRole="button" style={{ alignItems: 'center', paddingVertical: spacing['3'] }}>
            <ThemedText variant="muted">Cancel</ThemedText>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}
