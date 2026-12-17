import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';
import { ThemedText } from './ThemedText';

const COLS = 2;
const ART_RATIO = 0.73; // Scryfall art_crop is ~626×457
const FETCH_HEADERS = { 'User-Agent': 'DraftMTGApp/1.0', Accept: 'application/json' };
const EXAMPLES = ['Atraxa', 'Krenko', 'Sol Ring', 'Lightning Bolt'];

interface Result { url: string; name: string; artist?: string; set: string }

interface ScryfallCard {
  name: string;
  artist?: string;
  set: string;
  image_uris?: { art_crop?: string };
  card_faces?: { image_uris?: { art_crop?: string } }[];
}

type Status = 'idle' | 'loading' | 'done' | 'error';

interface Props {
  onSelect: (url: string) => void;
  /** Highlights the art currently in use. */
  selectedUri?: string;
  autoFocus?: boolean;
  /** Extra space below the grid (e.g. the keyboard or the home indicator). */
  bottomPadding?: number;
}

/**
 * Scryfall art search: a search field, name suggestions as chips, and a two-column grid of
 * art crops (name, set and artist on each). Responses that arrive out of order are ignored.
 */
export function ScryfallSearch({ onSelect, selectedUri, autoFocus, bottomPadding = 0 }: Props) {
  const { colors, spacing, radius, typography, size, onArt } = useTheme();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const lastSearch = useRef('');
  const reqId = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // autoFocus alone often doesn't raise the keyboard inside a Modal on Android: focus
  // again once the opening slide has finished
  useEffect(() => {
    if (!autoFocus) return;
    const t = setTimeout(() => { inputRef.current?.blur(); inputRef.current?.focus(); }, 600);
    return () => clearTimeout(t);
  }, [autoFocus]);

  const pad = spacing['4'];
  const gap = spacing['3'];
  const tileW = (width - pad * 2 - gap * (COLS - 1)) / COLS;

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  const runSearch = async (q: string) => {
    const id = ++reqId.current;
    lastSearch.current = q;
    setStatus('loading');
    try {
      const res = await fetch(
        `https://api.scryfall.com/cards/search?q=${encodeURIComponent(q)}&unique=art&order=name`,
        { headers: FETCH_HEADERS },
      );
      if (id !== reqId.current) return;
      // 404 = no cards matched: a normal empty result, not an error
      if (res.status === 404) { setResults([]); setStatus('done'); return; }
      if (!res.ok) throw new Error(String(res.status));
      const json = (await res.json()) as { data?: ScryfallCard[] };
      if (id !== reqId.current) return;
      setResults(
        (json.data ?? []).flatMap((c) => {
          const url = c.image_uris?.art_crop ?? c.card_faces?.[0]?.image_uris?.art_crop;
          return url ? [{ url, name: c.name, artist: c.artist, set: c.set.toUpperCase() }] : [];
        }),
      );
      setStatus('done');
    } catch {
      if (id === reqId.current) setStatus('error');
    }
  };

  const suggest = async (text: string) => {
    try {
      const res = await fetch(`https://api.scryfall.com/cards/autocomplete?q=${encodeURIComponent(text)}`, { headers: FETCH_HEADERS });
      const json = res.ok ? ((await res.json()) as { data?: string[] }) : {};
      setSuggestions((json.data ?? []).slice(0, 10));
    } catch {
      setSuggestions([]);
    }
  };

  const handleChange = (text: string) => {
    setQuery(text);
    clearTimers();
    const t = text.trim();
    if (t.length < 2) {
      reqId.current++;
      setResults([]);
      setSuggestions([]);
      setStatus('idle');
      return;
    }
    timers.current.push(setTimeout(() => suggest(t), 200));
    timers.current.push(setTimeout(() => runSearch(`name:${t}*`), 450));
  };

  const pickSuggestion = (name: string) => {
    clearTimers();
    setQuery(name);
    setSuggestions([]);
    runSearch(`!"${name}"`); // every print with a different art
  };

  const clear = () => { handleChange(''); inputRef.current?.focus(); };

  const retry = () => runSearch(lastSearch.current);

  const message = (icon: keyof typeof Ionicons.glyphMap, title: string, body?: string, withRetry = false) => (
    <View style={{ alignItems: 'center', paddingTop: spacing['12'], paddingHorizontal: spacing['8'], gap: spacing['2'] }}>
      <Ionicons name={icon} size={typography.size['4xl']} color={alpha(colors.textMuted, 0.6)} />
      <ThemedText style={{ fontWeight: typography.weight.bold, textAlign: 'center' }}>{title}</ThemedText>
      {body && <ThemedText variant="muted" style={{ textAlign: 'center', fontSize: typography.size.sm }}>{body}</ThemedText>}
      {withRetry && (
        <Pressable onPress={retry} hitSlop={8} accessibilityRole="button" style={{ marginTop: spacing['2'] }}>
          <ThemedText style={{ color: colors.accent, fontWeight: typography.weight.bold }}>Retry</ThemedText>
        </Pressable>
      )}
    </View>
  );

  // examples are partial names: search them like typed text, not as an exact card name
  const pickExample = (name: string) => {
    clearTimers();
    setQuery(name);
    setSuggestions([]);
    runSearch(`name:${name}*`);
  };

  const chip = (label: string, example = false) => (
    <Pressable
      key={label}
      onPress={() => (example ? pickExample(label) : pickSuggestion(label))}
      accessibilityRole="button"
      style={({ pressed }) => ({
        paddingHorizontal: spacing['3'],
        paddingVertical: spacing['2'],
        borderRadius: radius.full,
        backgroundColor: pressed ? colors.border : colors.surfaceElevated,
        borderWidth: size.hairline,
        borderColor: colors.border,
      })}
    >
      <ThemedText numberOfLines={1} style={{ fontSize: typography.size.sm, fontWeight: typography.weight.semibold }}>{label}</ThemedText>
    </Pressable>
  );

  const skeleton = status === 'loading' && results.length === 0;

  return (
    <View style={{ flex: 1 }}>
      {/* Search field */}
      <View
        style={{
          marginHorizontal: pad,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing['2'],
          paddingHorizontal: spacing['3'],
          backgroundColor: colors.surfaceElevated,
          borderRadius: radius.lg,
          borderCurve: 'continuous',
          borderWidth: size.hairline,
          borderColor: colors.border,
        }}
      >
        <Ionicons name="search" size={typography.size.lg} color={colors.textMuted} />
        <TextInput
          ref={inputRef}
          autoFocus={autoFocus}
          style={{ flex: 1, paddingVertical: spacing['3'], fontSize: typography.size.md, color: colors.text }}
          placeholder="Card name…"
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={handleChange}
          onSubmitEditing={() => { const t = query.trim(); if (t.length >= 2) { clearTimers(); setSuggestions([]); runSearch(`name:${t}*`); } }}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          selectionColor={colors.accent}
          accessibilityLabel="Search a card on Scryfall"
        />
        {status === 'loading' && <ActivityIndicator size="small" color={colors.accent} />}
        {query.length > 0 && (
          <Pressable onPress={clear} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={typography.size.xl} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      {/* Name suggestions (or examples before typing) */}
      <View style={{ height: spacing['12'] + spacing['1'] }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: pad, gap: spacing['2'], alignItems: 'center' }}
        >
          {query.trim().length < 2
            ? EXAMPLES.map((n) => chip(n, true))
            : suggestions.map((n) => chip(n))}
        </ScrollView>
      </View>

      <FlatList
        style={{ flex: 1 }}
        data={skeleton ? [] : results}
        keyExtractor={(item, i) => `${i}-${item.url}`}
        numColumns={COLS}
        columnWrapperStyle={{ gap }}
        contentContainerStyle={{ gap, paddingHorizontal: pad, paddingBottom: bottomPadding + spacing['4'] }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          status === 'done' && results.length > 0 ? (
            <ThemedText variant="caption" style={{ marginBottom: -spacing['1'] }}>
              {results.length} {results.length === 1 ? 'artwork' : 'artworks'}
            </ThemedText>
          ) : null
        }
        ListEmptyComponent={
          skeleton ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
              {Array.from({ length: 6 }, (_, i) => (
                <View key={i} style={{ width: tileW, height: tileW * ART_RATIO, borderRadius: radius.md, backgroundColor: colors.surfaceElevated, opacity: 1 - i * 0.12 }} />
              ))}
            </View>
          ) : status === 'error' ? (
            message('cloud-offline-outline', 'Couldn’t reach Scryfall', 'Check the connection and try again.', true)
          ) : status === 'done' ? (
            message('sad-outline', 'No cards found', `Nothing matches “${query.trim()}”. Try part of the name.`)
          ) : (
            message('images-outline', 'Find a card art', 'Type at least two letters of a card name, then pick one of its artworks.')
          )
        }
        renderItem={({ item }) => {
          const selected = item.url === selectedUri;
          return (
            <Pressable
              onPress={() => onSelect(item.url)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${item.name}, ${item.set}${item.artist ? `, art by ${item.artist}` : ''}`}
              style={({ pressed }) => ({
                width: tileW,
                height: tileW * ART_RATIO,
                borderRadius: radius.md,
                borderCurve: 'continuous',
                overflow: 'hidden',
                backgroundColor: colors.surfaceElevated,
                borderWidth: selected ? 2 : 0,
                borderColor: colors.accent,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              })}
            >
              <Image source={{ uri: item.url }} style={{ position: 'absolute', inset: 0 }} contentFit="cover" transition={150} />
              {/* caption band */}
              <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing['2'], paddingTop: spacing['4'], paddingBottom: spacing['1'], experimental_backgroundImage: `linear-gradient(to bottom, transparent, ${alpha(onArt.scrim, 0.85)})` }}>
                <Text numberOfLines={1} style={{ color: onArt.text, fontSize: typography.size.xs, fontWeight: typography.weight.bold }}>
                  {item.name}
                </Text>
                <Text numberOfLines={1} style={{ color: alpha(onArt.text, 0.7), fontSize: typography.size.xs - 1 }}>
                  {item.set}{item.artist ? ` · ${item.artist}` : ''}
                </Text>
              </View>
              {selected && (
                <View style={{ position: 'absolute', top: spacing['1'], right: spacing['1'], width: size.avatarSm - 6, height: size.avatarSm - 6, borderRadius: radius.full, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="checkmark" size={typography.size.md} color={onArt.textOnGold} />
                </View>
              )}
            </Pressable>
          );
        }}
      />
    </View>
  );
}
