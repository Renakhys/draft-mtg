import { Image } from 'expo-image';
import { View } from 'react-native';
import { ThemedText } from './ThemedText';

const COLORS = ['#1B72B8', '#C83020', '#167A40', '#C9A227', '#7B5EA7', '#2E8B8B'];

function colorFromName(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return COLORS[Math.abs(h) % COLORS.length];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface Props {
  name: string;
  avatarUrl?: string | null;
  cropX?: number | null;
  cropY?: number | null;
  cropScale?: number | null;
  imgW?: number | null;
  imgH?: number | null;
  size?: number;
}

export function Avatar({ name, avatarUrl, cropX, cropY, cropScale, imgW, imgH, size = 40 }: Props) {
  if (avatarUrl) {
    // Manual crop+zoom when natural image dimensions are stored
    if (cropX != null && cropY != null && imgW != null && imgH != null) {
      const s = Math.max(size / imgW, size / imgH);
      const ox = Math.max(0, imgW * s - size);
      const oy = Math.max(0, imgH * s - size);
      const sc = cropScale ?? 1;
      const scaledW = (size + ox) * sc;
      const scaledH = (size + oy) * sc;
      const eox = scaledW - size;
      const eoy = scaledH - size;
      return (
        <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
          <View
            style={{
              position: 'absolute',
              width: scaledW,
              height: scaledH,
              left: -(eox * cropX / 100),
              top: -(eoy * cropY / 100),
            }}
          >
            <Image
              source={{ uri: avatarUrl }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              transition={200}
            />
          </View>
        </View>
      );
    }

    // Fallback for existing crops saved without image dimensions
    return (
      <Image
        source={{ uri: avatarUrl }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        contentFit="cover"
        contentPosition={
          cropX != null && cropY != null
            ? { left: `${cropX}%` as `${number}%`, top: `${cropY}%` as `${number}%` }
            : undefined
        }
        transition={200}
      />
    );
  }

  const fontSize = Math.round(size * 0.36);

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colorFromName(name),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <ThemedText
        style={{ fontSize, fontWeight: '700', color: '#ffffff', lineHeight: fontSize * 1.3 }}
      >
        {initials(name)}
      </ThemedText>
    </View>
  );
}
