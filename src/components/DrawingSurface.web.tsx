import { memo, useRef } from 'react';
import type { PointerEvent } from 'react';
import { drawingAspect, drawingPoint, strokePath, strokeWidth } from './DrawingSurface.types';
import type { DrawingStroke, DrawingSurfaceProps } from './DrawingSurface.types';

const height = 625;
const width = height * drawingAspect;

function pointerPoint(event: PointerEvent<SVGSVGElement>) {
  const bounds = event.currentTarget.getBoundingClientRect();
  return drawingPoint(event.clientX - bounds.left, event.clientY - bounds.top, bounds.width, bounds.height);
}

const Ink = memo(function Ink({ stroke }: { stroke: DrawingStroke }) {
  const [first] = stroke.points;
  if (!first) return null;

  const thickness = strokeWidth(stroke, height);
  if (stroke.points.length === 1) {
    return <circle cx={first.x * width} cy={first.y * height} r={thickness / 2} fill={stroke.color} />;
  }
  return (
    <path
      d={strokePath(stroke, width, height)}
      fill="none"
      stroke={stroke.color}
      strokeWidth={thickness}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
});

export function DrawingSurface({ strokes, interactive, onStart, onMove, onEnd }: DrawingSurfaceProps) {
  const pointer = useRef<number | null>(null);

  function start(event: PointerEvent<SVGSVGElement>) {
    if (!interactive || event.button !== 0 || pointer.current !== null) return;
    event.preventDefault();
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    onStart(pointerPoint(event));
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    if (pointer.current !== event.pointerId) return;
    onMove(pointerPoint(event));
  }

  function end(event: PointerEvent<SVGSVGElement>) {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    onEnd();
  }

  return (
    <svg
      role="img"
      aria-label={interactive ? 'Área de desenho' : 'Desenho da rodada'}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        cursor: interactive ? 'crosshair' : 'default',
        touchAction: interactive ? 'none' : 'auto',
        userSelect: 'none',
      }}
    >
      {strokes.map((stroke, index) => <Ink key={index} stroke={stroke} />)}
    </svg>
  );
}
