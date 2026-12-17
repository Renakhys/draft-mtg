import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { ThemedText } from './ThemedText';

interface Props {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  /** Colour of the text, e.g. white over art. */
  color?: string;
}

/** The draft's name as a big editable title; empty means the placeholder name is used. */
export function DraftNameField({ value, onChange, placeholder, color }: Props) {
  const { colors, spacing, typography } = useTheme();
  const [focused, setFocused] = useState(false);
  const c = color ?? colors.text;
  return (
    <View style={{ gap: spacing['1'] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          // the default name reads as the real title, not as a faded hint
          placeholderTextColor={c}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          returnKeyType="done"
          selectionColor={colors.accent}
          accessibilityLabel="Draft name"
          style={{ flex: 1, padding: 0, color: c, fontSize: typography.size['3xl'], fontWeight: typography.weight.extrabold, letterSpacing: -0.5 }}
        />
        {!focused && <Ionicons name="pencil" size={typography.size.lg} color={colors.textMuted} />}
      </View>
      {focused && !value && (
        <ThemedText variant="caption">Leave it empty to use “{placeholder}”</ThemedText>
      )}
    </View>
  );
}
