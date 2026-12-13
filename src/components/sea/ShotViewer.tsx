import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useViewerDialog } from './viewerHistory';
import { usePreviewSwipe } from './usePreviewSwipe';
import './shot-viewer.css';

type Shot = {
  title: string;
  src: string;
  thumbnail?: string;
  alt: string;
  // Fractional position of the detail to center on when zooming.
  focus?: { x: number; y: number };
};

export function ShotLink({ shot, open, children, label, badge }: {
  shot: Shot;
  label?: string;
  badge?: string | null;
  open: () => void;
  children: ReactNode;
}) {
  return (
    <a className="shot-link" href={shot.src} target="_blank" rel="noopener"
       aria-label={label ?? 'Enlarge screenshot of ' + shot.title} aria-haspopup="dialog"
       onClick={event => {
         if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
         if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
         event.preventDefault();
         // Touch browsers do not always focus a tapped link. Give the native dialog
         // a reliable focus target to restore when it closes.
         event.currentTarget.focus({ preventScroll: true });
         open();
       }}>
      {children}
      {badge !== null && <span aria-hidden="true">{badge ?? (label ? '＋ Enlarge figure' : '＋')}</span>}
    </a>
  );
}

type GalleryProps = {
  figures?: boolean;
  collection?: string;
  shots: readonly Shot[];
  index: number | null;
  select: (index: number | null) => void;
};

export function ShotViewer(props: GalleryProps) {
  return props.index === null ? null : <Gallery {...props} index={props.index} />;
}

type Point = { x: number; y: number };

