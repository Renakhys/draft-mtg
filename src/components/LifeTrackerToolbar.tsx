import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';

interface Props {
  onPlayerEdit: () => void;
  onUndo: () => void;
  onReset: () => void;
  onExpandedChange: (expanded: boolean) => void;
  canUndo: boolean;
  timerLabel: string;
}

const PILL_H = 44;
const BTN_W = PILL_H;
const DICE_BTN_W = 40;
const MENU_W = 250;
const DICE_W = 372;
const ICON_SIZE = 20;
const DICE_ICON_SIZE = 22;

type Mode = 'closed' | 'menu' | 'dice';

type DiceEntry = {
  label: string;
  sides: number;
  iconName?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
};

const DICE: DiceEntry[] = [
  { label: 'd4', sides: 4, iconName: 'dice-d4' },
  { label: 'd6', sides: 6, iconName: 'dice-d6' },
  { label: 'd8', sides: 8, iconName: 'dice-d8' },
  { label: 'd10', sides: 10, iconName: 'dice-d10-outline' },
  { label: 'd12', sides: 12, iconName: 'dice-d12' },
  { label: 'd20', sides: 20, iconName: 'dice-d20' },
  { label: 'd100', sides: 100, iconName: 'dice-d10' }, // d10 pieno = dado percentuale (due facce)
  { label: 'coin', sides: 2, iconName: 'poker-chip' },
];

function rollDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

function formatResult(label: string, value: number): string {
  if (label === 'coin') return value === 1 ? 'Testa' : 'Croce';
  return String(value);
}

function bubbleTitle(label: string): string {
  if (label === 'coin') return '🪙';
  return label;
}

