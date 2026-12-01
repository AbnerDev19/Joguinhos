import { Eraser, Pencil, Redo2, Trash2, Undo2 } from 'lucide-react-native';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Drawing } from '../games/core';
import { colors, fonts } from '../theme';
import { DrawingSurface } from './DrawingSurface';
import { drawingAspect, drawingPaper } from './DrawingSurface.types';
import type { DrawingPoint, DrawingStroke } from './DrawingSurface.types';

const ink = [
  { name: 'Grafite', color: '#263631' },
  { name: 'Coral', color: '#C14936' },
  { name: 'Âmbar', color: '#D98B13' },
  { name: 'Verde', color: '#137D68' },
  { name: 'Azul', color: '#1D70A2' },
] as const;

const thicknesses = [
  { label: 'Fina', value: 0.009, dot: 4 },
  { label: 'Média', value: 0.02, dot: 8 },
  { label: 'Grossa', value: 0.037, dot: 12 },
] as const;

const empty: Drawing = { strokes: [] };
const maxStrokes = 450;
const maxPoints = 25_000;
const maxPointsPerStroke = 2_000;

interface Timeline {
  source: Drawing | undefined;
  current: Drawing;
  past: Drawing[];
  future: Drawing[];
}

function timelineFor(source: Drawing | undefined): Timeline {
  return { source, current: source ?? empty, past: [], future: [] };
}

interface ToolProps {
  label: string;
  children: ReactNode;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
}

function Tool({ label, children, onPress, disabled = false, selected }: ToolProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tool,
        selected && styles.selectedTool,
        pressed && styles.pressedTool,
        disabled && styles.disabledTool,
      ]}
    >
      {children}
    </Pressable>
  );
}

interface DrawingBoardProps {
  drawing?: Drawing;
  onChange?: (drawing: Drawing) => void;
  readOnly?: boolean;
}

export function DrawingBoard({ drawing, onChange, readOnly = false }: DrawingBoardProps) {
  const [color, setColor] = useState<string>(ink[0].color);
  const [width, setWidth] = useState<number>(thicknesses[0].value);
  const [erasing, setErasing] = useState(false);
  const [stored, setTimeline] = useState(() => timelineFor(drawing));
  const [live, setLive] = useState<DrawingStroke | null>(null);
  const liveRef = useRef<DrawingStroke | null>(null);
  const pointLimit = useRef(0);

  let timeline = stored;
  if (stored.source !== drawing) {
    timeline = stored.current === drawing ? { ...stored, source: drawing } : timelineFor(drawing);
    setTimeline(timeline);
  }
  const current = readOnly ? drawing ?? empty : timeline.current;
  const pointsUsed = current.strokes.reduce((sum, stroke) => sum + stroke.points.length, 0);
  const atLimit = current.strokes.length >= maxStrokes || pointsUsed >= maxPoints;

  function publish(next: Timeline) {
    setTimeline(next);
    onChange?.(next.current);
  }

  function addVersion(next: Drawing) {
    publish({ ...timeline, current: next, past: [...timeline.past, current], future: [] });
  }

  function begin(point: DrawingPoint) {
    if (atLimit || readOnly) return;
    pointLimit.current = Math.min(maxPoints - pointsUsed, maxPointsPerStroke);
    const stroke = {
      color: erasing ? drawingPaper : color,
      width: erasing ? Math.max(width * 2, 0.03) : width,
      points: [point],
    };
    liveRef.current = stroke;
    setLive(stroke);
  }

  function move(point: DrawingPoint) {
    const stroke = liveRef.current;
    if (!stroke || stroke.points.length >= pointLimit.current) return;
    const last = stroke.points[stroke.points.length - 1];
    if (Math.hypot(point.x - last.x, point.y - last.y) < 0.0015) return;
    const extended = { ...stroke, points: [...stroke.points, point] };
    liveRef.current = extended;
    setLive(extended);
  }

  function end() {
    const stroke = liveRef.current;
    if (!stroke) return;
    liveRef.current = null;
    setLive(null);
    if (!readOnly) addVersion({ strokes: [...current.strokes, stroke] });
  }

  function undo() {
    const previous = timeline.past.at(-1);
    if (!previous) return;
    publish({
      ...timeline,
      current: previous,
      past: timeline.past.slice(0, -1),
      future: [current, ...timeline.future],
    });
  }

  function redo() {
    const [next, ...rest] = timeline.future;
    if (!next) return;
    publish({
      ...timeline,
      current: next,
      past: [...timeline.past, current],
      future: rest,
    });
  }

  const strokes = live && !readOnly ? [...current.strokes, live] : current.strokes;
  return (
    <View style={styles.board}>
      <View style={styles.paper}>
        <DrawingSurface strokes={strokes} interactive={!readOnly} onStart={begin} onMove={move} onEnd={end} />
      </View>
      {!readOnly && (
        <>
          <View style={styles.toolbar}>
            <View style={styles.group}>
              <Tool label="Lápis" selected={!erasing} onPress={() => setErasing(false)}>
                <Pencil size={17} color={erasing ? colors.muted : colors.primary} />
              </Tool>
              <Tool label="Borracha" selected={erasing} onPress={() => setErasing(true)}>
                <Eraser size={18} color={erasing ? colors.primary : colors.muted} />
              </Tool>
              <Tool label="Desfazer último traço" disabled={!timeline.past.length} onPress={undo}>
                <Undo2 size={18} color={colors.muted} />
              </Tool>
              <Tool label="Refazer traço" disabled={!timeline.future.length} onPress={redo}>
                <Redo2 size={18} color={colors.muted} />
              </Tool>
              <Tool label="Limpar desenho" disabled={!current.strokes.length} onPress={() => addVersion(empty)}>
                <Trash2 size={17} color={colors.muted} />
              </Tool>
            </View>
            <View style={styles.group}>
              {ink.map((swatch) => (
                <Tool
                  key={swatch.color}
                  label={`Cor ${swatch.name.toLowerCase()}`}
                  selected={!erasing && color === swatch.color}
                  onPress={() => { setColor(swatch.color); setErasing(false); }}
                >
                  <View style={[styles.swatch, { backgroundColor: swatch.color }]} />
                </Tool>
              ))}
            </View>
            <View style={styles.group}>
              {thicknesses.map((option) => (
                <Tool key={option.value} label={`Espessura ${option.label.toLowerCase()}`} selected={width === option.value} onPress={() => setWidth(option.value)}>
                  <View style={[styles.dot, { width: option.dot, height: option.dot }]} />
                </Tool>
              ))}
            </View>
          </View>
          {atLimit && (
            <Text accessibilityLiveRegion="polite" style={styles.notice}>
              Limite do desenho atingido. Desfaça um traço para continuar.
            </Text>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { gap: 12, width: '100%' },
  paper: {
    width: '100%',
    aspectRatio: drawingAspect,
    backgroundColor: drawingPaper,
    borderRadius: 12,
    overflow: 'hidden',
  },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 8 },
  group: { flexDirection: 'row', gap: 3 },
  tool: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedTool: { borderColor: colors.primary, backgroundColor: colors.primaryDark },
  pressedTool: { opacity: 0.75 },
  disabledTool: { opacity: 0.4 },
  swatch: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: colors.muted },
  dot: { borderRadius: 10, backgroundColor: colors.text },
  notice: { fontFamily: fonts.body, fontSize: 13, color: colors.gold },
});
