import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PAGE_HEADING_ID } from '@/lib/routes';
import './reading.css';

type Sections = readonly (readonly [string, string])[];

export function ReadingBar({ page, sections, startId = PAGE_HEADING_ID }: { page: string; sections: Sections; startId?: string }) {
  const bar = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<number | null>(null);

  useEffect(() => {
    const root = bar.current!;
    const heading = document.getElementById(startId);
    if (!heading) return;
    const targets = sections.map(([id]) => document.getElementById(id));
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const end = document.documentElement.scrollHeight - innerHeight;
      const start = heading.getBoundingClientRect().bottom + y;
      const positions = targets.map(node => node?.getBoundingClientRect().top ?? Infinity);
      let index = -1;
      positions.forEach((top, i) => { if (top <= 130) index = i; });
      // The final sections may share a viewport when there is no more room to scroll.
      if (y >= end - 2) {
        const chosen = sections.findIndex(([id]) => '#' + id === location.hash);
        index = chosen >= 0 && positions[chosen] >= 62 ? chosen : sections.length - 1;
      }
      root.style.setProperty('--read', String(Math.max(0, Math.min(1, (y - start) / Math.max(1, end - start)))));
      setCurrent(y > start ? index : null);
      if (y <= start) setOpen(false);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    // React replaces the prerendered fragment target on a direct visit.
    const target = targets.find(node => node && '#' + node.id === location.hash);
    if (target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView();
    }
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('hashchange', schedule);
    };
  }, [sections, startId]);

  // A short landscape viewport can show only part of the list. Move the
  // list itself rather than scrolling the article away from its current line.
  useLayoutEffect(() => {
    const nav = menu.current;
    if (!open || !nav) return;
    const active = nav.querySelector<HTMLElement>('[aria-current]');
    nav.scrollTop = active ? active.offsetTop - (nav.clientHeight - active.offsetHeight) / 2 : 0;
  }, [open, current]);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (!bar.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open]);

  const label = sections[current ?? -1]?.[1] ?? 'Overview';
  return (
    <div ref={bar} className="reading-guide" hidden={current === null}
      onKeyDown={event => {
        if (open && event.key === 'Escape') {
          event.preventDefault();
          setOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }
      }}>
      <div className="reading-strip">
        <button type="button" ref={trigger} aria-expanded={open} aria-controls="reading-links"
          aria-label={'Jump to section, ' + page + ', ' + label} onClick={() => setOpen(!open)}>
          <svg width="19" height="19" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M1 4h2m3 0h13M1 10h2m3 0h13M1 16h2m3 0h13"/>
          </svg>
          <span>{page}</span><strong>{label}</strong>
          <svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="m1 2 6 6 6-6"/>
          </svg>
        </button>
        <nav ref={menu} id="reading-links" aria-label={page + ' sections'} hidden={!open}>
          {sections.map(([id, title], i) => (
            <a key={id} href={'#' + id} aria-current={current === i ? 'location' : undefined}
              onClick={() => setOpen(false)}>{title}</a>
          ))}
        </nav>
        <a href="#top" aria-label="Back to top" onClick={() => setOpen(false)}>↑ Top</a>
      </div>
    </div>
  );
}
