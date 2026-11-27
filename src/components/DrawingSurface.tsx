import { Canvas, Circle, Path } from '@shopify/react-native-skia';
import { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { drawingPoint, strokePath, strokeWidth } from './DrawingSurface.types';
import type { DrawingStroke, DrawingSurfaceProps } from './DrawingSurface.types';

interface StrokeProps {
  stroke: DrawingStroke;
  width: number;
  height: number;
}

const Ink = memo(function Ink({ stroke, width, height }: StrokeProps) {
  const [first] = stroke.points;
  if (!first) return null;

  const thickness = strokeWidth(stroke, Math.min(width, height));
  if (stroke.points.length === 1) {
    return <Circle cx={first.x * width} cy={first.y * height} r={thickness / 2} color={stroke.color} />;
  }
  return (
    <Path
      path={strokePath(stroke, width, height)}
      color={stroke.color}
      style="stroke"
      strokeWidth={thickness}
      strokeCap="round"
      strokeJoin="round"
    />
  );
});

export function DrawingSurface({ strokes, interactive, onStart, onMove, onEnd }: DrawingSurfaceProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const gesture = usePanGesture({
    enabled: interactive,
    runOnJS: true,
    minDistance: 1,
    maxPointers: 1,
    onBegin: ({ x, y }) => onStart(drawingPoint(x, y, size.width, size.height)),
    onUpdate: ({ x, y }) => onMove(drawingPoint(x, y, size.width, size.height)),
    onFinalize: onEnd,
  });

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible
        accessibilityLabel={interactive ? 'Área de desenho' : 'Desenho da rodada'}
        accessibilityRole={interactive ? undefined : 'image'}
        collapsable={false}
        onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
        style={styles.surface}
      >
        {size.width > 0 && size.height > 0 && (
          <Canvas pointerEvents="none" style={StyleSheet.absoluteFill}>
            {strokes.map((stroke, index) => <Ink key={index} stroke={stroke} {...size} />)}
          </Canvas>
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ surface: { flex: 1 } });
