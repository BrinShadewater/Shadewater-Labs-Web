import { useLayoutEffect, useRef, useState } from 'react';
import { AuroraPage, type AuroraNavigate } from '@/components/aurora/chrome';
import { ToolRelease } from '@/components/ToolRelease';
import { Folders, FolderLink, type Folder } from '@/components/sea/Folders';
import { brineSpace, brineSpaceAssetCase, currentProjects, fishMail, futureproofCase, futureproofCompanion } from '@/content/currentProjects';
import { seoAuditExample } from '@/content/seoAuditExample';
import { openSourceReleases, releaseLinks, thumbSrcSet, type OpenSourceRelease } from '@/content/openSource';
import { webpExample } from '@/content/webpExample';
import { buildPath, buildProjectHref, CASE_STUDIES_SECTION_ID, OPEN_SOURCE_SECTION_ID } from '@/lib/routes';

const studies = [
  { ...brineSpaceAssetCase, slug: 'game-asset-pipeline', label: 'Read the asset case study' },
  { ...futureproofCase, slug: futureproofCompanion.id, label: 'Read the festival story' },
  { page: 'webp-example', title: webpExample.title, description: webpExample.description, slug: 'webp-me-daddy-skill', label: 'See a real example' },
  { ...seoAuditExample, slug: 'shadewater-seo-skill', label: 'See a sample audit' },
];
const filters = ['all', ...Array.from(new Set(openSourceReleases.flatMap(release => release.categories))).sort()];

function releaseFolder(release: OpenSourceRelease): Folder {
  const { id, name, summary, thumb, thumbAlt, licence, language, categories, repo, guide, url, task, version } = release;
  const links = releaseLinks(release);
  const study = studies.find(entry => entry.slug === id);
  const github = { href: url, label: 'View on GitHub' };
  return {
    id, name, summary,
    keywords: ['open source', repo, language, licence, task, version, study?.title, ...categories].join(' '),
    plate: id === 'webp-me-daddy-skill' ? 2 : undefined,
    image: thumb ? { src: '/' + thumb + '.webp', srcSet: thumbSrcSet(thumb), alt: thumbAlt || name + ' preview' } : undefined,
    action: study ? { href: buildPath(study.page), label: study.page === brineSpaceAssetCase.page ? 'Read case study' : 'View example' } : github,
    extras: <div className="meta">
      <span>{language} {release.demo.python} · {licence} licence</span>
      <a href={links.zip}>Download ZIP {version}</a>
      {study && <FolderLink action={github} />}
      <FolderLink action={{ href: links.guide, label: guide.label }} />
      <a href={'#' + id}>Release notes &amp; demo</a>
    </div>,
  };
}

// Keep every new release discoverable even when it has no custom preview.
const featured = ['webp-me-daddy-skill', 'shadewater-seo-skill'];
const order = (id: string) => featured.includes(id) ? featured.indexOf(id) : featured.length;
const prototypes = currentProjects.filter(p => p.id !== futureproofCompanion.id);
const projects: Folder[] = [
  {
    ...brineSpace, plate: 0, keywords: 'game underwater survival',
    action: { href: buildPath('brinespace'), label: 'Open project' },
  },
  {
    ...fishMail, plate: 1, keywords: fishMail.category, action: fishMail.link,
    extras: <div className="meta"><a href={buildPath('futureproof')} data-project-click="read-case-study">Preview FishMail →</a></div>,
  },
  {
    ...futureproofCompanion, keywords: futureproofCompanion.category,
    action: { href: buildPath(futureproofCase.page), label: 'Open project', clickAction: 'read-case-study' },
  },
  ...openSourceReleases.map(releaseFolder).sort((a, b) => order(a.id) - order(b.id)),
  ...prototypes.map(p => ({
    ...p, keywords: p.category, extras: <p>{p.detail}</p>,
    fallback: p.id === 'eink-device' && <div className="hardware"><span>E-ink</span><span>ESP32</span></div>,
  })),
];

function categoryURL(url: URL, category: string) {
  if (category === 'all') url.searchParams.delete('category');
  else url.searchParams.set('category', category);
  url.hash = OPEN_SOURCE_SECTION_ID;
  return url;
}

