import { useMutation, useQuery } from 'convex/react';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../convex/_generated/api';
import { Avatar } from './Avatar';
import { SectionCard } from './SectionCard';
import { ThemedCheckbox } from './ThemedCheckbox';
import { ThemedInput } from './ThemedInput';
import { ThemedPressable } from './ThemedPressable';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';
import { useTheme } from '../hooks/useTheme';
import type { Player } from '../types/types';

const MIN_PLAYERS = 6;
const H_PAD = 6 as const;
const ABS_FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;

function toRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function NewDraftView() {
  const { spacing, colors, radius } = useTheme();
  const surfaceT = toRgba(colors.surface, 0);
  const insets = useSafeAreaInsets();

  const players = useQuery(api.players.list) ?? [];
  const drafts = useQuery(api.drafts.list) ?? [];
  const addPlayerMutation = useMutation(api.players.add);
  const createDraftMutation = useMutation(api.drafts.create);

  const [draftName, setDraftName] = useState('');
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [randomize, setRandomize] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [playerLoading, setPlayerLoading] = useState(false);
  const [draftLoading, setDraftLoading] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    // useQuery is reactive — no explicit fetch needed
    await new Promise((r) => setTimeout(r, 500));
    setRefreshing(false);
  };

  const participants = participantIds
    .map((id) => players.find((p) => p.id === id))
    .filter(Boolean) as Player[];

  const availablePlayers = players.filter((p) => !participantIds.includes(p.id));
  const enoughPlayers = participantIds.length >= MIN_PLAYERS;
  const canCreateDraft = enoughPlayers && draftName.trim().length > 0;
  const remaining = Math.max(0, MIN_PLAYERS - participantIds.length);
  const progress = Math.min(1, participantIds.length / MIN_PLAYERS);

  const handleAddParticipant = (id: string) =>
    setParticipantIds((ids) => [...ids, id]);

  const handleRemoveParticipant = (id: string) =>
    setParticipantIds((ids) => ids.filter((x) => x !== id));

  const handleAddPlayer = async () => {
    const name = newPlayerName.trim();
    if (!name) return;
    setPlayerLoading(true);
    try {
      const newPlayer = await addPlayerMutation({ name });
      setNewPlayerName('');
      if (newPlayer) setParticipantIds((ids) => [...ids, newPlayer.id]);
    } finally {
      setPlayerLoading(false);
    }
  };

  const handleCreateDraft = async () => {
    if (!canCreateDraft) return;
    const ids = randomize
      ? [...participantIds].sort(() => Math.random() - 0.5)
      : participantIds;
    setDraftLoading(true);
    try {
      await createDraftMutation({ name: draftName.trim(), playerIds: ids as any });
      setDraftName('');
      setParticipantIds([]);
      setRandomize(true);
    } finally {
      setDraftLoading(false);
    }
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: spacing[H_PAD],
            paddingTop: spacing['4'] + insets.top,
            paddingBottom: spacing['6'],
            gap: spacing['5'],
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
          }
        >
          {/* ── Header: title + inline name + progress ── */}
          <View style={{ gap: spacing['4'] }}>
            <ThemedText variant="title">New Draft</ThemedText>

            {/* Name input — underline style */}
            <View style={{ gap: spacing['1'] }}>
              <ThemedText variant="label">NAME</ThemedText>
              <TextInput
                style={{
                  fontSize: 20,
                  fontWeight: '700',
                  color: draftName ? colors.text : colors.borderStrong,
                  borderBottomWidth: 2,
                  borderBottomColor: draftName ? colors.primary : colors.border,
                  paddingBottom: spacing['2'],
                  paddingTop: spacing['1'],
                  paddingHorizontal: 0,
                }}
                placeholder={`Draft #${drafts.length + 1}`}
                placeholderTextColor={colors.borderStrong}
                value={draftName}
                onChangeText={setDraftName}
                returnKeyType="done"
                selectionColor={colors.primary}
              />
            </View>

            {/* Progress bar */}
            <View style={{ gap: spacing['1'] }}>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' }}>
                <View
                  style={{
                    width: `${progress * 100}%`,
                    height: '100%',
                    borderRadius: 2,
                    backgroundColor: enoughPlayers ? colors.success : colors.primary,
                  }}
                />
              </View>
              <ThemedText
                style={{
                  fontSize: 12,
                  fontWeight: enoughPlayers ? '600' : '400',
                  color: enoughPlayers ? colors.success : colors.textMuted,
                }}
              >
                {enoughPlayers
                  ? `✓  ${participantIds.length} player${participantIds.length === 1 ? '' : 's'}`
                  : `${participantIds.length} / ${MIN_PLAYERS} minimum`}
              </ThemedText>
            </View>
          </View>

          {/* ── Participants ── */}
          <SectionCard
            title="PARTICIPANTS"
            badge={participantIds.length > 0 ? `${participantIds.length}` : undefined}
          >
            {participants.length === 0 ? (
              <ThemedText variant="muted">Add players from the list below</ThemedText>
            ) : (
              <View style={{ gap: spacing['1'] + 2 }}>
                {participants.map((player) => (
                  <View
                    key={player.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: spacing['2'] + 2,
                      paddingHorizontal: spacing['3'],
                      borderRadius: radius.md,
                      borderWidth: 1,
                      borderColor: colors.primary + '25',
                      backgroundColor: colors.surface,
                      overflow: 'hidden',
                      gap: spacing['3'],
                    }}
                  >
                    {(() => {
                      const url = player.profile_customization?.avatar_url;
                      if (!url) return null;
                      const cx = player.profile_customization?.crop_x;
                      const cy = player.profile_customization?.crop_y;
                      const pos = cx != null && cy != null
                        ? { left: `${cx}%` as `${number}%`, top: `${cy}%` as `${number}%` }
                        : undefined;
                      return (
                        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 88, overflow: 'hidden' }}>
                          <Image source={{ uri: url }} style={ABS_FILL} contentFit="cover" contentPosition={pos} />
                          <LinearGradient
                            colors={[surfaceT, surfaceT, colors.surface]}
                            locations={[0, 0.3, 1]}
                            start={{ x: 0, y: 0.5 }}
                            end={{ x: 1, y: 0.5 }}
                            style={ABS_FILL}
                          />
                        </View>
                      );
                    })()}
                    <ThemedText style={{ flex: 1, fontSize: 14, fontWeight: '600', marginLeft: player.profile_customization?.avatar_url ? 88 - spacing['3'] : 0 }}>
                      {player.name}
                    </ThemedText>
                    <Pressable
                      onPress={() => handleRemoveParticipant(player.id)}
                      hitSlop={10}
                      style={({ pressed }) => ({ opacity: pressed ? 0.4 : 1, padding: 4 })}
                    >
                      <Ionicons name="close" size={16} color={colors.textMuted} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </SectionCard>

          {/* ── Available players — chip grid ── */}
          {availablePlayers.length > 0 && (
            <SectionCard title="AVAILABLE PLAYERS" badge={`${availablePlayers.length}`}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'] }}>
                {availablePlayers.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => handleAddParticipant(p.id)}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingLeft: spacing['1'],
                      paddingRight: spacing['3'],
                      paddingVertical: spacing['1'],
                      borderRadius: radius.full,
                      backgroundColor: pressed ? colors.primary + '15' : colors.surfaceElevated,
                      borderWidth: 1,
                      borderColor: pressed ? colors.primary + '50' : colors.border,
                      gap: spacing['2'],
                    })}
                  >
                    <Avatar
                      name={p.name}
                      avatarUrl={p.profile_customization?.avatar_url}
                      cropX={p.profile_customization?.crop_x}
                      cropY={p.profile_customization?.crop_y}
                      cropScale={p.profile_customization?.crop_scale}
                      imgW={p.profile_customization?.img_w}
                      imgH={p.profile_customization?.img_h}
                      size={22}
                    />
                    <ThemedText style={{ fontSize: 13, fontWeight: '500' }}>{p.name}</ThemedText>
                    <ThemedText
                      style={{ fontSize: 15, color: colors.primary, fontWeight: '700', lineHeight: 18 }}
                    >
                      +
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
            </SectionCard>
          )}

          {/* ── New player ── */}
          <SectionCard title="NEW PLAYER">
            <View style={{ flexDirection: 'row', gap: spacing['2'], alignItems: 'flex-end' }}>
              <ThemedInput
                placeholder="Player name"
                value={newPlayerName}
                onChangeText={setNewPlayerName}
                returnKeyType="done"
                onSubmitEditing={handleAddPlayer}
                containerStyle={{ flex: 1 }}
              />
              <ThemedPressable
                label="Add"
                onPress={handleAddPlayer}
                disabled={!newPlayerName.trim() || playerLoading}
                loading={playerLoading}
              />
            </View>
          </SectionCard>
        </ScrollView>

        {/* ── Bottom bar: randomize + CTA ── */}
        <View
          style={{
            paddingHorizontal: spacing[H_PAD],
            paddingTop: spacing['4'],
            paddingBottom: spacing['6'] + insets.bottom,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.background,
            gap: spacing['3'],
          }}
        >
          <ThemedCheckbox
            label="Randomize seat order"
            description="Deselect to keep the manually chosen order"
            value={randomize}
            onChange={setRandomize}
          />
          <ThemedPressable
            label={
              !draftName.trim()
                ? 'Enter a name for the draft'
                : !enoughPlayers
                  ? `Need ${remaining} more player${remaining === 1 ? '' : 's'}`
                  : 'Create Draft'
            }
            onPress={handleCreateDraft}
            disabled={!canCreateDraft || draftLoading}
            loading={draftLoading}
          />
        </View>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}
