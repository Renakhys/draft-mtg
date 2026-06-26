import { Image, type ImageLoadEventData } from 'expo-image';
import { useCallback, useRef } from 'react';
import { Dimensions, Pressable, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useTheme } from '../hooks/useTheme';
import { ThemedPressable } from './ThemedPressable';
import { ThemedText } from './ThemedText';

const CIRCLE_D = Math.min(Dimensions.get('window').width - 64, 260);

interface Props {
  imageUrl: string;
  initialCropX?: number;
  initialCropY?: number;
  onConfirm: (cropX: number, cropY: number, cropScale: number, imgW: number, imgH: number) => void;
  onCancel: () => void;
  bottomPadding?: number;
}

export function AvatarCropPicker({
  imageUrl,
  initialCropX = 50,
  initialCropY = 50,
  onConfirm,
  onCancel,
  bottomPadding = 0,
}: Props) {
  const { colors, spacing } = useTheme();

  // Natural image dimensions captured on load — used in onConfirm to store in DB
  const imgDimsRef = useRef<{ w: number; h: number } | null>(null);

  // Overflow beyond CIRCLE_D after cover-scaling (updated on image load)
  const overflowX = useSharedValue(0);
  const overflowY = useSharedValue(0);

  // Crop position as percentages 0-100 (same as CSS object-position)
  const cropX = useSharedValue(initialCropX);
  const cropY = useSharedValue(initialCropY);
  const startX = useSharedValue(initialCropX);
  const startY = useSharedValue(initialCropY);

  // Pinch zoom — range [1, 4]. Zoom is for navigation only; cropX/cropY are saved at confirm.
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);

  const handleLoad = useCallback((e: ImageLoadEventData) => {
    const { width: W_i, height: H_i } = e.source;
    if (!W_i || !H_i) return;
    imgDimsRef.current = { w: W_i, h: H_i };
    const s = Math.max(CIRCLE_D / W_i, CIRCLE_D / H_i);
    overflowX.value = Math.max(0, W_i * s - CIRCLE_D);
    overflowY.value = Math.max(0, H_i * s - CIRCLE_D);
  }, []);

  const panGesture = Gesture.Pan()
    .onStart(() => {
      startX.value = cropX.value;
      startY.value = cropY.value;
    })
    .onUpdate((e) => {
      const ox = overflowX.value;
      const oy = overflowY.value;
      const s = scale.value;
      // Effective overflow grows with zoom
      const eox = (CIRCLE_D + ox) * s - CIRCLE_D;
      const eoy = (CIRCLE_D + oy) * s - CIRCLE_D;
      cropX.value = eox > 0
        ? Math.min(100, Math.max(0, startX.value - (e.translationX / eox) * 100))
        : 50;
      cropY.value = eoy > 0
        ? Math.min(100, Math.max(0, startY.value - (e.translationY / eoy) * 100))
        : 50;
    });

  const pinchGesture = Gesture.Pinch()
    .onStart(() => {
      startScale.value = scale.value;
    })
    .onUpdate((e) => {
      scale.value = Math.min(4, Math.max(1, startScale.value * e.scale));
    });

  const combinedGesture = Gesture.Simultaneous(panGesture, pinchGesture);

  // Animated.View fills CIRCLE_D × CIRCLE_D but scaled and positioned by crop.
  const imageWrapStyle = useAnimatedStyle(() => {
    const s = scale.value;
    const ox = overflowX.value;
    const oy = overflowY.value;
    const scaledW = (CIRCLE_D + ox) * s;
    const scaledH = (CIRCLE_D + oy) * s;
    const eox = scaledW - CIRCLE_D;
    const eoy = scaledH - CIRCLE_D;
    return {
      position: 'absolute',
      width: scaledW,
      height: scaledH,
      left: -(eox * cropX.value / 100),
      top: -(eoy * cropY.value / 100),
    };
  });

  const handleConfirm = useCallback(() => {
    const dims = imgDimsRef.current;
    onConfirm(cropX.value, cropY.value, scale.value, dims?.w ?? 0, dims?.h ?? 0);
  }, [onConfirm]);

  return (
    <View style={{ flex: 1, paddingHorizontal: spacing['5'], paddingBottom: bottomPadding }}>
      {/* Back */}
      <Pressable
        onPress={onCancel}
        hitSlop={12}
        style={({ pressed }) => ({
          opacity: pressed ? 0.5 : 1,
          alignSelf: 'flex-start',
          paddingVertical: spacing['2'],
          marginBottom: spacing['3'],
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing['1'],
        })}
      >
        <ThemedText style={{ fontSize: 14, color: colors.primary }}>← Cerca immagine</ThemedText>
      </Pressable>

      {/* Crop preview */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing['4'] }}>
        <GestureDetector gesture={combinedGesture}>
          <View
            style={{
              width: CIRCLE_D,
              height: CIRCLE_D,
              borderRadius: CIRCLE_D / 2,
              overflow: 'hidden',
              borderWidth: 2.5,
              borderColor: colors.accent,
            }}
          >
            <Animated.View style={imageWrapStyle}>
              <Image
                source={{ uri: imageUrl }}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
                onLoad={handleLoad}
              />
            </Animated.View>
          </View>
        </GestureDetector>

        <ThemedText variant="muted" style={{ textAlign: 'center', fontSize: 13 }}>
          Pizzica per ingrandire · Trascina per inquadrare
        </ThemedText>
      </View>

      {/* Confirm */}
      <View style={{ paddingTop: spacing['4'] }}>
        <ThemedPressable label="Conferma inquadratura" onPress={handleConfirm} />
      </View>
    </View>
  );
}