function ShareLink({ path, name }: { path: string; name?: string }) {
  const [feedback, setFeedback] = useState<'copied' | 'manual' | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const href = typeof window === 'undefined' ? path : new URL(path, window.location.origin).href;
  async function copy() {
    try {
      await navigator.clipboard.writeText(href);
      setFeedback('copied');
    } catch {
      setFeedback('manual');
    }
  }
  useLayoutEffect(() => {
    if (feedback === 'manual' && document.activeElement === trigger.current) input.current?.focus();
  }, [feedback]);
  return (
    <div className="folder-copy">
      <button type="button" ref={trigger} aria-label={name ? 'Copy link to ' + name : undefined} onClick={event => {
        event.currentTarget.focus({ preventScroll: true });
        void copy();
      }}>
        {feedback === 'copied' ? 'Link copied' : name ? 'Copy link' : 'Copy this view'}
      </button>
      <span className="sr-only" role="status">{feedback === 'copied' && 'Link copied.'}</span>
      {feedback === 'manual' && <label>Select the link and use your device’s Copy command.
        <input type="url" readOnly ref={input} value={href} aria-label={name ? 'Project URL for ' + name : 'Filtered tools URL'}
               onFocus={event => event.currentTarget.select()} />
      </label>}
    </div>
  );
}

