import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { PAGE_HEADING_ID } from '@/lib/routes';
import { Plate } from './Plate';
import { ImagePreview } from './PlateViewer';
import { useViewerSelection } from './viewerHistory';
import { usePreviewSwipe } from './usePreviewSwipe';
import './folders.css';

type Thumbnail = { src: string; srcSet?: string; alt: string };
type Destination = { href: string; label: string; clickAction?: string };
export interface Folder {
  id: string;
  name: string;
  summary: string;
  keywords: string;
  image?: Thumbnail;
  plate?: 0 | 1 | 2;
  action?: Destination;
  status?: string;
  fallback?: ReactNode;
  extras?: ReactNode;
}

const palette = [
  ['#ffad8d', '#ffdbbc'], ['#9edcdd', '#cdf7f5'], ['#c8a8e7', '#e3d1f4'],
  ['#ffc57f', '#ffe5a3'], ['#85c7aa', '#c3e8ce'],
];
const symbols: Record<string, string> = {
  brinespace: 'M21 36h7l5-6 5 6h7M23 40h6l4-4 4 4h6',
  fishmail: 'M20 35Q31 21 40 35L48 29V41L40 35Q30 48 20 35ZM27 34h1',
  futureproof: 'M25 28h16v14H25zM25 32h16M29 26v5M37 26v5',
  'webp-me-daddy-skill': 'M23 41V28H44V41Z M24 40L32 33L36 37L39 35L44 40',
  'shadewater-seo-skill': 'M37 38l6 5M39 33a7 7 0 1 0-14 0 7 7 0 0 0 14 0',
  'game-asset-pipeline': 'M24 30l9-4 9 4v10l-9 4-9-4zM24 30l9 5 9-5M33 35v9',
  'lucid-sheep': 'M39 27a9 9 0 1 0 4 13Q31 42 39 27Z',
  'agent-memory-starter': 'M26 28h15v15H26zM29 32h9M29 36h9M29 40h5',
  'transparent-gif-loop-skill': 'M41 32a9 8 0 1 0-1 8M35 32h7v-6',
  'eink-device': 'M23 28h20v13H23zM29 44h8M33 41v3',
};

function FolderIcon({ id, index }: { id: string; index: number }) {
  const [back, front] = palette[index % palette.length];
  return (
    <svg viewBox="0 0 64 54" aria-hidden="true" stroke="#291e39" strokeWidth="2" strokeLinejoin="round">
      <path fill={back} d="M5 47V7H26L32 13H55V47Z" />
      <path fill="#fff5db" d="M10 41V17H53V41Z" />
      <path fill={front} d="M5 48L11 22H61L55 48Z" />
      <path fill="none" strokeWidth="2.4" d={symbols[id] ?? 'M23 28h20v14H23zM23 33h20M26 31h1M29 31h1'} />
    </svg>
  );
}

function PreviewImage({ image, name }: { image: Thumbnail; name: string }) {
  const [open, setOpen] = useViewerSelection('image', [image.src]);
  return (
    <>
      <figure className="shot">
        <button type="button" aria-label={'Enlarge ' + name + ' preview'} aria-haspopup="dialog"
          onClick={event => {
            event.currentTarget.focus({ preventScroll: true });
            setOpen(image.src);
          }}>
          <img {...image} sizes={image.srcSet ? '(max-width: 760px) 94vw, min(45vw, 670px)' : undefined} />
          <span aria-hidden="true">＋</span>
        </button>
      </figure>
      {open && <ImagePreview name={name} image={image} onClose={() => setOpen(null)} />}
    </>
  );
}

export function FolderLink({ action, className }: { action: Destination; className?: string }) {
  const external = action.href.startsWith('https://');
  return (
    <a href={action.href} className={className} data-project-click={action.clickAction}
       target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>
      {action.label} <span aria-hidden="true">{external ? '↗' : '→'}</span>
    </a>
  );
}

function Preview({ folder }: { folder: Folder }) {
  const { plate, image, name, action, status, summary, extras } = folder;
  return (
    <>
      {plate !== undefined ? <Plate index={plate} /> : image ?
        <PreviewImage image={image} name={name} /> :
        folder.fallback}
      <div className="entryfoot">
        <div><h2>{name}</h2><p>{summary}</p></div>
        {action ? <FolderLink className="press" action={action} /> : <strong>{status}</strong>}
      </div>
      {extras}
    </>
  );
}

function fromAddress(items: Folder[]) {
  if (typeof window === 'undefined') return items[0].id;
  const url = new URL(window.location.href);
  const linked = items.find(item => item.id === url.hash.slice(1));
  const selected = url.searchParams.get('item');
  return linked?.id ?? items.find(item => item.id === selected)?.id ?? items[0].id;
}

function savedQuery(): string {
  if (typeof window === 'undefined') return '';
  const value = history.state?.folderQuery;
  return typeof value === 'string' ? value : '';
}

