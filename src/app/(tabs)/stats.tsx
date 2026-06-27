import { useEffect, useState } from 'react';
import { Dimensions, Keyboard, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { LoadingOverlay } from '../../components/LoadingOverlay';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Avatar } from '../../components/Avatar';
import { AvatarCropPicker } from '../../components/AvatarCropPicker';
import { ScryfallSearch } from '../../components/ScryfallSearch';
import { type DeckColorField, MTG_COLORS } from '../../components/DeckColorPicker';
import { SectionCard } from '../../components/SectionCard';
import { ThemedPressable } from '../../components/ThemedPressable';
import { ThemePicker } from '../../components/ThemePicker';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useTheme } from '../../hooks/useTheme';
import { useDraftStore } from '../../store/draftStore';
import { usePlayerStore } from '../../store/playerStore';
import type { DraftPlayerStats } from '../../types/types';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.88;
const COLLAPSED_HEIGHT = 300;
const SNAP_EXPANDED = 0;
const SNAP_COLLAPSED = SHEET_HEIGHT - COLLAPSED_HEIGHT;
const SNAP_CLOSED = SHEET_HEIGHT;

const H_PAD = 6 as const;

const COLOR_LABELS: Record<DeckColorField, string> = {
  is_white: 'White',
  is_blue: 'Blue',
  is_black: 'Black',
  is_red: 'Red',
  is_green: 'Green',
  is_colorless: 'Colorless',
};

type Rec = { mw: number; ml: number; md: number; gw: number; gl: number };

// ─── Helper components ────────────────────────────────────────────

function StatBox({ label, value, sub }: { label: string; value: string; sub: string }) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        padding: spacing['3'],
        borderRadius: radius.lg,
        backgroundColor: colors.surfaceElevated,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        gap: 2,
      }}
    >
      <ThemedText style={{ fontSize: 10, fontWeight: '600', color: colors.textMuted, letterSpacing: 0.3 }}>
        {label}
      </ThemedText>
      <ThemedText style={{ fontSize: 24, fontWeight: '800', color: colors.primary }}>
        {value}
      </ThemedText>
      <ThemedText style={{ fontSize: 11, color: colors.textMuted }}>{sub}</ThemedText>
    </View>
  );
}

function WinRateRow({ label, colorDot, mw, ml, md, gw, gl }: {
  label: string;
  colorDot?: string;
  mw: number; ml: number; md: number;
  gw: number; gl: number;
}) {
  const { colors, spacing } = useTheme();
  const mp = mw + ml + md;
  const gp = gw + gl;
  const mwr = mp > 0 ? mw / mp : 0;
  const gwr = gp > 0 ? gw / gp : 0;
  const pct = (r: number) => `${(r * 100).toFixed(1)}%`;

  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
        {colorDot != null && (
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colorDot, flexShrink: 0 }} />
        )}
        <ThemedText style={{ flex: 1, fontSize: 13, fontWeight: '600' }}>{label}</ThemedText>
        <ThemedText style={{ fontSize: 11, color: colors.textMuted }}>
          {mw}-{ml}{md > 0 ? `-${md}` : ''}
        </ThemedText>
        <ThemedText style={{ fontSize: 13, fontWeight: '700', width: 50, textAlign: 'right' }}>
          {pct(mwr)}
        </ThemedText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
        {colorDot != null && <View style={{ width: 10, flexShrink: 0 }} />}
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ height: 5, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' }}>
            <View style={{ width: `${mwr * 100}%`, height: '100%', borderRadius: 3, backgroundColor: colors.primary }} />
          </View>
          <View style={{ height: 3, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' }}>
            <View style={{ width: `${gwr * 100}%`, height: '100%', borderRadius: 2, backgroundColor: colors.primary + '88' }} />
          </View>
        </View>
        <ThemedText style={{ fontSize: 10, color: colors.textMuted, width: 50, textAlign: 'right' }}>
          G {pct(gwr)}
        </ThemedText>
      </View>
    </View>
  );
}

// ─── Screen ──────────────────────────────────────────────────────

