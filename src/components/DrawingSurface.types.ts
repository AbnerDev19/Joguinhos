import type { Drawing } from '../games/core';

export const drawingPaper = '#FBF3DF';
export const drawingAspect = 1.6;

export type DrawingStroke = Drawing['strokes'][number];
export type DrawingPoint = DrawingStroke['points'][number];

export interface DrawingSurfaceProps {
  strokes: readonly DrawingStroke[];
  interactive: boolean;
  onStart: (point: DrawingPoint) => void;
  onMove: (point: DrawingPoint) => void;
  onEnd: () => void;
}

export function drawingPoint(x: number, y: number, width: number, height: number): DrawingPoint {
  return {
    x: Math.max(0, Math.min(1, x / Math.max(1, width))),
    y: Math.max(0, Math.min(1, y / Math.max(1, height))),
  };
}

export function strokeWidth(stroke: DrawingStroke, shortSide: number): number {
  const width = stroke.width <= 1 ? stroke.width : stroke.width / 320;
  return width * shortSide;
}

export function strokePath(stroke: DrawingStroke, width: number, height: number): string {
  return stroke.points.map((point, index) => {
    const x = (point.x * width).toFixed(2);
    const y = (point.y * height).toFixed(2);
    return `${index === 0 ? 'M' : 'L'}${x} ${y}`;
  }).join(' ');
}
