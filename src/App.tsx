import { keepProjectOrigin, visit } from './components/sea/projectTrail';
import { SeaGlass } from './components/sea/SeaGlass';
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import Seo from './components/Seo';
import type { AuroraNavigate } from './components/aurora/chrome';
import { MotionContext, useMotionPreference } from './lib/motion';
import { pageImports } from './lib/pageImports';
import { recordProjectClick } from './lib/projectClicks';
import { buildRouteHref, PAGE_HEADING_ID, parseLocation } from './lib/routes';
import { getSeoConfig } from './lib/seo';

type PageModule = { default: ComponentType<{ onNavigate: AuroraNavigate }> };

// Handle a missing module at the import boundary. Other rendering errors still
// reach React, and the console and navigation survive a failed page request.
function lazyPage(load: () => Promise<PageModule>) {
  return lazy(() => load().catch(error => {
    console.error('Unable to load page', error);
    return { default: PageUnavailable };
  }));
}

const pages = Object.fromEntries(
  Object.entries(pageImports).map(([name, load]) => [name, lazyPage(load)] as const),
);

function PageUnavailable() {
  return (
    <section className="page-state">
      <h1 id={PAGE_HEADING_ID} tabIndex={-1}>This page couldn’t load</h1>
      <p>Reload to try again, or choose another page from the menu.</p>
      <button type="button" className="reload-page" onClick={() => window.location.reload()}>
        Reload page
      </button>
    </section>
  );
}

function DelayedPageFallback() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 200);
    return () => window.clearTimeout(timer);
  }, []);

  return visible ? <div className="page-state" role="status">Loading page…</div> : null;
}

function getRouteState() {
  const { page, noteId } = parseLocation(window.location.pathname, window.location.hash);
  return {
    currentPage: page,
    selectedNoteId: noteId,
  };
}

function RouteHeadingFocus({ page }: { page: string }) {
  const previousPage = useRef(page);

  useLayoutEffect(() => {
    const pageChanged = previousPage.current !== page;
    previousPage.current = page;
    const hash = window.location.hash;
    const headingFragment = hash === `#${PAGE_HEADING_ID}`;
    if (page === 'projects' && history.state?.indexSource) return;
    if (!headingFragment && (!pageChanged || hash)) return;

    const heading = document.getElementById(PAGE_HEADING_ID);
    heading?.focus({ preventScroll: true });
    // React replaces the prerendered heading when opening a bookmarked skip link.
    if (headingFragment) heading?.scrollIntoView();
  }, [page]);

  return null;
}

function App({ initialPage, InitialPage }: {
  initialPage: string;
  InitialPage: ComponentType<{ onNavigate: AuroraNavigate }>;
}) {
  const motion = useMotionPreference();
  const siteKey = 'labs';
  const [{ currentPage, selectedNoteId }, setRouteState] = useState(getRouteState);

  useLayoutEffect(() => {
    if (currentPage !== 'labs') return keepProjectOrigin();
  }, [currentPage]);

  useEffect(() => {
    const syncFromLocation = () => {
      const nextState = getRouteState();
      const canonicalPath = buildRouteHref(nextState.currentPage, nextState.selectedNoteId, siteKey);
      const canonicalUrl = new URL(canonicalPath, window.location.origin);

      if (window.location.hash.startsWith('#/')) {
        if (canonicalUrl.origin === window.location.origin) {
          window.history.replaceState({}, '', canonicalUrl.pathname);
        } else {
          window.location.replace(canonicalUrl.href);
          return;
        }
      }

      setRouteState(nextState);
    };

    syncFromLocation();
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, [siteKey]);

  const handleNavigate = (page: string, noteId?: string) => {
    const nextHref = buildRouteHref(page, noteId, siteKey);
    const nextUrl = new URL(nextHref, window.location.origin);

    if (nextUrl.origin !== window.location.origin) {
      window.location.href = nextUrl.href;
      return;
    }

    setRouteState({
      currentPage: page,
      selectedNoteId: noteId ?? '',
    });
    const entry = visit(currentPage, nextUrl);
    const target = nextUrl.pathname + nextUrl.search + nextUrl.hash;
    if (window.location.pathname + window.location.search + window.location.hash !== target) {
      // Following Room layout from a viewer replaces that temporary entry.
      if (history.state?.viewer) history.replaceState(entry, '', target);
      else history.pushState(entry, '', target);
    }
    window.scrollTo({ top: 0, behavior: currentPage !== page || motion.paused ? 'instant' : 'smooth' });
  };

  const seo = getSeoConfig(currentPage, selectedNoteId, siteKey);

  const Page = currentPage === initialPage ? InitialPage : pages[currentPage] ?? pages['not-found'];

  return (
    <div className="relative min-h-screen flex flex-col" data-motion={motion.paused ? 'paused' : 'running'}>
      <Seo {...seo} />
      <main
        className="flex-grow"
        onClick={event => recordProjectClick(event, currentPage)}
        onAuxClick={event => recordProjectClick(event, currentPage)}
      >
        <MotionContext.Provider value={motion}>
          <SeaGlass page={currentPage} onNavigate={handleNavigate}>
            <Suspense fallback={<DelayedPageFallback />}>
              <Page onNavigate={handleNavigate} />
              <RouteHeadingFocus page={currentPage} />
            </Suspense>
          </SeaGlass>
        </MotionContext.Provider>
      </main>
    </div>
  );
}

export default App;
