import { useLayoutEffect, useRef, type DragEvent, type MouseEvent, type PointerEvent, type TouchEvent } from 'react';

const isPreview = (target: EventTarget) =>
  target instanceof Element && target.closest<HTMLElement>('.plate, .shot button, .hardware, .shot-pane[data-zoomed=false]');

export function usePreviewSwipe<T extends HTMLElement = HTMLElement>(step?: (direction: number) => void) {
  const ref = useRef<T>(null);
  const enabled = Boolean(step);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  // Attach before the first paint so even an immediate swipe can cancel the
  // horizontal fling. Leave vertical scrolling and pinch zoom native.
  useLayoutEffect(() => {
    const surface = ref.current;
    if (!surface || !enabled) return;
    const move = (event: globalThis.TouchEvent) => {
      const origin = start.current;
      if (!origin || !event.cancelable || event.touches.length !== 1) return;
      const point = event.touches[0];
      const dx = Math.abs(point.clientX - origin.x);
      if (dx > 8 && dx > 2 * Math.abs(point.clientY - origin.y)) event.preventDefault();
    };
    surface.addEventListener('touchmove', move, { passive: false });
    return () => surface.removeEventListener('touchmove', move);
  }, [enabled]);

  function finish(point: {clientX: number; clientY: number}) {
    const origin = start.current;
    start.current = null;
    if (!origin || !step) return;
    const dx = point.clientX - origin.x;
    if (Math.abs(dx) > 48 && Math.abs(dx) > 2 * Math.abs(point.clientY - origin.y)) {
      swiped.current = true;
      step(dx < 0 ? 1 : -1);
    }
  }

  return {
    ref,
    onTouchStart(event: TouchEvent) {
      const touch = event.touches[0];
      swiped.current = false;
      start.current = step && isPreview(event.target) && event.touches.length === 1
        ? { x: touch.clientX, y: touch.clientY } : null;
    },
    onTouchCancel() { start.current = null; },
    onTouchEnd(event: TouchEvent) {
      if (!event.touches.length) finish(event.changedTouches[0]);
    },
    onPointerDown(event: PointerEvent) {
      swiped.current = false;
      const preview = isPreview(event.target);
      if (event.pointerType !== 'mouse' || event.button !== 0 || !step || !preview) return;
      start.current = { x: event.clientX, y: event.clientY };
      preview.setPointerCapture(event.pointerId);
    },
    onPointerUp(event: PointerEvent) { if (event.pointerType === 'mouse') finish(event); },
    onPointerCancel() { start.current = null; },
    onDragStart(event: DragEvent) { if (start.current && isPreview(event.target)) event.preventDefault(); },
    onClickCapture(event: MouseEvent) {
      if (swiped.current && event.detail) {
        swiped.current = false;
        event.preventDefault();
        event.stopPropagation();
      }
    },
  };
}
