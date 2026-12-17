import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { alpha } from '../lib/color';

/** Small round hint showing which half of a tracker page adds or removes. */
export function TrackerChevron({ dir }: { dir: 'up' | 'down' }) {
  const { size, radius, onArt, typography } = useTheme();
  return (
    <View
      style={{
        width: size.avatarSm,
        height: size.avatarSm,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: alpha(onArt.text, 0.08),
      }}
    >
      <Ionicons name={dir === 'up' ? 'add' : 'remove'} size={typography.size.lg} color={alpha(onArt.text, 0.55)} />
    </View>
  );
}
