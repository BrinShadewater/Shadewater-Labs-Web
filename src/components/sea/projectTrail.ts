import { buildPath } from '@/lib/routes';
import featuredProjects from './featured.json';

const folders: Record<string, string> = {
  brinespace: 'brinespace',
  'brinespace-asset-case': 'game-asset-pipeline',
  'webp-example': 'webp-me-daddy-skill',
  'seo-audit-example': 'shadewater-seo-skill',
  futureproof: 'futureproof',
};

type IndexSource = { section: string; detail: string; category: string | null };

// Save the specific index link, since several sections can open the same
// article. The folder search stays private in the existing history entry.
export function rememberIndexLink(link: HTMLAnchorElement) {
  const section = link.closest<HTMLElement>('.project-index section[id]');
  if (!section || !link.pathname.startsWith('/projects/')) return;
  const indexSource: IndexSource = {
    section: section.id, detail: link.pathname,
    category: new URLSearchParams(location.search).get('category'),
  };
  history.replaceState({ ...history.state, indexSource }, '');
}

export function indexHref(source: IndexSource, item?: string) {
  const url = new URL(buildPath('projects'), location.origin);
  if (item) url.searchParams.set('item', item);
  if (source.category) url.searchParams.set('category', source.category);
  url.hash = source.section;
  return url.pathname + url.search + url.hash;
}

export function projectFolder(page: string): string | undefined {
  const state = typeof window !== 'undefined' && history.state;
  if (page === 'labs') return featuredProjects[state?.featured?.index]?.folder;
  const origin = state?.projectOrigin;
  if (origin?.path === buildPath(page) && origin.item) return origin.item;
  return folders[page];
}

// Only the folder belongs in a shared URL. Search text and image choices stay in this tab.
export function visit(current: string, next: URL) {
  const { featured, folderQuery, projectOrigin } = history.state ?? {};
  if (next.pathname === buildPath('projects')) {
    if (projectOrigin?.path === location.pathname && projectOrigin.indexSource) {
      next.href = new URL(indexHref(projectOrigin.indexSource, projectOrigin.item), next).href;
      return { featured, folderQuery: projectOrigin.query, indexSource: projectOrigin.indexSource };
    }
    const item = projectFolder(current);
    if (item && !(current === 'labs' && item === featuredProjects[0].folder)) {
      next.searchParams.set('item', item);
    }
    return { featured, folderQuery: projectOrigin?.path === location.pathname ? projectOrigin.query : undefined };
  }
  if (!next.pathname.startsWith('/projects/')) return { featured };

  const path = next.pathname;
  if (current === 'projects') {
    const item = new URLSearchParams(location.search).get('item');
    const source = history.state?.indexSource;
    const indexSource = source?.detail === path ? source : undefined;
    return { featured, projectOrigin: { path, item, query: folderQuery, direct: true, indexSource } };
  }
  if (current === 'toolkit') {
    return { featured, projectOrigin: { path, toolkit: true, direct: true } };
  }
  if (current === 'labs' && featuredProjects[featured?.index]?.more === path) {
    return { featured, projectOrigin: { path, item: projectFolder(current) } };
  }
  return { featured };
}

// A native fragment jump creates a fresh history entry. Keep the origin, but
// never assume its previous entry leads directly back to the project list.
export function keepProjectOrigin() {
  const { featured, projectOrigin } = history.state ?? {};
  if (!featured && !projectOrigin) return;
  const path = location.pathname + location.search;
  // A new anchor entry can be reloaded before the queued hashchange runs.
  // Preserve the return path on traversal, with hashchange as a fallback.
  const save = () => {
    if (history.state || path !== location.pathname + location.search) return;
    history.replaceState({ featured, projectOrigin: projectOrigin && { ...projectOrigin, direct: false } }, '');
  };
  const onTraversal = () => { if (location.hash) save(); };
  const onFragment = (event: HashChangeEvent) => {
    const previous = new URL(event.oldURL);
    if (path === previous.pathname + previous.search) save();
  };
  window.addEventListener('popstate', onTraversal, true);
  window.addEventListener('hashchange', onFragment);
  return () => {
    window.removeEventListener('popstate', onTraversal, true);
    window.removeEventListener('hashchange', onFragment);
  };
}
