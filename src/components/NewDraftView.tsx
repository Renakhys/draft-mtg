import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DRAFT_ROUNDS, MIN_PLAYERS, useNewDraft } from '../hooks/useNewDraft';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { avatarProps } from '../lib/player';
import type { Player } from '../types/types';
import { Avatar } from './Avatar';
import { DraftNameField } from './DraftNameField';
import { DraftStartBar } from './DraftStartBar';
import { NewPlayerField } from './NewPlayerField';
import { PlayerArt } from './PlayerArt';
import { ThemedText } from './ThemedText';
import { ThemedView } from './ThemedView';

const SEAT_COLS = 4;
const HERO_H = 168;
const HERO_H_EMPTY = 96; // no art to show yet: just room for the title
const BENCH_SEARCH_FROM = 9; // show the bench search when it has more players than this

/**
 * New draft: a hero made of the seated players' art, the seats as a row of cards, and
 * everyone else on a searchable bench. With random pairings off, the seats are grouped
 * into the first-round matches they will produce (1 vs 2, 3 vs 4… odd one out gets the bye).
 */
export function NewDraftView() {
  const { colors, spacing, radius, typography, size, onArt } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const form = useNewDraft();
  const [filter, setFilter] = useState('');
  const pad = spacing['5'];

  const heroArt = form.seats.filter((p) => p.profile_customization?.avatar_url).slice(0, 8);
  const benchAll = form.players.filter((p) => !form.isSelected(p.id));
  const bench = benchAll.filter((p) => p.name.toLowerCase().includes(filter.trim().toLowerCase()));
  const benchW = (width - pad * 2 - spacing['2']) / 2;

  // seat slots, padded with empty ones up to the minimum
  const slots: (Player | undefined)[] = Array.from({ length: Math.max(MIN_PLAYERS, form.count) }, (_, i) => form.seats[i]);
  const pairs = Array.from({ length: Math.ceil(slots.length / 2) }, (_, i) => slots.slice(i * 2, i * 2 + 2));
  const seatW = (width - pad * 2 - spacing['2'] * (SEAT_COLS - 1)) / SEAT_COLS;

  /** Random pairings: an art card per seated player (no numbers: the order doesn't matter). */
  const seatCard = (p: Player | undefined, i: number) => {
    if (!p) {
      return (
        <View key={`empty-${i}`} style={{ width: seatW, height: seatW * 1.2, borderRadius: radius.lg, borderCurve: 'continuous', borderWidth: size.hairline, borderStyle: 'dashed', borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center', gap: spacing['1'] }}>
          <Ionicons name="person-outline" size={typography.size.xl} color={colors.borderStrong} />
          <ThemedText style={{ fontSize: typography.size.xs, color: colors.textMuted }}>empty</ThemedText>
        </View>
      );
    }
    const hasArt = !!p.profile_customization?.avatar_url;
    return (
      <Animated.View key={p.id} entering={FadeIn} layout={LinearTransition}>
        <Pressable
          onPress={() => form.toggle(p.id)}
          accessibilityRole="button"
          accessibilityLabel={`${p.name}. Tap to remove`}
          style={({ pressed }) => ({ width: seatW, height: seatW * 1.2, borderRadius: radius.lg, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: alpha(colors.accent, 0.6), opacity: pressed ? 0.75 : 1 })}
        >
          <PlayerArt player={p} fade="toBottom" fadeTo={colors.surface} />
          {!hasArt && <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: spacing['4'] }}><Avatar {...avatarProps(p)} size={size.avatarMd + 4} /></View>}
          <View style={{ position: 'absolute', top: spacing['1'], right: spacing['1'], width: size.avatarSm - 8, height: size.avatarSm - 8, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(onArt.scrim, 0.5) }}>
            <Ionicons name="close" size={typography.size.sm} color={onArt.text} />
          </View>
          <ThemedText numberOfLines={1} style={{ position: 'absolute', left: spacing['2'], right: spacing['2'], bottom: spacing['2'], fontSize: typography.size.sm, fontWeight: typography.weight.bold }}>{p.name}</ThemedText>
        </Pressable>
      </Animated.View>
    );
  };

  /** Pairings as seated: one half of a first-round match row. */
  const half = (p: Player | undefined, seat: number, side: 'left' | 'right') => (
    <Pressable
      onPress={p ? () => form.toggle(p.id) : undefined}
      disabled={!p}
      accessibilityRole={p ? 'button' : undefined}
      accessibilityLabel={p ? `Seat ${seat}: ${p.name}. Tap to remove` : `Seat ${seat}, empty`}
      style={({ pressed }) => ({ flex: 1, height: size.avatarLg, flexDirection: side === 'left' ? 'row' : 'row-reverse', alignItems: 'center', gap: spacing['2'], paddingHorizontal: spacing['3'], opacity: pressed ? 0.7 : 1 })}
    >
      {p && (
        <View style={{ position: 'absolute', top: 0, bottom: 0, width: '70%', [side]: 0 }}>
          <PlayerArt player={p} fade={side === 'left' ? 'toRight' : 'toLeft'} dim={0.15} />
        </View>
      )}
      <ThemedText numberOfLines={1} style={{ flexShrink: 1, textAlign: side, fontWeight: typography.weight.bold, color: p ? colors.text : colors.textMuted, textShadowColor: p ? alpha(colors.background, 0.8) : undefined, textShadowRadius: p ? 4 : 0 }}>
        {p ? p.name : 'Empty seat'}
      </ThemedText>
    </Pressable>
  );

  return (
    <ThemedView style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: spacing['6'], gap: spacing['5'] }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Hero: slices of the seated players' art */}
          <Animated.View layout={LinearTransition} style={{ height: (heroArt.length > 0 ? HERO_H : HERO_H_EMPTY) + insets.top, backgroundColor: heroArt.length > 0 ? colors.surface : colors.background, overflow: 'hidden' }}>
            <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
              {heroArt.map((p) => (
                <Animated.View key={p.id} entering={FadeIn} exiting={FadeOut} layout={LinearTransition} style={{ flex: 1 }}>
                  <Image source={{ uri: p.profile_customization?.avatar_url }} style={StyleSheet.absoluteFill} contentFit="cover" />
                </Animated.View>
              ))}
            </View>
            <LinearGradient colors={[alpha(colors.background, 0.35), alpha(colors.background, 0.6), colors.background]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
            <View style={{ position: 'absolute', left: pad, right: pad, bottom: spacing['3'], gap: spacing['1'] }}>
              <ThemedText style={{ fontSize: typography.size.xs, fontWeight: typography.weight.bold, letterSpacing: 1.2, color: colors.accent }}>
                NEW DRAFT · {DRAFT_ROUNDS} ROUNDS · SWISS
              </ThemedText>
              <DraftNameField value={form.name} onChange={form.setName} placeholder={form.defaultName} />
            </View>
          </Animated.View>

          {/* Seats */}
          <View style={{ gap: spacing['2'] }}>
            <View style={{ paddingHorizontal: pad, gap: 2 }}>
              <ThemedText variant="label">{form.randomize ? 'PLAYERS' : 'FIRST ROUND'}</ThemedText>
              <ThemedText variant="caption">
                {form.randomize
                  ? 'Pairings are drawn at random when the draft starts.'
                  : 'Matches follow the order you seat players in. Tap a player to free the seat.'}
              </ThemedText>
            </View>
            {form.randomize ? (
              <View style={{ paddingHorizontal: pad, flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'] }}>
                {slots.map((p, i) => seatCard(p, i))}
              </View>
            ) : (
              <View style={{ paddingHorizontal: pad, gap: spacing['2'] }}>
                {pairs.map((pair, mi) => (
                  <Animated.View key={mi} layout={LinearTransition} style={{ flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.border }}>
                    {half(pair[0], mi * 2 + 1, 'left')}
                    <ThemedText style={{ width: spacing['8'], textAlign: 'center', fontSize: typography.size.xs, fontWeight: typography.weight.extrabold, color: colors.textMuted }}>
                      {pair.length === 2 ? 'VS' : 'BYE'}
                    </ThemedText>
                    {pair.length === 2 ? half(pair[1], mi * 2 + 2, 'right') : <View style={{ flex: 1 }} />}
                  </Animated.View>
                ))}
              </View>
            )}
          </View>

          {/* Bench */}
          <View style={{ paddingHorizontal: pad, gap: spacing['2'] }}>
            <ThemedText variant="label">BENCH · {benchAll.length}</ThemedText>
            {benchAll.length > BENCH_SEARCH_FROM && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'], paddingHorizontal: spacing['3'], borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: size.hairline, borderColor: colors.border }}>
                <Ionicons name="search" size={typography.size.md} color={colors.textMuted} />
                <TextInput value={filter} onChangeText={setFilter} placeholder="Find a player" placeholderTextColor={colors.textMuted} selectionColor={colors.accent} accessibilityLabel="Find a player" style={{ flex: 1, paddingVertical: spacing['2'], color: colors.text, fontSize: typography.size.md }} />
              </View>
            )}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'] }}>
              {bench.map((p) => (
                <Animated.View key={p.id} entering={FadeIn} exiting={FadeOut} layout={LinearTransition}>
                  <Pressable
                    onPress={() => form.toggle(p.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Seat ${p.name}`}
                    style={({ pressed }) => ({ width: benchW, flexDirection: 'row', alignItems: 'center', gap: spacing['2'], padding: spacing['1'], paddingRight: spacing['3'], borderRadius: radius.full, backgroundColor: pressed ? alpha(colors.accent, 0.15) : colors.surface, borderWidth: size.hairline, borderColor: colors.border })}
                  >
                    <Avatar {...avatarProps(p)} size={size.avatarMd} />
                    <ThemedText numberOfLines={1} style={{ flex: 1, fontWeight: typography.weight.semibold }}>{p.name}</ThemedText>
                    <Ionicons name="add-circle" size={typography.size.xl} color={colors.accent} />
                  </Pressable>
                </Animated.View>
              ))}
            </View>
            {benchAll.length === 0 && form.players.length > 0 && (
              <ThemedText variant="caption">Everyone is seated.</ThemedText>
            )}
            <NewPlayerField onAdd={form.addPlayer} busy={form.adding} />
          </View>
        </ScrollView>
        <DraftStartBar form={form} onStart={form.create} />
      </KeyboardAvoidingView>
    </ThemedView>
  );
}