function ProjectIndex() {
  const index = useRef<HTMLDetailsElement>(null);
  const [category, setCategory] = useState('all');
  const [target, setTarget] = useState('');

  useLayoutEffect(() => {
    let restore = 0;
    function follow() {
      cancelAnimationFrame(restore);
      const slug = window.location.hash.slice(1);
      const release = openSourceReleases.find(r => r.id === slug);
      const params = new URLSearchParams(window.location.search);
      const requested = params.get('category') || 'all';
      const filter = filters.includes(requested) && (!release || release.categories.includes(requested)) ? requested : 'all';
      // A task can lead outside the current filter. Keep Back on the filtered
      // view, but don't carry a conflicting category into a case-study return.
      if (release && filter !== requested) {
        const url = new URL(location.href);
        url.searchParams.delete('category');
        history.replaceState(history.state, '', url);
      }
      setCategory(filter);
      const source = history.state?.indexSource;
      const section = source ? document.getElementById(source.section) : null;
      if (section && index.current?.contains(section)) {
        index.current.open = true;
        setTarget('');
        // Wait for the filter to render and native Back to restore scrolling.
        restore = requestAnimationFrame(() => {
          if (history.state?.indexSource?.detail !== source.detail) return;
          const link = Array.from(section.querySelectorAll<HTMLAnchorElement>('a[href]'))
            .find(a => a.origin === location.origin && a.pathname === source.detail);
          const anchor = link ?? section;
          anchor.focus({ preventScroll: true });
          anchor.scrollIntoView({ block: 'center', behavior: 'instant' });
          history.replaceState({ ...history.state, indexSource: undefined }, '');
        });
        return;
      }
      const id = slug || (filter === 'all' || params.has('item') ? '' : OPEN_SOURCE_SECTION_ID);
      if (id && index.current && (release || index.current.contains(document.getElementById(id)))) {
        index.current.open = true;
        setTarget(id);
      } else setTarget('');
    }
    follow();
    window.addEventListener('popstate', follow);
    window.addEventListener('hashchange', follow);
    return () => {
      cancelAnimationFrame(restore);
      window.removeEventListener('popstate', follow);
      window.removeEventListener('hashchange', follow);
    };
  }, []);

  useLayoutEffect(() => {
    if (!target) return;
    const el = document.getElementById(target);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'start' });
  }, [target]);

  function filter(next: string) {
    if (next === category) return;
    // Filtering the index leaves the visitor's separate folder selection intact.
    // The copy action below still shares just the category and section.
    window.history.pushState(window.history.state, '', categoryURL(new URL(window.location.href), next));
    setCategory(next);
    setTarget('');
  }

  const visible = openSourceReleases.filter(release => category === 'all' || release.categories.includes(category));
  const path = buildPath('projects') + (category === 'all' ? '' : '?category=' + encodeURIComponent(category)) + '#' + OPEN_SOURCE_SECTION_ID;
  return (
    <details ref={index} className="project-index" open={typeof window === 'undefined' || undefined}>
      <summary>Full project index<span className="filter-label"> &amp; tool filters</span></summary>
      <p>Projects from the lab. Play a demo, read a case study, browse open-source tools, or explore prototypes and handoffs.</p>
      <nav className="index-links" aria-label="On this page">
        <a href="#play-and-explore">Play &amp; explore</a>
        <a href={'#' + CASE_STUDIES_SECTION_ID}>Case studies &amp; examples</a>
        <a href={'#' + OPEN_SOURCE_SECTION_ID}>Open-source tools</a>
        <a href="#current-projects">Prototypes &amp; handoffs</a>
      </nav>
      <section tabIndex={-1} id="play-and-explore" aria-labelledby="play-and-explore-heading">
        <h2 id="play-and-explore-heading">Play &amp; explore</h2>
        {[brineSpace, fishMail].map(item => (
          <article key={item.id} tabIndex={-1} id={item.id} className="reference" aria-labelledby={item.id + '-heading'}>
            <h3 id={item.id + '-heading'}>{item.name}</h3>
            <div><p>{item.summary}</p><p>{item.detail}</p>
              <div className="index-links">
                {item.id === brineSpace.id ? <>
                  <a href={item.url} data-project-click="play-brinespace">Download BrineSpace ↗</a>
                  <a href={buildPath('brinespace')}>Project details →</a>
                </> : <>
                  <FolderLink action={item.link} />
                  <a href={buildPath('futureproof')} data-project-click="read-case-study">Read the case study →</a>
                </>}
              </div>
            </div>
          </article>
        ))}
      </section>
      <section tabIndex={-1} id={CASE_STUDIES_SECTION_ID} aria-labelledby="case-studies-heading">
        <h2 id="case-studies-heading">Case studies &amp; examples</h2>
        {studies.map(study => <article key={study.page} className="reference">
          <h3>{study.title}</h3>
          <div><p>{study.description}</p>
            <a href={buildPath(study.page)} data-project-click={study.page === 'futureproof' ? 'read-case-study' : undefined}>{study.label} →</a>
          </div>
        </article>)}
      </section>
      <section tabIndex={-1} id={OPEN_SOURCE_SECTION_ID} aria-labelledby="open-source-heading">
        <h2 id="open-source-heading">Open-source tools</h2>
        <nav aria-labelledby="tool-tasks-heading" className="tool-tasks">
          <h3 id="tool-tasks-heading">Choose a tool by task</h3>
          <div className="index-links">
            {openSourceReleases.map(({ id, task }) => (
              <a key={id} href={'#' + id}>{task} <span aria-hidden="true">↓</span></a>
            ))}
          </div>
        </nav>
        <div role="group" aria-label="Filter open-source tools" className="index-filters">
          {filters.map(f => <button type="button" key={f} aria-pressed={category === f} aria-controls="open-source-results"
                                   onClick={() => filter(f)}>{f}</button>)}
        </div>
        <div className="index-links index-results">
          <span role="status">{visible.length} {visible.length === 1 ? 'tool' : 'tools'} shown</span>
          <ShareLink key={path} path={path} />
        </div>
        <div id="open-source-results">
          {visible.map(tool => <ToolRelease key={tool.id} tool={tool}
            share={<ShareLink name={tool.name} path={buildProjectHref(tool.id)} />} />)}
        </div>
      </section>
      <section id="current-projects" tabIndex={-1} aria-labelledby="current-projects-heading">
        <h2 id="current-projects-heading">Prototypes &amp; handoffs</h2>
        {currentProjects.map(project => (
          <article key={project.id} id={project.id} tabIndex={-1} className="reference" aria-labelledby={project.id + '-heading'}>
            <div><h3 id={project.id + '-heading'}>{project.name}</h3><p>{project.status}</p></div>
            <div>
              <p>{project.summary}</p><p>{project.detail}</p>
              {'link' in project && <div className="index-links"><FolderLink action={project.link} />
                <a href={buildPath('futureproof')} data-project-click="read-case-study">Read the case study →</a></div>}
            </div>
          </article>
        ))}
      </section>
    </details>
  );
}

export default function Projects({ onNavigate }: { onNavigate: AuroraNavigate }) {
  return (
    <AuroraPage active="projects" theme="ocean" onNavigate={onNavigate}
                sectionLabel="Projects" eyebrow="" title="Projects" lede="">
      <Folders title="Projects" items={projects} />
      <ProjectIndex />
    </AuroraPage>
  );
}
