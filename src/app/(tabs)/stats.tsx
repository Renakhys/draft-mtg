import { useMutation, useQuery } from 'convex/react';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Dimensions, Keyboard, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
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
import { api } from '../../../convex/_generated/api';
import { Avatar } from '../../components/Avatar';
import { AvatarCropPicker } from '../../components/AvatarCropPicker';
import { ScryfallSearchModal } from '../../components/ScryfallSearchModal';
import { ColorWinRates } from '../../components/ColorWinRates';
import { HeadToHeadList } from '../../components/HeadToHeadList';
import { PlacementBars } from '../../components/PlacementBars';
import { PlayerHero } from '../../components/PlayerHero';
import { PlayerPickerButton } from '../../components/PlayerPickerButton';
import { StatTiles } from '../../components/StatTiles';
import { ThemePicker } from '../../components/ThemePicker';
import { ThemedText } from '../../components/ThemedText';
import { ThemedView } from '../../components/ThemedView';
import { useTheme } from '../../hooks/useTheme';
import { useTabBar } from '../../hooks/useTabBar';
import { computeLeaderboard, computePlayerStats } from '../../lib/playerStats';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SHEET_HEIGHT = SCREEN_HEIGHT * 0.88;
const COLLAPSED_HEIGHT = 300;
const SNAP_EXPANDED = 0;
const SNAP_COLLAPSED = SHEET_HEIGHT - COLLAPSED_HEIGHT;
const SNAP_CLOSED = SHEET_HEIGHT;

const H_PAD = 6 as const;

// ─── Screen ──────────────────────────────────────────────────────

