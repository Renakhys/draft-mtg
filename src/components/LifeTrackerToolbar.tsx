import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';

interface Props {
  p1Name: string;
  p2Name: string;
  onRenamePlayer: (index: number) => void;
  onBgPlayer: (index: number) => void;
  onUndo: () => void;
  onNumpad: () => void;
  onReset: () => void;
  canUndo: boolean;
  timerLabel: string;
}

export function LifeTrackerToolbar({
  p1Name, p2Name, onRenamePlayer, onBgPlayer,
  onUndo, onNumpad, onReset, canUndo, timerLabel,
}: Props) {
  const { colors } = useTheme();
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const cardOpacity = useSharedValue(0);

  const open = () => {
    setExpanded(true);
    cardOpacity.value = withTiming(1, { duration: 160 });
  };

  const close = () => {
    setExpanded(false);
    cardOpacity.value = 0;
  };

  const doAndClose = (fn: () => void) => { close(); fn(); };

  const cardStyle = useAnimatedStyle(() => ({ opacity: cardOpacity.value }));

  const PlayerCol = ({ index, name }: { index: number; name: string }) => (
    <View style={styles.playerCol}>
      <ThemedText numberOfLines={1} style={[styles.playerName, { color: colors.textMuted }]}>
        {name}
      </ThemedText>
      <View style={styles.playerBtns}>
        <Pressable
          style={[styles.iconBtn, { borderColor: colors.border, backgroundColor: colors.background }]}
          onPress={() => doAndClose(() => onRenamePlayer(index))}
        >
          <Text style={styles.btnIcon}>✏</Text>
          <Text style={[styles.btnLabel, { color: colors.textMuted }]}>Nome</Text>
        </Pressable>
        <Pressable
          style={[styles.iconBtn, { borderColor: colors.border, backgroundColor: colors.background }]}
          onPress={() => doAndClose(() => onBgPlayer(index))}
        >
          <Text style={styles.btnIcon}>🖼</Text>
          <Text style={[styles.btnLabel, { color: colors.textMuted }]}>Sfondo</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Toggle pill — sempre visibile */}
      <View style={styles.pillContainer} pointerEvents="box-none">
        <Pressable
          onPress={expanded ? close : open}
          hitSlop={14}
          style={[
            styles.pill,
            {
              backgroundColor: colors.surface,
              borderColor: expanded ? colors.accent : colors.borderStrong,
              elevation: 8,
              shadowColor: '#000',
              shadowOpacity: 0.4,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 2 },
            },
          ]}
        >
          <Text style={[styles.pillText, { color: colors.accent }]}>
            {expanded ? '✕' : '···'}
          </Text>
        </Pressable>
      </View>

      {/* Card espansa */}
      {expanded && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Animated.View
            style={[styles.cardWrapper, cardStyle]}
            pointerEvents="box-none"
          >
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                  elevation: 16,
                  shadowColor: '#000',
                  shadowOpacity: 0.6,
                  shadowRadius: 16,
                  shadowOffset: { width: 0, height: 4 },
                },
              ]}
            >
              {/* Riga giocatori */}
              <View style={styles.playerRow}>
                <PlayerCol index={0} name={p1Name} />
                <View style={[styles.vDivider, { backgroundColor: colors.border }]} />
                <PlayerCol index={1} name={p2Name} />
              </View>

              <View style={[styles.hDivider, { backgroundColor: colors.border }]} />

              {/* Azioni di gioco */}
              <View style={styles.gameRow}>
                <Pressable
                  disabled={!canUndo}
                  onPress={() => doAndClose(onUndo)}
                  style={[styles.gameBtn, { opacity: canUndo ? 1 : 0.25 }]}
                >
                  <Text style={[styles.gameIcon, { color: colors.text }]}>↩</Text>
                  <Text style={[styles.gameLabel, { color: colors.textMuted }]}>Undo</Text>
                </Pressable>

                <Pressable onPress={() => doAndClose(onNumpad)} style={styles.gameBtn}>
                  <Text style={[styles.gameIcon, { color: colors.text }]}>123</Text>
                  <Text style={[styles.gameLabel, { color: colors.textMuted }]}>Numpad</Text>
                </Pressable>

                <Pressable onPress={() => doAndClose(onReset)} style={styles.gameBtn}>
                  <Text style={[styles.gameIcon, { color: colors.warning }]}>↺</Text>
                  <Text style={[styles.gameLabel, { color: colors.textMuted }]}>Reset</Text>
                </Pressable>

                <Pressable onPress={() => router.back()} style={styles.gameBtn}>
                  <Text style={[styles.gameIcon, { color: colors.danger }]}>✕</Text>
                  <Text style={[styles.gameLabel, { color: colors.textMuted }]}>Esci</Text>
                </Pressable>
              </View>
            </View>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const CARD_WIDTH = 288;

const styles = StyleSheet.create({
  pillContainer: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    width: 52,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 3,
  },
  cardWrapper: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  playerRow: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  playerCol: {
    flex: 1,
    gap: 8,
  },
  playerName: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  playerBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 10,
    gap: 3,
  },
  btnIcon: {
    fontSize: 18,
  },
  btnLabel: {
    fontSize: 9,
    fontWeight: '500',
  },
  vDivider: {
    width: 1,
  },
  hDivider: {
    height: 1,
  },
  gameRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  gameBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    gap: 4,
  },
  gameIcon: {
    fontSize: 20,
    fontWeight: '700',
  },
  gameLabel: {
    fontSize: 9,
    fontWeight: '500',
  },
});
