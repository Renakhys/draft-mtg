import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { CounterField, PlayerState } from '../types/lifeTracker';
import { ThemedText } from './ThemedText';

interface CounterDef {
  field: CounterField;
  icon: string;
  label: string;
  maxAlert?: number;
}

const COUNTERS: CounterDef[] = [
  { field: 'poison',     icon: '☠',  label: 'Veleno',    maxAlert: 10 },
  { field: 'energy',     icon: '⚡', label: 'Energia' },
  { field: 'experience', icon: '✦',  label: 'Esperienza' },
];

interface Props {
  player: PlayerState;
  onDelta: (field: CounterField, delta: number) => void;
}

export function SecondaryCounters({ player, onDelta }: Props) {
  const { colors, spacing, radius, typography } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const visible = expanded ? COUNTERS : COUNTERS.slice(0, 1);

  return (
    <View style={styles.root}>
      <Pressable onPress={() => setExpanded(e => !e)} style={styles.toggleHit} />

      <View style={styles.row}>
        {visible.map(({ field, icon, label, maxAlert }) => {
          const value = player[field];
          const isAlert = maxAlert !== undefined && value >= maxAlert;

          return (
            <View key={field} style={styles.counter}>
              {/* − */}
              <Pressable
                onPress={() => {
                  onDelta(field, -1);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                hitSlop={6}
                style={styles.adjBtn}
              >
                <ThemedText style={[styles.adjText, { color: colors.textMuted }]}>−</ThemedText>
              </Pressable>

              {/* icon + value */}
              <Pressable
                onPress={() => setExpanded(e => !e)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: isAlert ? '#E74C3C22' : colors.surface + 'BB',
                    borderColor: isAlert ? '#E74C3C' : colors.border,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <ThemedText style={{ fontSize: 13 }}>{icon}</ThemedText>
                <ThemedText
                  style={{
                    fontSize: typography.size.sm,
                    fontWeight: typography.weight.bold,
                    color: isAlert ? '#E74C3C' : colors.text,
                    marginLeft: 3,
                  }}
                >
                  {value}
                </ThemedText>
              </Pressable>

              {/* + */}
              <Pressable
                onPress={() => {
                  onDelta(field, 1);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                hitSlop={6}
                style={styles.adjBtn}
              >
                <ThemedText style={[styles.adjText, { color: colors.textMuted }]}>+</ThemedText>
              </Pressable>
            </View>
          );
        })}

        {/* toggle hint when collapsed */}
        {!expanded && (
          <Pressable onPress={() => setExpanded(true)} hitSlop={8}>
            <ThemedText style={{ color: colors.textMuted, fontSize: 11 }}>•••</ThemedText>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    paddingBottom: 8,
  },
  toggleHit: {
    position: 'absolute',
    top: -20,
    left: 0,
    right: 0,
    height: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
  },
  adjBtn: {
    padding: 4,
  },
  adjText: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 18,
  },
});