export default function StatsScreen() {
  const { spacing, colors, radius, typography } = useTheme();
  const sectionTitle = { letterSpacing: 1.2, fontWeight: typography.weight.bold };
  const insets = useSafeAreaInsets();
  const tabBar = useTabBar();
  const [themePickerOpen, setThemePickerOpen] = useState(false);

  const rawCompletedData = useQuery(api.drafts.completedWithData);
  const rawPlayers = useQuery(api.players.list);
  const completedData = rawCompletedData ?? [];
  const players = rawPlayers ?? [];
  const updateNameMutation = useMutation(api.players.updateName);
  const updateProfileMutation = useMutation(api.players.updateProfile);

  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const ready = rawCompletedData !== undefined && rawPlayers !== undefined;
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [cropMode, setCropMode] = useState(false);
  const [artSearchOpen, setArtSearchOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [nameSaving, setNameSaving] = useState(false);

  // Bottom sheet animation — stiffness/damping tuned for smooth motion without bounce
  const SPRING = { damping: 45, stiffness: 320 } as const;
  const sheetY = useSharedValue(SNAP_CLOSED);
  const gestureStartY = useSharedValue(SNAP_CLOSED);

  const dismissModal = () => { setShowAvatarModal(false); setCropMode(false); };
  // the profile sheet covers the page: move the floating tab bar out of its way
  useEffect(() => {
    tabBar.setHidden(showAvatarModal);
    return () => tabBar.setHidden(false);
  }, [showAvatarModal]); // eslint-disable-line react-hooks/exhaustive-deps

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

  useEffect(() => {
    if (selectedPlayerId == null && players.length > 0) setSelectedPlayerId(leaderboard[0]?.playerId ?? players[0].id);
  }, [players.length, selectedPlayerId]);

  const saveName = async () => {
    if (selectedPlayerId == null || !nameInput.trim()) return;
    setNameSaving(true);
    try { await updateNameMutation({ id: selectedPlayerId as any, name: nameInput }); } finally { setNameSaving(false); }
  };

  const handleSelectImage = async (url: string) => {
    if (selectedPlayerId == null) return;
    const player = players.find((p) => p.id === selectedPlayerId);
    await updateProfileMutation({
      id: selectedPlayerId as any,
      profile_customization: { ...player?.profile_customization, avatar_url: url },
    });
    // a new art almost always needs framing: go straight to the crop
    setCropMode(true);
  };

  const handleCropConfirm = async (cropX: number, cropY: number, cropScale: number, imgW: number, imgH: number) => {
    if (selectedPlayerId == null) return;
    const player = players.find((p) => p.id === selectedPlayerId);
    await updateProfileMutation({
      id: selectedPlayerId as any,
      profile_customization: {
        ...player?.profile_customization,
        crop_x: cropX,
        crop_y: cropY,
        crop_scale: cropScale,
        img_w: imgW,
        img_h: imgH,
      },
    });
    setCropMode(false);
  };

  const completedDrafts = completedData.map((d) => d.draft);
  const playerMap = new Map(players.map((p) => [p.id, p]));

  // Dropdown order: overall ranking first, then players with no completed drafts (A–Z)
  const leaderboard = computeLeaderboard(completedData, players.map((p) => p.id));
  const ranking = new Map(leaderboard.map((r, i) => [r.playerId, { rank: i + 1, mwr: r.mwr, drafts: r.drafts, titles: r.titles }]));
  const orderedPlayers = [
    ...leaderboard.map((r) => playerMap.get(r.playerId)!),
    ...players.filter((p) => !ranking.has(p.id)).sort((a, b) => a.name.localeCompare(b.name)),
  ];
  const stats = selectedPlayerId == null ? null : computePlayerStats(completedData, selectedPlayerId);
  const hasData = stats != null && stats.drafts > 0;
  const selectedPlayer = selectedPlayerId != null ? playerMap.get(selectedPlayerId) : undefined;

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing[H_PAD],
          paddingTop: spacing['4'] + insets.top,
          paddingBottom: tabBar.bottomSpace + spacing['4'],
          gap: spacing['5'],
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <View style={{ gap: spacing['1'] }}>
            <ThemedText variant="caption" style={sectionTitle}>
              {completedDrafts.length === 0
                ? 'NO COMPLETED DRAFTS'
                : `${completedDrafts.length} COMPLETED DRAFT${completedDrafts.length === 1 ? '' : 'S'}`}
            </ThemedText>
            <ThemedText style={{ fontSize: typography.size['3xl'], fontWeight: typography.weight.extrabold, letterSpacing: -0.5 }}>
              Statistics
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
            <Ionicons name="contrast" size={22} color={colors.textMuted} />
          </Pressable>
        </View>

        {/* Player selector — vertical dropdown (a horizontal list would fight the tab swipe) */}
        {players.length > 0 && (
          <PlayerPickerButton players={orderedPlayers} ranking={ranking} selectedId={selectedPlayerId} onSelect={setSelectedPlayerId} />
        )}

        {selectedPlayer != null && stats != null && (
          <PlayerHero player={selectedPlayer} stats={stats} onEdit={() => setShowAvatarModal(true)} />
        )}

        {selectedPlayer != null && !hasData && (
          <ThemedText variant="muted" style={{ textAlign: 'center' }}>
            No completed drafts for {selectedPlayer.name}.
          </ThemedText>
        )}

        {hasData && (
          <>
            <StatTiles stats={stats} />

            <View style={{ gap: spacing['3'] }}>
              <ThemedText variant="caption" style={sectionTitle}>PLACEMENTS</ThemedText>
              <PlacementBars stats={stats} />
            </View>

            {Object.keys(stats.vsOpponents).length > 0 && (
              <View style={{ gap: spacing['3'] }}>
                <ThemedText variant="caption" style={sectionTitle}>HEAD TO HEAD</ThemedText>
                <HeadToHeadList vs={stats.vsOpponents} players={playerMap} />
              </View>
            )}

            {Object.keys(stats.ownColors).length > 0 && (
              <View style={{ gap: spacing['3'] }}>
                <ThemedText variant="caption" style={sectionTitle}>OWN DECK · BY COLOUR</ThemedText>
                <ColorWinRates data={stats.ownColors} />
              </View>
            )}

            {Object.keys(stats.opponentColors).length > 0 && (
              <View style={{ gap: spacing['3'] }}>
                <ThemedText variant="caption" style={sectionTitle}>VS OPPONENT DECK · BY COLOUR</ThemedText>
                <ColorWinRates data={stats.opponentColors} />
              </View>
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
                    <Ionicons name="close" size={18} color={colors.textMuted} />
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
              <View style={{ paddingHorizontal: spacing['5'], paddingTop: spacing['2'], gap: spacing['3'] }}>
                <Pressable
                  onPress={() => setArtSearchOpen(true)}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    flexDirection: 'row', alignItems: 'center', gap: spacing['3'],
                    padding: spacing['4'], borderRadius: radius.xl, borderCurve: 'continuous',
                    backgroundColor: colors.surfaceElevated, opacity: pressed ? 0.75 : 1,
                  })}
                >
                  <Ionicons name="search" size={typography.size.xl} color={colors.accent} />
                  <View style={{ flex: 1 }}>
                    <ThemedText style={{ fontWeight: typography.weight.bold }}>Search a card art</ThemedText>
                    <ThemedText variant="caption">Pick any illustration from Scryfall</ThemedText>
                  </View>
                  <Ionicons name="chevron-forward" size={typography.size.lg} color={colors.textMuted} />
                </Pressable>
                {selectedPlayer?.profile_customization?.avatar_url && (
                  <Pressable
                    onPress={() => setCropMode(true)}
                    accessibilityRole="button"
                    style={({ pressed }) => ({
                      flexDirection: 'row', alignItems: 'center', gap: spacing['3'],
                      padding: spacing['4'], borderRadius: radius.xl, borderCurve: 'continuous',
                      backgroundColor: colors.surfaceElevated, opacity: pressed ? 0.75 : 1,
                    })}
                  >
                    <Ionicons name="crop" size={typography.size.xl} color={colors.accent} />
                    <View style={{ flex: 1 }}>
                      <ThemedText style={{ fontWeight: typography.weight.bold }}>Adjust framing</ThemedText>
                      <ThemedText variant="caption">Move and zoom the current picture</ThemedText>
                    </View>
                    <Ionicons name="chevron-forward" size={typography.size.lg} color={colors.textMuted} />
                  </Pressable>
                )}
              </View>
            )}
          </Animated.View>
        </>
      )}
      <ThemePicker visible={themePickerOpen} onClose={() => setThemePickerOpen(false)} />
      <ScryfallSearchModal
        visible={artSearchOpen}
        title="Profile picture"
        subtitle={selectedPlayer?.name}
        selectedUri={selectedPlayer?.profile_customization?.avatar_url}
        onSelect={(url) => { setArtSearchOpen(false); handleSelectImage(url); }}
        onClose={() => setArtSearchOpen(false)}
      />
    </ThemedView>
  );
}
