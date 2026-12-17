import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';

interface Props {
  onAdd: (name: string) => Promise<boolean>;
  busy: boolean;
}

/** "New player" row: a button that turns into a name field; the new player is seated at once. */
export function NewPlayerField({ onAdd, busy }: Props) {
  const { colors, spacing, radius, typography, size } = useTheme();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');

  const submit = async () => {
    if (await onAdd(name)) { setName(''); setOpen(false); }
  };

  if (!open) {
    return (
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        style={({ pressed }) => ({
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing['2'],
          paddingVertical: spacing['3'], borderRadius: radius.xl, borderCurve: 'continuous',
          borderWidth: size.hairline, borderStyle: 'dashed', borderColor: colors.borderStrong,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Ionicons name="person-add-outline" size={typography.size.lg} color={colors.accent} />
        <ThemedText style={{ fontWeight: typography.weight.semibold }}>New player</ThemedText>
      </Pressable>
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'], paddingLeft: spacing['3'], paddingRight: spacing['1'], borderRadius: radius.xl, borderCurve: 'continuous', borderWidth: size.hairline, borderColor: colors.accent, backgroundColor: colors.surface }}>
      <Ionicons name="person-add-outline" size={typography.size.lg} color={colors.accent} />
      <TextInput
        autoFocus
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
        onBlur={() => { if (!name.trim()) setOpen(false); }}
        placeholder="Name of the new player"
        placeholderTextColor={colors.textMuted}
        returnKeyType="done"
        selectionColor={colors.accent}
        style={{ flex: 1, paddingVertical: spacing['3'], color: colors.text, fontSize: typography.size.md }}
      />
      <Pressable
        onPress={submit}
        disabled={!name.trim() || busy}
        accessibilityRole="button"
        accessibilityLabel="Add player"
        style={({ pressed }) => ({ width: size.avatarMd + 4, height: size.avatarMd + 4, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: name.trim() ? colors.accent : colors.surfaceElevated, opacity: pressed ? 0.7 : 1 })}
      >
        {busy ? <ActivityIndicator size="small" color={colors.textInverse} /> : <Ionicons name="arrow-forward" size={typography.size.lg} color={name.trim() ? colors.textInverse : colors.textMuted} />}
      </Pressable>
    </View>
  );
}
