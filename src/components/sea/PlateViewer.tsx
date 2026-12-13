import { useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { buildPath } from '@/lib/routes';
import { drawing, stationDetail } from './drawing';
import { Magnifier } from './Magnifier';
import { useViewerDialog } from './viewerHistory';
import { Night } from './theme';
import samples from './featured.json';
import './plate-viewer.css';

export type PlateView = 'drawing' | 'photo' | 'unit' | 'core';
const details = { unit: 'Desalination Unit', core: 'BRINE core' } as const;
const choices = ['unit', 'core'] as const;

type ViewerProps = {
  view: PlateView | 'preview';
  title: string;
  label: string;
  prefix?: ReactNode;
  sidePanel?: ReactNode;
  suit?: boolean;
  action: ReactNode;
  children: ReactNode;
  onClose: () => void;
};

function Viewer({ view, title, label, prefix, sidePanel, suit, action, children, onClose }: ViewerProps) {
  const dialog = useViewerDialog();
  const previous = useRef<ViewerProps['view'] | null>(null);
  useLayoutEffect(() => {
    const panel = dialog.current!;
    const from = previous.current;
    previous.current = view;
    if (from && from !== view) {
      const returning = view === 'drawing' && (from === 'core' || from === 'unit');
      const next = returning ? '[data-detail="' + from + '"]' : '.lens-action';
      panel.querySelector<HTMLElement>(next)?.focus({ preventScroll: true });
    }
  }, [view, dialog]);

  return <dialog ref={dialog} id="pop" className={'plate-viewer' + (suit ? ' wetsuit' : '')}
    data-station={!!sidePanel} data-detail-view={view === 'unit' || view === 'core'} data-medium={view} aria-label={label}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="lens-frame">
      <div className="lens-header">
        {prefix}
        <strong aria-live="polite">{title}</strong>
        <button type="button" className="lens-close" onClick={onClose}>Close <span aria-hidden="true">×</span></button>
      </div>
      <div className="lens-layout">
        <Magnifier key={view} action={action}>{children}</Magnifier>
        {sidePanel}
      </div>
    </div>
  </dialog>;
}

export function ImagePreview({ name, image, onClose }: {
  name: string;
  image: { src: string; alt: string };
  onClose: () => void;
}) {
  const original = <a className="lens-action" href={image.src} target="_blank" rel="noopener"
    aria-label="Open original image in a new tab">Original <span aria-hidden="true">↗</span></a>;
  return <Viewer view="preview" title={name} label={name + ' preview'} action={original} onClose={onClose}>
    <img src={image.src} alt={image.alt} draggable={false} />
  </Viewer>;
}

export function PlateViewer({ index, label, view, setView }: {
  index: number;
  label: string;
  view: PlateView | null;
  setView: (view: PlateView | null) => void;
}) {
  const dark = useContext(Night);
  const [suit, setSuit] = useState(false);
  const sample = samples[index];

  if (!view) return null;
  const detail = view === 'core' || view === 'unit';
  const station = index === 0 && view === 'drawing';
  const title = detail ? details[view] : view === 'photo' ? 'Screenshot' : label;
  // Only locally bundled drawings are inserted as SVG markup.
  const art = view === 'photo'
    ? <img src={sample.img} alt={sample.alt} draggable={false} />
    : <span dangerouslySetInnerHTML={{ __html: detail ? stationDetail(view, dark, true) : drawing(index, dark, true) }} />;

  const action = view === 'core'
    ? <button type="button" id="suit-switch" className="lens-action" role="switch"
        aria-checked={suit} onClick={() => setSuit(!suit)}>Wetsuit</button>
    : view === 'unit'
    ? <a className="lens-action" href={buildPath('brinespace-asset-case')}>Room layout <span aria-hidden="true">→</span></a>
    : <button type="button" className="lens-action" onClick={() => setView(view === 'photo' ? 'drawing' : 'photo')}>
        {view === 'photo' ? 'Illustration' : 'Screenshot'} <span aria-hidden="true">⇄</span>
      </button>;

  const prefix = detail
    ? <button type="button" className="lens-back" onClick={() => setView('drawing')}><span aria-hidden="true">← </span>Station</button>
    : <span className="lens-project">{sample.title}</span>;
  const sidePanel = station && <div className="lens-details" role="group" aria-label="Station details">
    {choices.map(kind => <button key={kind} type="button" data-detail={kind} onClick={() => setView(kind)}>
      <span aria-hidden="true" className="lens-inset" dangerouslySetInnerHTML={{ __html: stationDetail(kind, dark) }} />
      <span>{details[kind]} <span aria-hidden="true">›</span></span>
    </button>)}
  </div>;
  return <Viewer view={view} title={title} label={sample.title + ' — ' + title} prefix={prefix}
    suit={suit} sidePanel={sidePanel} action={action} onClose={() => setView(null)}>
    {art}
  </Viewer>;
}