export default function StatsScreen() {
  const { spacing, colors, radius } = useTheme();
  const insets = useSafeAreaInsets();
  const [themePickerOpen, setThemePickerOpen] = useState(false);

  const {
    drafts, playerStats, decks, rounds, matches,
    fetchDrafts, fetchCompletedDraftStats, fetchCompletedDraftMatches,
  } = useDraftStore();
  const { players, fetchPlayers, updatePlayerName, updatePlayerProfile } = usePlayerStore();

  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [ready, setReady] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [cropMode, setCropMode] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [nameSaving, setNameSaving] = useState(false);

  // Bottom sheet animation — stiffness/damping tuned for smooth motion without bounce
  const SPRING = { damping: 45, stiffness: 320 } as const;
  const sheetY = useSharedValue(SNAP_CLOSED);
  const gestureStartY = useSharedValue(SNAP_CLOSED);

  const dismissModal = () => { setShowAvatarModal(false); setCropMode(false); };

  const animateClose = () => {
    sheetY.value = withTiming(SNAP_CLOSED, { duration: 260 }, (done) => {
      if (done) runOnJS(dismissModal)();
    });
  };

  useEffect(() => {
    if (showAvatarModal) {
      const player = players.find((p) => p.id === selectedPlayerId);
      setNameInput(player?.name ?? '');
      sheetY.value = SNAP_CLOSED;
      sheetY.value = withSpring(SNAP_COLLAPSED, SPRING);
    }
  }, [showAvatarModal]);

  // Expand sheet to full screen and dismiss keyboard when entering crop mode
  useEffect(() => {
    if (cropMode) {
      Keyboard.dismiss();
      sheetY.value = withSpring(SNAP_EXPANDED, SPRING);
    }
  }, [cropMode]);

  // Expand sheet when keyboard appears
  useEffect(() => {
    if (!showAvatarModal) return;
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvt, () => {
      sheetY.value = withSpring(SNAP_EXPANDED, SPRING);
    });
    const hideSub = Keyboard.addListener(hideEvt, () => {
      sheetY.value = withSpring(SNAP_COLLAPSED, SPRING);
    });
    return () => { showSub.remove(); hideSub.remove(); };
  }, [showAvatarModal]);

  const panGesture = Gesture.Pan()
    .onBegin(() => {
      gestureStartY.value = sheetY.value;
    })
    .onUpdate((e) => {
      sheetY.value = Math.max(
        SNAP_EXPANDED,
        Math.min(SNAP_CLOSED, gestureStartY.value + e.translationY),
      );
    })
    .onEnd((e) => {
      const vel = e.velocityY;
      const pos = sheetY.value;
      if (vel > 700 || pos > SNAP_COLLAPSED + 80) {
        sheetY.value = withTiming(SNAP_CLOSED, { duration: 260 }, (done) => {
          if (done) runOnJS(dismissModal)();
        });
      } else if (vel < -600 || pos < SNAP_COLLAPSED * 0.5) {
        sheetY.value = withSpring(SNAP_EXPANDED, SPRING);
      } else {
        sheetY.value = withSpring(SNAP_COLLAPSED, SPRING);
      }
    });

  const sheetAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetY.value }],
  }));

  const overlayAnimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(sheetY.value, [SNAP_EXPANDED, SNAP_CLOSED], [0.6, 0], Extrapolation.CLAMP),
  }));

  const load = async () => {
    await fetchDrafts();
    await Promise.all([fetchCompletedDraftStats(), fetchCompletedDraftMatches(), fetchPlayers()]);
  };

  useEffect(() => { load().then(() => setReady(true)); }, []);

  useEffect(() => {
    if (selectedPlayerId == null && players.length > 0) setSelectedPlayerId(players[0].id);
  }, [players.length, selectedPlayerId]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const saveName = async () => {
    if (selectedPlayerId == null || !nameInput.trim()) return;
    setNameSaving(true);
    try { await updatePlayerName(selectedPlayerId, nameInput); } finally { setNameSaving(false); }
  };

  const handleSelectImage = async (url: string) => {
    if (selectedPlayerId == null) return;
    const player = players.find((p) => p.id === selectedPlayerId);
    await updatePlayerProfile(selectedPlayerId, { ...player?.profile_customization, avatar_url: url });
    // modal stays open — user can immediately frame the image
  };

  const handleCropConfirm = async (cropX: number, cropY: number, cropScale: number, imgW: number, imgH: number) => {
    if (selectedPlayerId == null) return;
    const player = players.find((p) => p.id === selectedPlayerId);
    await updatePlayerProfile(selectedPlayerId, {
      ...player?.profile_customization,
      crop_x: cropX,
      crop_y: cropY,
      crop_scale: cropScale,
      img_w: imgW,
      img_h: imgH,
    });
    setCropMode(false);
  };

  const completedDrafts = drafts.filter((d) => d.completed);
  const playerMap = new Map(players.map((p) => [p.id, p]));

  // ── Aggregations for selected player ─────────────────────────

  const playerDraftStats = selectedPlayerId == null ? [] :
    completedDrafts
      .map((d) => (playerStats[d.id] ?? []).find((s) => s.player_id === selectedPlayerId))
      .filter(Boolean) as DraftPlayerStats[];

  const totalMW = playerDraftStats.reduce((s, x) => s + x.match_wins, 0);
  const totalML = playerDraftStats.reduce((s, x) => s + x.match_losses, 0);
  const totalMD = playerDraftStats.reduce((s, x) => s + x.match_draws, 0);
  const totalMP = totalMW + totalML + totalMD;
  const totalGW = playerDraftStats.reduce((s, x) => s + x.games_won, 0);
  const totalGL = playerDraftStats.reduce((s, x) => s + x.games_lost, 0);
  const totalGP = totalGW + totalGL;

  const rankCounts: Record<number, number> = {};
  for (const s of playerDraftStats) rankCounts[s.rank] = (rankCounts[s.rank] ?? 0) + 1;
  const maxRankCount = Math.max(1, ...Object.values(rankCounts));
  const rankEntries = Object.entries(rankCounts).sort(([a], [b]) => +a - +b);

  const playerMatches = selectedPlayerId == null ? [] :
    completedDrafts.flatMap((draft) =>
      (rounds[draft.id] ?? []).flatMap((round) =>
        (matches[round.id] ?? [])
          .filter((m) => m.player_1_id === selectedPlayerId || m.player_2_id === selectedPlayerId)
          .map((m) => {
            const isP1 = m.player_1_id === selectedPlayerId;
            return {
              draftId: draft.id,
              opponentId: isP1 ? m.player_2_id : m.player_1_id,
              pWins: isP1 ? m.score_1 : m.score_2,
              pLosses: isP1 ? m.score_2 : m.score_1,
              mWon: isP1 ? m.score_1 > m.score_2 : m.score_2 > m.score_1,
              mLost: isP1 ? m.score_1 < m.score_2 : m.score_2 < m.score_1,
            };
          })
      )
    );

  const vsOpps: Record<number, Rec> = {};
  for (const m of playerMatches) {
    const r = (vsOpps[m.opponentId] ??= { mw: 0, ml: 0, md: 0, gw: 0, gl: 0 });
    if (m.mWon) r.mw++; else if (m.mLost) r.ml++; else r.md++;
    r.gw += m.pWins; r.gl += m.pLosses;
  }

  const ownColorStats: Partial<Record<DeckColorField, Rec>> = {};
  if (selectedPlayerId != null) {
    for (const draft of completedDrafts) {
      const stat = (playerStats[draft.id] ?? []).find((s) => s.player_id === selectedPlayerId);
      const deck = (decks[draft.id] ?? []).find((d) => d.player_id === selectedPlayerId);
      if (!stat || !deck) continue;
      for (const { field } of MTG_COLORS) {
        if (!deck[field]) continue;
        const r = (ownColorStats[field] ??= { mw: 0, ml: 0, md: 0, gw: 0, gl: 0 });
        r.mw += stat.match_wins; r.ml += stat.match_losses; r.md += stat.match_draws;
        r.gw += stat.games_won; r.gl += stat.games_lost;
      }
    }
  }

  const oppColorStats: Partial<Record<DeckColorField, Rec>> = {};
  for (const m of playerMatches) {
    const oppDeck = (decks[m.draftId] ?? []).find((d) => d.player_id === m.opponentId);
    if (!oppDeck) continue;
    for (const { field } of MTG_COLORS) {
      if (!oppDeck[field]) continue;
      const r = (oppColorStats[field] ??= { mw: 0, ml: 0, md: 0, gw: 0, gl: 0 });
      if (m.mWon) r.mw++; else if (m.mLost) r.ml++; else r.md++;
      r.gw += m.pWins; r.gl += m.pLosses;
    }
  }

  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  const hasData = playerDraftStats.length > 0;
  const selectedPlayer = selectedPlayerId != null ? playerMap.get(selectedPlayerId) : null;


  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing[H_PAD],
          paddingTop: spacing['4'] + insets.top,
          paddingBottom: spacing['10'],
          gap: spacing['5'],
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <View style={{ gap: spacing['1'] }}>
            <ThemedText variant="title">Statistics</ThemedText>
            <ThemedText variant="muted">
              {completedDrafts.length === 0
                ? 'No completed drafts'
                : `${completedDrafts.length} completed draft${completedDrafts.length === 1 ? '' : 's'}`}
            </ThemedText>
          </View>
          <Pressable
            onPress={() => setThemePickerOpen(true)}
            hitSlop={12}
            style={({ pressed }) => ({
              opacity: pressed ? 0.5 : 1,
              paddingTop: 4,
              paddingLeft: spacing['3'],
            })}
          >
            <ThemedText style={{ fontSize: 20, color: colors.textMuted, lineHeight: 26 }}>◑</ThemedText>
          </Pressable>
        </View>

        {/* Player selector — chips with avatar */}
        {players.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing['2'], paddingRight: spacing['2'] }}
          >
            {players.map((player) => {
              const isSelected = selectedPlayerId === player.id;
              return (
                <Pressable
                  key={player.id}
                  onPress={() => setSelectedPlayerId(player.id)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingLeft: spacing['1'],
                    paddingRight: spacing['3'],
                    paddingVertical: spacing['1'],
                    borderRadius: radius.full,
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                    borderWidth: 1,
                    borderColor: isSelected ? colors.primary : colors.border,
                    gap: spacing['2'],
                  }}
                >
                  <Avatar
                    name={player.name}
                    avatarUrl={player.profile_customization?.avatar_url}
                    cropX={player.profile_customization?.crop_x}
                    cropY={player.profile_customization?.crop_y}
                    cropScale={player.profile_customization?.crop_scale}
                    imgW={player.profile_customization?.img_w}
                    imgH={player.profile_customization?.img_h}
                    size={26}
                  />
                  <ThemedText
                    style={{ fontSize: 13, fontWeight: '600', color: isSelected ? '#FFFFFF' : colors.text }}
                  >
                    {player.name}
                  </ThemedText>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Player hero */}
        {selectedPlayer != null && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['4'] }}>
            <Pressable onPress={() => setShowAvatarModal(true)} style={{ position: 'relative' }}>
              <Avatar
                name={selectedPlayer.name}
                avatarUrl={selectedPlayer.profile_customization?.avatar_url}
                cropX={selectedPlayer.profile_customization?.crop_x}
                cropY={selectedPlayer.profile_customization?.crop_y}
                cropScale={selectedPlayer.profile_customization?.crop_scale}
                imgW={selectedPlayer.profile_customization?.img_w}
                imgH={selectedPlayer.profile_customization?.img_h}
                size={64}
              />
              <View
                style={{
                  position: 'absolute',
                  bottom: -2,
                  right: -2,
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ThemedText style={{ fontSize: 11, color: colors.textMuted, lineHeight: 13 }}>✎</ThemedText>
              </View>
            </Pressable>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText style={{ fontSize: 20, fontWeight: '700' }}>{selectedPlayer.name}</ThemedText>
              <ThemedText variant="caption">
                {playerDraftStats.length === 0
                  ? 'No completed drafts'
                  : `${playerDraftStats.length} completed draft${playerDraftStats.length === 1 ? '' : 's'}`}
              </ThemedText>
            </View>
          </View>
        )}

        {selectedPlayerId != null && !hasData && (
          <ThemedText variant="muted" style={{ textAlign: 'center' }}>
            No completed drafts for {selectedPlayer?.name ?? '?'}.
          </ThemedText>
        )}

        {hasData && (
          <>
            {/* SUMMARY */}
            <SectionCard title="SUMMARY" badge={`${playerDraftStats.length} draft${playerDraftStats.length === 1 ? '' : 's'}`}>
              <View style={{ flexDirection: 'row', gap: spacing['3'] }}>
                <StatBox
                  label="MATCH WIN RATE"
                  value={pct(totalMP > 0 ? totalMW / totalMP : 0)}
                  sub={`${totalMW}-${totalML}${totalMD > 0 ? `-${totalMD}` : ''}`}
                />
                <StatBox
                  label="GAME WIN RATE"
                  value={pct(totalGP > 0 ? totalGW / totalGP : 0)}
                  sub={`${totalGW}-${totalGL}`}
                />
              </View>
            </SectionCard>

            {/* STANDINGS */}
            <SectionCard title="STANDINGS">
              <View style={{ gap: spacing['2'] }}>
                {rankEntries.map(([rank, count]) => (
                  <View key={rank} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
                    <ThemedText
                      style={{
                        width: 28, fontSize: 12, fontWeight: '700', textAlign: 'center',
                        color: rank === '1' ? colors.accent : colors.textMuted,
                      }}
                    >
                      {rank}°
                    </ThemedText>
                    <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.border, overflow: 'hidden' }}>
                      <View
                        style={{
                          width: `${(count / maxRankCount) * 100}%`,
                          height: '100%',
                          borderRadius: 5,
                          backgroundColor: rank === '1' ? colors.accent : colors.primary,
                        }}
                      />
                    </View>
                    <ThemedText style={{ width: 36, fontSize: 12, color: colors.textMuted, textAlign: 'right' }}>
                      {count}×
                    </ThemedText>
                  </View>
                ))}
              </View>
            </SectionCard>

            {/* HEAD TO HEAD */}
            {Object.keys(vsOpps).length > 0 && (
              <SectionCard title="HEAD TO HEAD">
                <View style={{ gap: spacing['3'] }}>
                  {Object.entries(vsOpps)
                    .sort(([, a], [, b]) => {
                      const mpA = a.mw + a.ml + a.md;
                      const mpB = b.mw + b.ml + b.md;
                      return (mpB > 0 ? b.mw / mpB : 0) - (mpA > 0 ? a.mw / mpA : 0);
                    })
                    .map(([oppIdStr, rec]) => {
                      const opp = playerMap.get(+oppIdStr);
                      return (
                        <View key={oppIdStr} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing['3'] }}>
                          <Avatar
                            name={opp?.name ?? '?'}
                            avatarUrl={opp?.profile_customization?.avatar_url}
                            cropX={opp?.profile_customization?.crop_x}
                            cropY={opp?.profile_customization?.crop_y}
                            cropScale={opp?.profile_customization?.crop_scale}
                            imgW={opp?.profile_customization?.img_w}
                            imgH={opp?.profile_customization?.img_h}
                            size={32}
                          />
                          <View style={{ flex: 1 }}>
                            <WinRateRow
                              label={opp?.name ?? '?'}
                              mw={rec.mw} ml={rec.ml} md={rec.md}
                              gw={rec.gw} gl={rec.gl}
                            />
                          </View>
                        </View>
                      );
                    })}
                </View>
              </SectionCard>
            )}

            {/* OWN DECK — BY COLOR */}
            {Object.keys(ownColorStats).length > 0 && (
              <SectionCard title="OWN DECK — BY COLOR">
                <View style={{ gap: spacing['3'] }}>
                  {MTG_COLORS
                    .filter(({ field }) => ownColorStats[field] != null)
                    .map(({ field, bg }) => {
                      const rec = ownColorStats[field]!;
                      return (
                        <WinRateRow
                          key={field}
                          label={COLOR_LABELS[field]}
                          colorDot={bg}
                          mw={rec.mw} ml={rec.ml} md={rec.md}
                          gw={rec.gw} gl={rec.gl}
                        />
                      );
                    })}
                </View>
              </SectionCard>
            )}

            {/* OPPONENT DECK — BY COLOR */}
            {Object.keys(oppColorStats).length > 0 && (
              <SectionCard title="OPPONENT DECK — BY COLOR">
                <View style={{ gap: spacing['3'] }}>
                  {MTG_COLORS
                    .filter(({ field }) => oppColorStats[field] != null)
                    .map(({ field, bg }) => {
                      const rec = oppColorStats[field]!;
                      return (
                        <WinRateRow
                          key={field}
                          label={COLOR_LABELS[field]}
                          colorDot={bg}
                          mw={rec.mw} ml={rec.ml} md={rec.md}
                          gw={rec.gw} gl={rec.gl}
                        />
                      );
                    })}
                </View>
              </SectionCard>
            )}
          </>
        )}
      </ScrollView>

      <LoadingOverlay visible={!ready} />

      {/* Avatar picker bottom sheet — inline absolute (Modal broke GestureHandler on Android) */}
      {showAvatarModal && (
        <>
          {/* Dimming overlay */}
          <Animated.View
            style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, overlayAnimStyle]}
            pointerEvents="auto"
          >
            <Pressable style={StyleSheet.absoluteFill} onPress={animateClose} />
          </Animated.View>

          {/* Sheet */}
          <Animated.View
            style={[
              {
                position: 'absolute',
                left: 0, right: 0, bottom: 0,
                height: SHEET_HEIGHT,
                backgroundColor: colors.surface,
                borderTopLeftRadius: radius['2xl'],
                borderTopRightRadius: radius['2xl'],
              },
              sheetAnimStyle,
            ]}
          >
            {/* Handle + header — only draggable zone */}
            <GestureDetector gesture={panGesture}>
              <View collapsable={false}>
                <View style={{ alignItems: 'center', paddingTop: spacing['3'], paddingBottom: spacing['1'] }}>
                  <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: spacing['5'],
                    paddingVertical: spacing['3'],
                  }}
                >
                  <ThemedText style={{ flex: 1, fontSize: 17, fontWeight: '700' }}>
                    Profile Picture
                  </ThemedText>
                  <Pressable
                    onPress={animateClose}
                    hitSlop={12}
                    style={({ pressed }) => ({
                      opacity: pressed ? 0.5 : 1,
                      width: 30, height: 30, borderRadius: 15,
                      backgroundColor: colors.surfaceElevated,
                      alignItems: 'center', justifyContent: 'center',
                    })}
                  >
                    <ThemedText style={{ fontSize: 18, lineHeight: 22, color: colors.textMuted }}>×</ThemedText>
                  </Pressable>
                </View>
              </View>
            </GestureDetector>

            {/* Avatar + name */}
            {selectedPlayer != null && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: spacing['5'],
                  paddingBottom: spacing['3'],
                  gap: spacing['4'],
                }}
              >
                <Pressable
                  onPress={() => {
                    if (selectedPlayer.profile_customization?.avatar_url) setCropMode(true);
                  }}
                  disabled={!selectedPlayer.profile_customization?.avatar_url}
                  style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
                >
                  <Avatar
                    name={selectedPlayer.name}
                    avatarUrl={selectedPlayer.profile_customization?.avatar_url}
                    cropX={selectedPlayer.profile_customization?.crop_x}
                    cropY={selectedPlayer.profile_customization?.crop_y}
                    cropScale={selectedPlayer.profile_customization?.crop_scale}
                    imgW={selectedPlayer.profile_customization?.img_w}
                    imgH={selectedPlayer.profile_customization?.img_h}
                    size={56}
                  />
                </Pressable>
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText style={{ fontSize: 10, fontWeight: '600', color: colors.textMuted, letterSpacing: 0.4 }}>
                    NAME
                  </ThemedText>
                  <TextInput
                    style={{
                      fontSize: 17,
                      fontWeight: '700',
                      color: nameSaving ? colors.textMuted : colors.text,
                      borderBottomWidth: 1.5,
                      borderBottomColor: nameInput !== selectedPlayer.name ? colors.primary : colors.border,
                      paddingBottom: 4,
                      paddingTop: 2,
                    }}
                    value={nameInput}
                    onChangeText={setNameInput}
                    returnKeyType="done"
                    onSubmitEditing={saveName}
                    onBlur={saveName}
                    selectionColor={colors.primary}
                    editable={!nameSaving}
                  />
                </View>
              </View>
            )}

            {/* Content: crop picker or Scryfall search */}
            {cropMode && selectedPlayer?.profile_customization?.avatar_url ? (
              <AvatarCropPicker
                imageUrl={selectedPlayer.profile_customization.avatar_url}
                initialCropX={selectedPlayer.profile_customization.crop_x ?? 50}
                initialCropY={selectedPlayer.profile_customization.crop_y ?? 50}
                onConfirm={handleCropConfirm}
                onCancel={() => setCropMode(false)}
                bottomPadding={insets.bottom + spacing['4']}
              />
            ) : (
              <ScryfallSearch
                onSelect={handleSelectImage}
                bottomPadding={insets.bottom + spacing['4']}
              />
            )}
          </Animated.View>
        </>
      )}
      <ThemePicker visible={themePickerOpen} onClose={() => setThemePickerOpen(false)} />
    </ThemedView>
  );
}