// The photo may be letterboxed on a short screen. Target the content
// within the image, even when there is a gap on either side of it.
function pointInPhoto(image: HTMLImageElement, x: number, y: number) {
  if (!image.naturalWidth) return null;
  const rect = image.getBoundingClientRect();
  const scale = Math.min(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
  const u = .5 + (x - rect.left - rect.width / 2) / (scale * image.naturalWidth);
  const v = .5 + (y - rect.top - rect.height / 2) / (scale * image.naturalHeight);
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? { x: u, y: v } : null;
}

function Gallery({ shots, index, select, figures, collection }: GalleryProps & { index: number }) {
  const dialog = useViewerDialog();
  const shot = shots[index];
  const noun = collection ? 'image' : figures ? 'figure' : 'screenshot';
  const [zoomed, setZoomed] = useState(false);
  const center = useRef<Point>({ x: .5, y: .5 });
  const pan = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const choose = (next: number) => {
    setZoomed(false);
    select(next);
  };
  const step = (delta: number) => choose((index + delta + shots.length) % shots.length);
  const swipe = usePreviewSwipe<HTMLDivElement>(zoomed ? undefined : step);
  const viewport = swipe.ref;

  function zoom(point?: Point) {
    center.current = { ...(point ?? shot.focus ?? { x: figures ? 0 : .5, y: .5 }) };
    setZoomed(!zoomed);
  }

  useLayoutEffect(() => {
    const pane = viewport.current!;
    if (!zoomed) {
      pane.scrollTo(0, 0);
      return;
    }
    const image = pane.querySelector('img')!;
    // Keep the same part of the photo in view across rotation and late image loads.
    let left = 0, top = 0;
    let width = 0, height = 0, imageWidth = 0, imageHeight = 0;
    const position = () => {
      width = pane.clientWidth;
      height = pane.clientHeight;
      imageWidth = pane.scrollWidth;
      imageHeight = pane.scrollHeight;
      pane.scrollTo(imageWidth * center.current.x - width / 2,
        imageHeight * center.current.y - height / 2);
      left = pane.scrollLeft;
      top = pane.scrollTop;
    };
    const remember = () => {
      // WebKit can deliver a queued scroll after the layout changes but before ResizeObserver.
      if (width !== pane.clientWidth || height !== pane.clientHeight ||
          imageWidth !== pane.scrollWidth || imageHeight !== pane.scrollHeight) return;
      if (left !== pane.scrollLeft) center.current.x = (pane.scrollLeft + width / 2) / imageWidth;
      if (top !== pane.scrollTop) center.current.y = (pane.scrollTop + height / 2) / imageHeight;
      left = pane.scrollLeft;
      top = pane.scrollTop;
    };
    position();
    pane.focus({ preventScroll: true });
    const resize = new ResizeObserver(position);
    resize.observe(pane);
    resize.observe(image);
    pane.addEventListener('scroll', remember);
    return () => {
      resize.disconnect();
      pane.removeEventListener('scroll', remember);
    };
  }, [zoomed, viewport]);

  return (
    <dialog className="shot-viewer" ref={dialog} aria-label={collection ?? (figures ? 'Research figures' : 'BrineSpace screenshots')}
      onCancel={event => { event.preventDefault(); select(null); }}
      onClick={event => { if (event.target === event.currentTarget) select(null); }}
      onKeyDown={event => {
        if (zoomed && event.target === viewport.current) return;
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        const direction = event.key === 'ArrowRight' ? 1 : -1;
        step(direction);
        const thumb = (event.target as Element).closest('.shot-rail');
        const next = (index + direction + shots.length) % shots.length;
        thumb?.querySelectorAll('button')[next].focus({ preventScroll: true });
      }}>
      <header>
        <div role="status" aria-atomic="true">
          <span>{index + 1} / {shots.length}</span>
          <strong>{shot.title}</strong>
        </div>
        <button type="button" onClick={() => select(null)}>Close ×</button>
      </header>
      <div {...swipe} className="shot-pane" data-figure={!!figures} data-zoomed={zoomed}
        role="button" tabIndex={0} aria-pressed={zoomed}
        aria-label={(zoomed ? 'Enlarged. Drag or use arrow keys to pan. Activate to fit. ' : 'Enlarge detail. ') + shot.alt}
        onKeyDown={event => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          zoom();
        }}
        onPointerDown={event => {
          swipe.onPointerDown(event);
          pan.current = null;
          if (!zoomed || event.pointerType !== 'mouse' || event.button !== 0) return;
          const pane = event.currentTarget;
          pane.setPointerCapture(event.pointerId);
          pan.current = { x: event.clientX, y: event.clientY, left: pane.scrollLeft, top: pane.scrollTop, moved: false };
        }}
        onPointerMove={event => {
          const start = pan.current;
          if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const dx = event.clientX - start.x, dy = event.clientY - start.y;
          if (!start.moved && Math.hypot(dx, dy) < 5) return;
          start.moved = true;
          const pane = event.currentTarget;
          pane.scrollTo(start.left - dx, start.top - dy);
          // Capture the last drag position even if the device rotates before the scroll event.
          if (dx) center.current.x = (pane.scrollLeft + pane.clientWidth / 2) / pane.scrollWidth;
          if (dy) center.current.y = (pane.scrollTop + pane.clientHeight / 2) / pane.scrollHeight;
        }}
        onClick={event => {
          if (pan.current?.moved) return;
          if (zoomed || !event.detail) return zoom();
          const point = pointInPhoto(event.currentTarget.querySelector('img')!, event.clientX, event.clientY);
          if (point) zoom(point);
        }}>
        <img key={shot.src} src={shot.src} alt={shot.alt} draggable="false" />
      </div>
      <div className="shot-rail" role="group" aria-label={'Choose ' + noun}>
        {shots.map((item, i) => (
          <button key={item.src} type="button" tabIndex={i === index ? 0 : -1}
            title={item.title} aria-label={'Show ' + item.title}
            aria-current={i === index ? 'true' : undefined} onClick={() => choose(i)}>
            <span style={{
              backgroundImage: 'url("' + (item.thumbnail ?? item.src) + '")',
              backgroundPosition: item.focus && item.focus.x * 100 + '% ' + item.focus.y * 100 + '%',
            }} />
          </button>
        ))}
      </div>
      <footer>
        <button type="button" aria-label={'Previous ' + noun} onClick={() => step(-1)}>← <span>Previous</span></button>
        <button type="button" aria-pressed={zoomed} onClick={() => zoom()}>
          {zoomed ? 'Fit image' : 'Zoom in'}
        </button>
        <button type="button" aria-label={'Next ' + noun} onClick={() => step(1)}><span>Next</span> →</button>
      </footer>
    </dialog>
  );
}