export function LifeTrackerToolbar({
  onPlayerEdit, onUndo, onReset, onExpandedChange, canUndo,
}: Props) {
  const { colors } = useTheme();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('closed');
  const [diceResult, setDiceResult] = useState<{ label: string; value: number } | null>(null);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const barWidth = useSharedValue(PILL_H);
  const bubbleScale = useSharedValue(0);
  const bubbleOpacity = useSharedValue(0);

  const applyMode = (next: Mode) => {
    setMode(next);
    onExpandedChange(next !== 'closed');
    const w = next === 'closed' ? PILL_H : next === 'menu' ? MENU_W : DICE_W;
    barWidth.value = withTiming(w, { duration: 200 });
  };

  const toggle = () => applyMode(mode === 'closed' ? 'menu' : 'closed');
  const doClose = (fn: () => void) => { applyMode('closed'); fn(); };

  const showBubble = () => {
    bubbleScale.value = withSpring(1, { damping: 14, stiffness: 280 });
    bubbleOpacity.value = withTiming(1, { duration: 100 });
    if (dismissTimer.current) clearTimeout(dismissTimer.current);
    dismissTimer.current = setTimeout(() => {
      bubbleOpacity.value = withTiming(0, { duration: 300 });
      bubbleScale.value = withTiming(0.7, { duration: 300 });
    }, 2800);
  };

  useEffect(() => () => { if (dismissTimer.current) clearTimeout(dismissTimer.current); }, []);

  const handleDie = (entry: DiceEntry) => {
    const value = rollDie(entry.sides);
    setDiceResult({ label: entry.label, value });
    showBubble();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const barStyle = useAnimatedStyle(() => ({
    width: barWidth.value,
    transform: [{ translateX: -(barWidth.value / 2) }],
  }));

  const BUBBLE_W = 104;
  const bubbleStyle = useAnimatedStyle(() => ({
    opacity: bubbleOpacity.value,
    transform: [{ translateX: -(BUBBLE_W / 2) }, { scale: bubbleScale.value }],
  }));

  const IC = colors.text;

  return (
    <View style={styles.wrap} pointerEvents="box-none">

      {/* ── Result bubble ─────────────────────────────────────────── */}
      {diceResult && (
        <Animated.View
          style={[
            styles.bubble,
            { backgroundColor: colors.surface, borderColor: colors.borderStrong, width: BUBBLE_W },
            bubbleStyle,
          ]}
          pointerEvents="none"
        >
          <Text style={[styles.bubbleLabel, { color: colors.textMuted }]}>
            {bubbleTitle(diceResult.label)}
          </Text>
          <Text style={[styles.bubbleValue, { color: colors.accent }]}>
            {formatResult(diceResult.label, diceResult.value)}
          </Text>
        </Animated.View>
      )}

      {/* ── Expanding bar ─────────────────────────────────────────── */}
      <Animated.View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            elevation: 10,
            shadowColor: '#000',
            shadowOpacity: 0.45,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 3 },
          },
          barStyle,
        ]}
      >
        {mode === 'dice' && (
          <>
            <View style={styles.sideL}>
              {DICE.slice(0, 4).map((d) => (
                <DiceButton key={d.label} entry={d} color={IC} onPress={() => handleDie(d)} />
              ))}
            </View>
            <View style={{ width: PILL_H, flexShrink: 0 }} />
            <View style={styles.sideR}>
              {DICE.slice(4).map((d) => (
                <DiceButton key={d.label} entry={d} color={IC} onPress={() => handleDie(d)} />
              ))}
            </View>
          </>
        )}
        {mode === 'menu' && (
          <>
            <View style={styles.sideL}>
              <IconBtn onPress={() => doClose(onPlayerEdit)}>
                <Ionicons name="pencil" size={ICON_SIZE} color={IC} />
              </IconBtn>
              {
                /*
                  <IconBtn onPress={() => doClose(onUndo)} disabled={!canUndo}>
                    <Ionicons name="arrow-undo" size={ICON_SIZE} color={IC} />
                  </IconBtn>
                  */
              }
              <IconBtn onPress={() => applyMode('dice')}>
                <MaterialCommunityIcons name="dice-multiple" size={ICON_SIZE + 2} color={IC} />
              </IconBtn>
            </View>
            <View style={{ width: PILL_H, flexShrink: 0 }} />
            <View style={styles.sideR}>
              <IconBtn onPress={() => doClose(onReset)}>
                <Ionicons name="refresh" size={ICON_SIZE} color={IC} />
              </IconBtn>
              <IconBtn onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={ICON_SIZE} color={IC} />
              </IconBtn>
            </View>
          </>
        )}
      </Animated.View>

      {/* ── Center button — never moves ───────────────────────────── */}
      <Pressable
        onPress={mode === 'dice' ? () => applyMode('menu') : toggle}
        hitSlop={10}
        style={styles.center}
      >
        {({ pressed }) => (
          <View style={{ opacity: pressed ? 0.4 : 1, alignItems: 'center', justifyContent: 'center' }}>
            {mode === 'closed'
              ? <Ionicons name="ellipsis-horizontal" size={ICON_SIZE + 2} color={IC} />
              : mode === 'menu'
                ? <Ionicons name="close" size={ICON_SIZE + 2} color={IC} />
                : <Ionicons name="chevron-back" size={ICON_SIZE + 2} color={IC} />
            }
          </View>
        )}
      </Pressable>

    </View>
  );
}

function IconBtn({
  children, onPress, disabled = false,
}: {
  children: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        { opacity: disabled ? 0.2 : pressed ? 0.4 : 1 },
      ]}
    >
      {children}
    </Pressable>
  );
}

function DiceButton({
  entry, color, onPress,
}: {
  entry: DiceEntry;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.diceBtn, { opacity: pressed ? 0.4 : 1 }]}
    >
      {entry.iconName ? (
        <MaterialCommunityIcons name={entry.iconName} size={DICE_ICON_SIZE} color={color} />
      ) : (
        <Text style={[styles.diceFallback, { color }]}>{entry.label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -(PILL_H / 2),
    zIndex: 100,
  },
  bar: {
    height: PILL_H,
    borderRadius: PILL_H / 2,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  sideL: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  sideR: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  center: {
    position: 'absolute',
    left: -(PILL_H / 2),
    top: 0,
    width: PILL_H,
    height: PILL_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btn: {
    width: BTN_W,
    height: PILL_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diceBtn: {
    width: DICE_BTN_W,
    height: PILL_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diceFallback: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  bubble: {
    position: 'absolute',
    bottom: PILL_H + 10,
    left: 0,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 8,
  },
  bubbleLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  bubbleValue: {
    fontSize: 32,
    fontWeight: '900',
    lineHeight: 38,
  },
});