function Arrow({previous = false}: {previous?: boolean}) {
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor"
              strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" aria-hidden="true">
    <path d={previous ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>;
}

export function Folders({ title, items }: { title: 'Projects' | 'Websites'; items: Folder[] }) {
  const [query, setQuery] = useState(savedQuery);
  const [id, setId] = useState(() => fromAddress(items));
  const [expanded, setExpanded] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const matching = (text: string) => items.filter(item =>
    [item.name, item.summary, item.keywords].join(' ').toLowerCase().includes(text.trim().toLowerCase()));
  const results = matching(query);
  const selected = results.find(item => item.id === id) ?? results[0];
  const type = title === 'Projects' ? 'project' : 'website';
  const index = results.indexOf(selected);
  const count = results.length;
  const open = expanded && count > 0;

  useEffect(() => {
    const entry = history.state;
    const path = location.pathname;
    function sync() {
      const next = fromAddress(items);
      // A native section link creates a fresh history entry. Preserve this
      // tab's search only when the jump stays in the same selected folder.
      if (location.pathname === path && location.hash && !history.state &&
          entry?.folderQuery && next === id) {
        history.replaceState(entry, '');
      }
      setId(next);
      setQuery(savedQuery());
      setExpanded(false);
    }
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, [items, id, query]);

  function choose(value: string, filter = query) {
    setId(value);
    const url = new URL(window.location.href);
    url.hash = '';
    url.searchParams.set('item', value);
    // Keep the search in this history entry. A shared URL only identifies the selected folder.
    history.replaceState({ ...history.state, folderQuery: filter }, '', url);
  }

  function search(value: string) {
    setQuery(value);
    const matches = matching(value);
    choose(matches.find(item => item.id === id)?.id ?? matches[0]?.id ?? id, value);
    setExpanded(value.length > 0 && matches.length > 1);
  }

  function closeList() {
    setExpanded(false);
    if (picker.current?.offsetWidth) {
      picker.current.focus({preventScroll: true});
      // The last row in a long list can sit a full screen below its trigger.
      requestAnimationFrame(() => picker.current?.scrollIntoView({block: 'nearest', behavior: 'instant'}));
    }
  }

  function step(delta: number) {
    if (count > 1) choose(results[(index + delta + count) % count].id);
    setExpanded(false);
  }
  const swipe = usePreviewSwipe(count > 1 ? step : undefined);

  function move(event: KeyboardEvent<HTMLButtonElement>, position: number) {
    if (event.key === 'Escape') {
      closeList();
      return;
    }
    const last = count - 1;
    const positions: Record<string, number> = {
      ArrowUp: Math.max(0, position - 1), ArrowDown: Math.min(last, position + 1), Home: 0, End: last,
    };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    const next = positions[event.key];
    list.current?.querySelectorAll('button')[next].focus();
    choose(results[next].id);
  }

  return (
    <>
      <div className="introline folder-title">
        <h1 id={PAGE_HEADING_ID} tabIndex={-1}>{title}</h1>
        <div className="find">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7" /><path d="M15 15L22 22" /></svg>
          <input type="search" id="query" aria-label={'Search ' + type + 's'} placeholder="Search"
                 enterKeyHint="search" autoComplete="off" inputMode="search"
                 ref={input} value={query} onChange={event => search(event.currentTarget.value)}
                 onKeyDown={event => {
                   if (event.nativeEvent.isComposing) return;
                   if (event.key === 'Escape') {
                     event.preventDefault();
                     search('');
                   } else if (selected && event.key === 'ArrowDown') {
                     event.preventDefault();
                     setExpanded(true);
                     requestAnimationFrame(() => list.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus());
                   } else if (selected && event.key === 'Enter') {
                     event.preventDefault();
                     closeList();
                     if (!picker.current?.offsetWidth) list.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
                   }
                 }} />
          {query && <button className="erase" aria-label="Clear search" onClick={() => { search(''); input.current?.focus(); }}>×</button>}
        </div>
      </div>
      <div className="cabinet" data-expanded={open}>
        <div className="indexlist">
          {selected && <div className="folder-controls">
            <button type="button" className="step-folder" aria-label={'Previous ' + type} disabled={count < 2} onClick={() => step(-1)}><Arrow previous /></button>
            <button type="button" className="folder-choice" ref={picker} aria-controls="folder-results" aria-expanded={open}
              aria-label={'Choose a ' + type + ', ' + selected.name + ', ' + (index + 1) + ' of ' + count}
              onClick={() => setExpanded(!open)}
              onKeyDown={event => {
                if (event.key === 'Escape') closeList();
                if (event.key === 'ArrowRight') step(1);
                if (event.key === 'ArrowLeft') step(-1);
              }}>
              <FolderIcon id={selected.id} index={items.indexOf(selected)} />
              <span className="choice-label">
                <span>{selected.name}</span>
                <small aria-hidden="true">{index + 1} / {count}</small>
              </span>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2"/></svg>
            </button>
            <button type="button" className="step-folder" aria-label={'Next ' + type} disabled={count < 2} onClick={() => step(1)}><Arrow /></button>
          </div>}
          <div className="folders" id="folder-results" ref={list} role="group" aria-label={title}>
            {results.map((item, i) => (
              <button type="button" key={item.id} data-id={item.id} aria-pressed={selected.id === item.id}
                      aria-controls="entry" onClick={() => { choose(item.id); closeList(); }} onKeyDown={event => move(event, i)}>
                <FolderIcon id={item.id} index={items.indexOf(item)} /><span>{item.name}</span>
              </button>
            ))}
          </div>
        </div>
        <span role="status" className="sr-only">{selected ? selected.name + ' selected. ' + (index + 1) + ' of ' + count + '.' : 'No matches.'}</span>
        <section id="entry" aria-label={'Selected ' + type} {...swipe}>
          {selected ? <Preview key={selected.id} folder={selected} /> :
            <div className="empty">
              <p>No matches. Try a different name.</p>
              <button type="button" className="press" onClick={() => { search(''); input.current?.focus(); }}>Show all {type}s</button>
            </div>}
        </section>
      </div>
    </>
  );
}
