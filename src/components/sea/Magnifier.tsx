import { useEffect, useEffectEvent, useRef, useState, type PointerEvent, type ReactNode } from 'react';

type Point = { x: number; y: number };
type Pose = Point & { zoom: number };
const fit = { x: 0, y: 0, zoom: 1 };
const levels = [1, 1.5, 2, 3, 4, 6];
const limit = (n: number, max: number) => Math.min(max, Math.max(-max, n));

function fingers(points: Map<number, Point>) {
  const [a, b] = points.values();
  if (!b) return { ...a, span: 0 };
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.hypot(a.x - b.x, a.y - b.y) };
}

export function Magnifier({ children, action }: { children: ReactNode; action: ReactNode }) {
  const frame = useRef<HTMLButtonElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const start = useRef<Point | null>(null);
  const dragged = useRef(false);
  const current = useRef(fit);
  // Fraction of the artwork panned away from its center. Keep the intended
  // point even when one orientation has to clamp it at an image edge.
  const panFraction = useRef<Point | null>(null);
  const [pose, setPose] = useState<Pose>(fit);

  // The art uses object-fit: contain or the SVG equivalent. Pan the fitted
  // bounds only, so even a tall image on a wide screen stays within reach.
  function update(next: Pose, reframe = false) {
    const box = frame.current;
    const asset = box?.querySelector<HTMLImageElement | SVGSVGElement>('img, svg');
    if (!box || !asset) return;
    const width = box.clientWidth, height = box.clientHeight;
    if (!width || !height) return;
    const ratio = asset instanceof HTMLImageElement
      ? asset.naturalWidth / asset.naturalHeight
      : asset.viewBox.baseVal.width / asset.viewBox.baseVal.height;
    // Preserve the gesture while a screenshot downloads. Clamp the requested
    // pan against the actual image bounds as soon as its dimensions arrive.
    const measured = Number.isFinite(ratio) && ratio > 0;
    const zoom = Math.min(6, Math.max(1, next.zoom));
    let { x, y } = next;
    if (measured) {
      const artWidth = Math.min(width, height * ratio) * zoom;
      const artHeight = artWidth / ratio;
      const fraction = reframe ? panFraction.current : null;
      x = limit(fraction ? fraction.x * artWidth : x, Math.max(0, (artWidth - width) / 2));
      y = limit(fraction ? fraction.y * artHeight : y, Math.max(0, (artHeight - height) / 2));
      if (!fraction) panFraction.current = { x: x / artWidth, y: y / artHeight };
    }
    if (zoom === current.current.zoom && x === current.current.x && y === current.current.y) return;
    current.current = { x, y, zoom };
    setPose(current.current);
  }

  // Keep the point beneath the cursor or pinch midpoint fixed while scaling.
  function scaleAt(value: number, anchor: Point = fit, destination: Point = anchor) {
    const before = current.current;
    const zoom = Math.min(6, Math.max(1, value));
    const factor = zoom / before.zoom;
    update({ zoom, x: destination.x + (before.x - anchor.x) * factor,
      y: destination.y + (before.y - anchor.y) * factor });
  }

  function step(closer: boolean) {
    const zoom = current.current.zoom;
    scaleAt(closer ? levels.find(level => level > zoom) ?? 6 :
      levels.filter(level => level < zoom).pop() ?? 1);
  }

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
    const camera = current.current;
    switch (event.key) {
      case '+': case '=': step(true); break;
      case '-': step(false); break;
      case '0': update(fit); break;
      default: {
        if (camera.zoom === 1) return;
        const moves: Record<string, [number, number]> = {
          ArrowLeft: [50, 0], ArrowRight: [-50, 0], ArrowUp: [0, 50], ArrowDown: [0, -50],
        };
        if (!Object.hasOwn(moves, event.key)) return;
        const [dx, dy] = moves[event.key];
        update({ ...camera, x: camera.x + dx, y: camera.y + dy });
      }
    }
    event.preventDefault();
  });

  useEffect(() => {
    const surface = frame.current!;
    const dialog = surface.closest('dialog')!;
    const resize = new ResizeObserver(() => update(current.current, true));
    resize.observe(surface);
    // A browser fling after dragging the drawing can consume the next toolbar tap.
    // Limit gesture handling to this surface. The rest of the page keeps native touch.
    const pan = (event: TouchEvent) => {
      if (event.cancelable && (dragged.current || event.touches.length > 1)) event.preventDefault();
    };
    surface.addEventListener('touchmove', pan, { passive: false });
    const keys = (event: KeyboardEvent) => handleKey(event);
    dialog.addEventListener('keydown', keys);
    return () => {
      resize.disconnect();
      surface.removeEventListener('touchmove', pan);
      dialog.removeEventListener('keydown', keys);
    };
  }, []);

  function point(event: { clientX: number; clientY: number }) {
    const bounds = frame.current!.getBoundingClientRect();
    return { x: event.clientX - bounds.left - bounds.width / 2, y: event.clientY - bounds.top - bounds.height / 2 };
  }

  function down(event: PointerEvent<HTMLButtonElement>) {
    const active = pointers.current;
    if (event.button !== 0 || active.size === 2) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const here = point(event);
    if (!active.size) start.current = here;
    active.set(event.pointerId, here);
    dragged.current = active.size > 1;
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const active = pointers.current;
    if (!active.has(event.pointerId)) return;
    const before = fingers(active);
    const here = point(event);
    if (!dragged.current && start.current && Math.hypot(here.x - start.current.x, here.y - start.current.y) < 5) return;
    dragged.current = true;
    active.set(event.pointerId, here);
    const after = fingers(active);
    const factor = before.span > 1 ? after.span / before.span : 1;
    scaleAt(current.current.zoom * factor, before, after);
  }

  const release = (event: PointerEvent) => { pointers.current.delete(event.pointerId); };
  return <>
    <button type="button" ref={frame} className="lens-plane" data-zoomed={pose.zoom > 1}
      aria-label={pose.zoom > 1 ? 'Fit image. Drag or use arrow keys to pan.' : 'Zoom in on image'}
      aria-keyshortcuts="+ - 0" onPointerDown={down} onPointerMove={move}
      onLostPointerCapture={release} onPointerCancel={release} onPointerUp={release}
      onLoadCapture={() => update(current.current)}
      onClick={event => {
        if (event.detail && dragged.current) return;
        if (current.current.zoom > 1) update(fit);
        else scaleAt(2.5, event.detail ? point(event) : fit, fit);
      }}>
      <span className="lens-art" style={{transform: 'translate(' + pose.x + 'px,' + pose.y + 'px) scale(' + pose.zoom + ')'}}>
        {children}
      </span>
    </button>
    <div className="lens-tools">
      <div className="lens-scale" role="group" aria-label="Magnification">
        <button type="button" aria-label="Zoom out" aria-disabled={pose.zoom <= 1} onClick={() => step(false)}>−</button>
        <button type="button" className="lens-fit" aria-label="Fit image" title="Fit image (0)" onClick={() => update(fit)}>
          <span aria-live="polite">{Math.round(pose.zoom * 100)}%</span>
          {pose.zoom > 1 && <span>Fit</span>}
        </button>
        <button type="button" aria-label="Zoom in" aria-disabled={pose.zoom >= 6} onClick={() => step(true)}>+</button>
      </div>
      {action}
    </div>
  </>;
}
