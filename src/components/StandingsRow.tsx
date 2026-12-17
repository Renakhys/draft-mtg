import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { DeckColorPicker, MTG_COLORS } from './DeckColorPicker';
import type { DeckColorField } from './DeckColorPicker';
import { ThemedText } from './ThemedText';
import type { DraftDeck } from '../types/types';

const ABS_FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;

function toRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

interface Props {
  rank: number;
  name: string;
  points: number;
  record: string;
  mwp: number;
  gwp: number;
  omwp: number;
  ogwp: number;
  showTiebreakers: boolean;
  isFirst: boolean;
  deck?: DraftDeck | null;
  avatarUrl?: string | null;
  cropX?: number | null;
  cropY?: number | null;
  expanded?: boolean;
  onPress?: () => void;
  onColorToggle?: (field: DeckColorField) => void;
}

export function StandingsRow({
  rank, name, points, record,
  mwp, gwp, omwp, ogwp, showTiebreakers,
  isFirst, deck,
  avatarUrl, cropX, cropY,
  expanded = false, onPress, onColorToggle,
}: Props) {
  const { spacing, colors, radius } = useTheme();
  const surfaceT = toRgba(colors.surfaceElevated, 0);

  const cropPos = cropX != null && cropY != null
    ? { left: `${cropX}%` as `${number}%`, top: `${cropY}%` as `${number}%` }
    : undefined;

  return (
    <View
      style={{
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        backgroundColor: colors.surfaceElevated,
        // flat like every card; only the leader keeps an outline
        borderWidth: isFirst ? 1 : 0,
        borderColor: colors.accent + '40',
        overflow: 'hidden',
      }}
    >
      {/* Background art — left side only */}
      {avatarUrl && (
        <View style={{ position: 'absolute', left: 18, top: 0, bottom: 0, width: 88, overflow: 'hidden' }}>
          <Image source={{ uri: avatarUrl }} style={ABS_FILL} contentFit="cover" contentPosition={cropPos} />
          <LinearGradient
            colors={[surfaceT, surfaceT, colors.surfaceElevated] as [string, string, string]}
            locations={[0, 0.3, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={ABS_FILL}
          />
        </View>
      )}
      {isFirst && <View style={[ABS_FILL, { backgroundColor: colors.accent + '18' }]} />}

      {/* Rank sidebar — clips to parent's border radius via overflow:hidden */}
      <View
        style={{
          position: 'absolute',
          left: 0, top: 0, bottom: 0,
          width: 18,
          backgroundColor: isFirst ? colors.accent + '30' : colors.surface,
          borderRightWidth: 1,
          borderRightColor: isFirst ? colors.accent + '50' : colors.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ThemedText
          style={{
            fontSize: 9,
            fontWeight: '800',
            color: isFirst ? colors.accent : colors.textMuted,
          }}
        >
          {rank}
        </ThemedText>
      </View>

      <Pressable
        onPress={onPress}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 5,
          paddingLeft: avatarUrl ? 18 + 88 + spacing['2'] : 18 + spacing['2'],
          paddingRight: spacing['2'],
        }}
      >
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing['2'] }}>
          <ThemedText style={{ fontSize: 13, fontWeight: '600' }}>{name}</ThemedText>
          {deck && (
            <View style={{ flexDirection: 'row', gap: 3 }}>
              {MTG_COLORS.filter(({ field }) => deck[field]).map(({ field, bg }) => (
                <View key={field} style={{ width: 9, height: 9, borderRadius: 9, backgroundColor: bg }} />
              ))}
            </View>
          )}
        </View>
        <ThemedText style={{ width: 40, fontSize: 11, color: colors.textMuted, textAlign: 'center' }}>
          {record}
        </ThemedText>
        <ThemedText
          style={{
            width: 28, fontSize: 14, fontWeight: '700', textAlign: 'right',
            color: isFirst ? colors.accent : colors.text,
          }}
        >
          {points}
        </ThemedText>
      </Pressable>

      {showTiebreakers && (
        <ThemedText
          style={{
            fontSize: 9,
            color: colors.textMuted,
            textAlign: 'right',
            paddingHorizontal: spacing['2'],
            paddingBottom: expanded ? 0 : 4,
          }}
        >
          {`MW% ${pct(mwp)} · GW% ${pct(gwp)} · OMW% ${pct(omwp)} · OGW% ${pct(ogwp)}`}
        </ThemedText>
      )}

      {expanded && onColorToggle && (
        <View style={{ alignItems: 'center', paddingBottom: spacing['2'] }}>
          <DeckColorPicker deck={deck} onToggle={onColorToggle} />
        </View>
      )}
    </View>
  );
}
