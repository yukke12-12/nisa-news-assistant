/**
 * キャンバス上の1要素。60fps維持のため、ジェスチャ中はreanimated shared valueのみを
 * 更新し、指を離した確定時にだけZustand（useEditor.commitTransform）へコミットする。
 * transformは正規化座標(0-1)で保持し、描画時にキャンバスサイズへ展開する。
 */
import type { ElementTransform, PageElement } from '@ehontane/shared';
import { tokens } from '@ehontane/shared';
import { memo } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { assetEmoji } from '../../data/mock/mockRepo';
import { useEditor } from '../../state/editor';

/** 要素の基準サイズ = キャンバス短辺に対する比率 */
export const BASE_SIZE_RATIO = 0.24;

interface Props {
  element: PageElement;
  canvasWidth: number;
  canvasHeight: number;
  selected: boolean;
}

function clamp01(v: number): number {
  'worklet';
  return Math.min(1, Math.max(0, v));
}

export const CanvasElement = memo(function CanvasElement({
  element,
  canvasWidth,
  canvasHeight,
  selected,
}: Props) {
  const base = Math.min(canvasWidth, canvasHeight) * BASE_SIZE_RATIO;
  const t = element.transform;

  // 正規化座標 → px。ジェスチャ中の作業値
  const x = useSharedValue(t.x);
  const y = useSharedValue(t.y);
  const scale = useSharedValue(t.scale);
  const rotation = useSharedValue(t.rotation);
  const startX = useSharedValue(t.x);
  const startY = useSharedValue(t.y);
  const startScale = useSharedValue(t.scale);
  const startRotation = useSharedValue(t.rotation);

  const commitTransform = useEditor((s) => s.commitTransform);
  const select = useEditor((s) => s.select);

  const commit = (next: ElementTransform) => {
    commitTransform(element.id, next);
  };

  const finish = () => {
    'worklet';
    runOnJS(commit)({
      x: clamp01(x.value),
      y: clamp01(y.value),
      scale: Math.min(4, Math.max(0.3, scale.value)),
      rotation: rotation.value,
      flipX: t.flipX,
    });
  };

  const tap = Gesture.Tap().onEnd(() => {
    runOnJS(select)(element.id);
  });

  const pan = Gesture.Pan()
    .onStart(() => {
      startX.value = x.value;
      startY.value = y.value;
      runOnJS(select)(element.id);
    })
    .onUpdate((e) => {
      x.value = clamp01(startX.value + e.translationX / canvasWidth);
      y.value = clamp01(startY.value + e.translationY / canvasHeight);
    })
    .onEnd(finish);

  const pinch = Gesture.Pinch()
    .onStart(() => {
      startScale.value = scale.value;
    })
    .onUpdate((e) => {
      scale.value = startScale.value * e.scale;
    })
    .onEnd(finish);

  const rotate = Gesture.Rotation()
    .onStart(() => {
      startRotation.value = rotation.value;
    })
    .onUpdate((e) => {
      rotation.value = startRotation.value + e.rotation;
    })
    .onEnd(finish);

  const gesture = Gesture.Simultaneous(pan, pinch, rotate, tap);

  const style = useAnimatedStyle(() => ({
    position: 'absolute',
    left: x.value * canvasWidth - base / 2,
    top: y.value * canvasHeight - base / 2,
    width: base,
    height: base,
    transform: [
      { scale: scale.value },
      { rotate: `${rotation.value}rad` },
      { scaleX: t.flipX ? -1 : 1 },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[style, selected && styles.selected]}>
        <Text style={[styles.emoji, { fontSize: base * 0.78 }]} accessibilityLabel="素材">
          {element.asset_id ? assetEmoji(element.asset_id) : element.content ?? '❔'}
        </Text>
      </Animated.View>
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  emoji: { textAlign: 'center' },
  selected: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: tokens.colors.primary,
    borderRadius: tokens.radius.card / 2,
  },
});
