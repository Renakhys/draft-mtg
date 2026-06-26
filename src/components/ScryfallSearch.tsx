import { Image } from 'expo-image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, Keyboard, Pressable, TextInput, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COLS = 3;
const GAP = 3;
const FETCH_HEADERS = {
  'User-Agent': 'DraftMTGApp/1.0',
  Accept: 'application/json',
};

interface Props {
  onSelect: (url: string) => void;
  bottomPadding?: number;
}

export function ScryfallSearch({ onSelect, bottomPadding = 0 }: Props) {
  const { colors, spacing, radius } = useTheme();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [results, setResults] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const autocompleteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidHide', () => {
      inputRef.current?.blur();
      setSuggestions([]);
    });
    return () => sub.remove();
  }, []);

  const H_PAD = spacing['4'];
  const tileSize = (SCREEN_WIDTH - H_PAD * 2 - GAP * (COLS - 1)) / COLS;

  const runSearch = useCallback(async (q: string) => {
    setLoading(true);
    setSuggestions([]);
    try {
      const res = await fetch(
        `https://api.scryfall.com/cards/search?q=${encodeURIComponent(q)}&unique=art&order=name`,
        { headers: FETCH_HEADERS },
      );
      if (!res.ok) { setResults([]); return; }
      const json = await res.json() as {
        data?: Array<{
          image_uris?: { art_crop?: string };
          card_faces?: Array<{ image_uris?: { art_crop?: string } }>;
        }>;
      };
      setResults(
        (json.data ?? [])
          .map((c) => c.image_uris?.art_crop ?? c.card_faces?.[0]?.image_uris?.art_crop)
          .filter((u): u is string => !!u),
      );
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (text: string) => {
    setQuery(text);
    if (autocompleteTimer.current) clearTimeout(autocompleteTimer.current);
    if (searchTimer.current) clearTimeout(searchTimer.current);

    if (text.trim().length < 2) {
      setResults([]);
      setSuggestions([]);
      setLoading(false);
      return;
    }

    // Autocomplete veloce (200ms)
    autocompleteTimer.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://api.scryfall.com/cards/autocomplete?q=${encodeURIComponent(text.trim())}`,
          { headers: FETCH_HEADERS },
        );
        if (!res.ok) { setSuggestions([]); return; }
        const json = await res.json() as { data?: string[] };
        setSuggestions(json.data ?? []);
      } catch {
        setSuggestions([]);
      }
    }, 200);

    // Ricerca immagini (450ms)
    setLoading(true);
    searchTimer.current = setTimeout(() => {
      runSearch(`name:${text.trim()}*`);
    }, 450);
  };

  const handleSelectSuggestion = (name: string) => {
    setQuery(name);
    if (autocompleteTimer.current) clearTimeout(autocompleteTimer.current);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    // Ricerca esatta per nome selezionato (tutte le stampe/varianti con arte diversa)
    runSearch(`!"${name}"`);
  };

  return (
    <>
      {/* Search box */}
      <View
        style={{
          marginHorizontal: H_PAD,
          marginBottom: suggestions.length > 0 ? 0 : spacing['3'],
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.surfaceElevated,
          borderRadius: suggestions.length > 0 ? radius.lg : radius.lg,
          borderBottomLeftRadius: suggestions.length > 0 ? 0 : radius.lg,
          borderBottomRightRadius: suggestions.length > 0 ? 0 : radius.lg,
          borderWidth: 1,
          borderBottomWidth: suggestions.length > 0 ? 0 : 1,
          borderColor: colors.border,
          paddingHorizontal: spacing['3'],
          gap: spacing['2'],
        }}
      >
        <TextInput
          ref={inputRef}
          style={{
            flex: 1,
            paddingVertical: spacing['3'],
            fontSize: 14,
            color: colors.text,
          }}
          placeholder="Cerca un'illustrazione MTG…"
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={handleChange}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          selectionColor={colors.primary}
        />
        {loading && <ActivityIndicator size="small" color={colors.primary} />}
      </View>

      {/* Autocomplete suggestions */}
      {suggestions.length > 0 && (
        <View
          style={{
            marginHorizontal: H_PAD,
            marginBottom: spacing['3'],
            backgroundColor: colors.surfaceElevated,
            borderWidth: 1,
            borderTopWidth: 0,
            borderColor: colors.border,
            borderBottomLeftRadius: radius.lg,
            borderBottomRightRadius: radius.lg,
            overflow: 'hidden',
          }}
        >
          {suggestions.slice(0, 8).map((name, i) => (
            <Pressable
              key={name}
              onPress={() => handleSelectSuggestion(name)}
              style={({ pressed }) => ({
                paddingHorizontal: spacing['3'],
                paddingVertical: spacing['2'] + 2,
                backgroundColor: pressed ? colors.border : 'transparent',
                borderTopWidth: i > 0 ? 1 : 0,
                borderTopColor: colors.border,
              })}
            >
              <ThemedText style={{ fontSize: 13 }}>{name}</ThemedText>
            </Pressable>
          ))}
        </View>
      )}

      {/* Griglia risultati */}
      <FlatList
        style={{ flex: 1 }}
        data={results}
        keyExtractor={(url) => url}
        numColumns={COLS}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={{ gap: GAP, paddingHorizontal: H_PAD, paddingBottom: bottomPadding }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          !loading && query.trim().length >= 2 ? (
            <ThemedText variant="muted" style={{ textAlign: 'center', marginTop: spacing['6'] }}>
              Nessun risultato
            </ThemedText>
          ) : null
        }
        renderItem={({ item: url }) => (
          <Pressable
            onPress={() => onSelect(url)}
            style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}
          >
            <Image
              source={{ uri: url }}
              style={{ width: tileSize, height: tileSize * 0.72, borderRadius: radius.sm }}
              contentFit="cover"
              transition={150}
            />
          </Pressable>
        )}
      />
    </>
  );
}
