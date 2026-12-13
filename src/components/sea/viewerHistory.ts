import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';

// A viewer occupies one same-URL history entry. Changing the picture or
// inspecting a room updates it in place. The underlying route stays intact.
const changes = new EventTarget();
function subscribe(refresh: () => void) {
  window.addEventListener('popstate', refresh);
  changes.addEventListener('selection', refresh);
  return () => {
    window.removeEventListener('popstate', refresh);
    changes.removeEventListener('selection', refresh);
  };
}

function triggerName(element: Element | null) {
  return element?.getAttribute('aria-label') || element?.id;
}

export function useViewerSelection<T extends string | number>(name: string, choices: readonly T[]) {
  const closing = useRef(false);
  function read(): T | null {
    const viewer = history.state?.viewer;
    return viewer?.name === name && choices.includes(viewer.value) ? viewer.value : null;
  }
  const selected = useSyncExternalStore(subscribe, read, () => null);
  useLayoutEffect(() => { closing.current = false; }, [selected]);

  function select(value: T | null) {
    if (closing.current) return;
    const state = history.state;
    if (value === null) {
      if (!state?.viewer) return;
      if (history.length > 1) {
        closing.current = true;
        history.back();
        return;
      }
      history.replaceState({ ...state, viewer: undefined }, '');
    } else {
      const opener = state?.viewer?.opener ?? triggerName(document.activeElement);
      const entry = { ...state, viewer: { name, value, opener } };
      if (state?.viewer) history.replaceState(entry, '');
      else history.pushState(entry, '');
    }
    changes.dispatchEvent(new Event('selection'));
  }
  return [selected, select] as const;
}

export function useGallery(shots: readonly unknown[]) {
  return useViewerSelection('gallery', shots.map((_, index) => index));
}

// Static photo dialogs cover the ocean. The station drawing and its BRINE
// detail still use the simulation clock, even inside the illustration viewer.
export function usePhotoOpen() {
  return useSyncExternalStore(subscribe, () => {
    const viewer = history.state?.viewer;
    return viewer?.name === 'gallery' || viewer?.name === 'image' || viewer?.value === 'photo';
  }, () => false);
}

// Mount in the open dialog only. Forward or reload can reopen it without
// a focused trigger. Restore that trigger before the native focus trap starts.
export function useViewerDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const panel = dialog.current!;
    const name = history.state?.viewer?.opener;
    const trigger = name ? Array.from(document.querySelectorAll<HTMLElement>('[aria-haspopup="dialog"]'))
      .find(element => triggerName(element) === name) : undefined;
    const source = { href: location.href, width: innerWidth, height: innerHeight, y: scrollY };
    trigger?.focus({ preventScroll: true });
    panel.showModal();
    return () => {
      panel.close();
      // After popstate a native fragment jump can steal both focus and
      // scroll from the opener. Wait for it without overriding a new action.
      requestAnimationFrame(() => {
        if (!trigger?.isConnected || location.href !== source.href || document.querySelector('dialog[open]')) return;
        const active = document.activeElement;
        if (active !== trigger && active !== document.body && active !== document.querySelector(':target')) return;
        trigger.focus({ preventScroll: true });
        if (location.hash && innerWidth === source.width && innerHeight === source.height) {
          window.scrollTo({ top: source.y, behavior: 'instant' });
        }
        const rect = trigger.getBoundingClientRect();
        if (rect.top >= innerHeight || rect.bottom <= 0) {
          trigger.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        }
      });
    };
  }, []);
  return dialog;
}
