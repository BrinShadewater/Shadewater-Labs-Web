import CurrentProjects, { PlayableProjects } from '@/components/CurrentProjects';
import { CaseStudyCard } from '@/components/CaseStudyCard';
import { useLayoutEffect, useRef, useState } from 'react';
import { brineSpaceAssetCase, futureproofCase } from '@/content/currentProjects';
import { seoAuditExample } from '@/content/seoAuditExample';
import { openSourceReleases } from '@/content/openSource';
import { ToolRelease } from '@/components/ToolRelease';
import { webpExample } from '@/content/webpExample';
import { buildPath, buildProjectHref, CASE_STUDIES_SECTION_ID, OPEN_SOURCE_SECTION_ID } from '@/lib/routes';
import {
  AuroraPage,
  TG_MUTED,
  ad,
  pp,
} from '@/components/aurora/chrome';
import type { AuroraNavigate } from '@/components/aurora/chrome';

interface ProjectsProps {
  onNavigate: AuroraNavigate;
}

const jumpLinkStyle = { ...ad.btnGhost, padding: '9px 13px', fontSize: 14 };
const filters = ['all', ...Array.from(new Set(openSourceReleases.flatMap((release) => release.categories))).sort()];
function applyCategory(url: URL, filter: string) {
  if (filter === 'all') url.searchParams.delete('category');
  else url.searchParams.set('category', filter);
  url.hash = OPEN_SOURCE_SECTION_ID;
  return url;
}

export default function Projects({ onNavigate }: ProjectsProps) {

  const [activeFilter, setActiveFilter] = useState('all');
  const [linkedSlug, setLinkedSlug] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<{
    key: string;
    manualUrl?: string;
    trigger?: HTMLButtonElement;
  } | null>(null);
  const manualCopyInput = useRef<HTMLInputElement>(null);
  const copyRequestId = useRef(0);

  useLayoutEffect(() => {
    const followLocation = () => {
      const slug = window.location.hash.slice(1);
      const release = openSourceReleases.find((item) => item.id === slug);
      const category = new URLSearchParams(window.location.search).get('category');
      const filter = category && filters.includes(category) ? category : 'all';
      // An exact card link takes precedence over a filter that would hide it.
      setActiveFilter(release && !release.categories.includes(filter) ? 'all' : filter);
      setLinkedSlug(release?.id ?? null);
      if (slug === OPEN_SOURCE_SECTION_ID || slug === CASE_STUDIES_SECTION_ID) {
        // Restore the target after React replaces the prerendered section.
        const section = document.getElementById(slug);
        section?.focus({ preventScroll: true });
        section?.scrollIntoView({ block: 'start' });
      }
    };

    followLocation();
    window.addEventListener('popstate', followLocation);
    window.addEventListener('hashchange', followLocation);
    return () => {
      window.removeEventListener('popstate', followLocation);
      window.removeEventListener('hashchange', followLocation);
    };
  }, []);

  useLayoutEffect(() => {
    if (!linkedSlug) return;
    const card = document.getElementById(linkedSlug);
    card?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: 'start' });
  }, [linkedSlug]);

  useLayoutEffect(() => {
    if (shareFeedback?.manualUrl && document.activeElement === shareFeedback.trigger) {
      manualCopyInput.current?.focus();
    }
  }, [shareFeedback]);

  const copyLink = async (key: string, url: URL, trigger: HTMLButtonElement) => {
    const requestId = ++copyRequestId.current;
    try {
      await navigator.clipboard.writeText(url.href);
      if (requestId === copyRequestId.current) setShareFeedback({ key });
    } catch {
      if (requestId === copyRequestId.current) setShareFeedback({ key, manualUrl: url.href, trigger });
    }
  };

  const manualCopy = (url: string, helpId: string, label: string) => (
    <div style={{ position: 'relative', marginTop: 8, width: '100%' }}>
      <p id={helpId} style={{ color: TG_MUTED, fontSize: 13, marginBottom: 6 }}>
        Automatic copying is unavailable. Select the link and use your device’s Copy command.
      </p>
      <input
        ref={manualCopyInput}
        type="url"
        aria-label={label}
        aria-describedby={helpId}
        readOnly
        value={url}
        onFocus={(event) => event.currentTarget.select()}
        style={{ width: '100%', padding: 8, border: '1px solid currentColor', borderRadius: 6, fontSize: 14 }}
      />
    </div>
  );

  const selectFilter = (filter: string) => {
    if (filter === activeFilter) return;
    const url = applyCategory(new URL(window.location.href), filter);
    window.history.pushState({}, '', url);
    setActiveFilter(filter);
    setLinkedSlug(null);
  };

  const visibleCards =
    activeFilter === 'all' ? openSourceReleases : openSourceReleases.filter((p) => p.categories.includes(activeFilter));

  const resultCount = visibleCards.length;
  const filterLabel = activeFilter === 'seo' ? 'SEO' : activeFilter;
  const viewCopyKey = `view:${activeFilter}`;
  const viewCopied = shareFeedback?.key === viewCopyKey && !shareFeedback.manualUrl;

  const copyViewLink = (trigger: HTMLButtonElement) => {
    const url = applyCategory(new URL(buildPath('projects'), window.location.origin), activeFilter);
    void copyLink(viewCopyKey, url, trigger);
  };

  return (
    <AuroraPage
      active="projects"
      theme="ocean"
      onNavigate={onNavigate}
      sectionLabel="Projects"
      eyebrow="CATALOG"
      title="Projects from the lab."
      lede="Play a demo, read a case study, browse open-source tools, or explore prototypes and handoffs."
    >
      <nav aria-label="On this page" style={{ ...pp.section, paddingTop: 16, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <a href="#play-and-explore" style={jumpLinkStyle}>Play &amp; explore</a>
        <a href={`#${CASE_STUDIES_SECTION_ID}`} style={jumpLinkStyle}>Case studies &amp; examples</a>
        <a href={`#${OPEN_SOURCE_SECTION_ID}`} style={jumpLinkStyle}>Open-source tools</a>
        <a href="#current-projects" style={jumpLinkStyle}>Prototypes &amp; handoffs</a>
      </nav>
      <PlayableProjects />
      <section id={CASE_STUDIES_SECTION_ID} tabIndex={-1} style={pp.section} aria-labelledby="case-studies-heading">
        <h2 id="case-studies-heading" style={pp.sectionTitle}>Case studies &amp; examples</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 390px), 1fr))', gap: 'var(--ad-grid-gap)', marginTop: 16 }}>
          <CaseStudyCard study={brineSpaceAssetCase} />
          <CaseStudyCard study={futureproofCase} clickAction="read-case-study" />
          <CaseStudyCard
            study={{ page: 'webp-example', title: 'Webp Me Daddy', description: webpExample.description, image: webpExample.preview }}
            linkLabel="See the example"
          />
          <CaseStudyCard study={seoAuditExample} linkLabel="See a sample audit" />
        </div>
      </section>
      <section id={OPEN_SOURCE_SECTION_ID} tabIndex={-1} style={pp.section} aria-labelledby="open-source-heading">
        <style>{`
          .pp-projectsGrid { grid-template-columns: minmax(0, 1fr); }
          .pp-taskLinks { display: flex; flex-wrap: wrap; gap: 8px; }
          .pp-releaseCard:focus-visible, .pp-releaseCard:target {
            outline: 2px solid var(--ocean-accent);
            outline-offset: 3px;
          }
          [data-prerender-route] .pp-copyProjectLink, [data-prerender-route] .pp-toolbar { display: none !important; }
          @media (max-width: 639px) {
            .pp-taskLinks { display: grid; grid-template-columns: 1fr 1fr; }
            .pp-taskLinks a { justify-content: space-between; padding-inline: 9px !important; }
          }
          @media (min-width: 640px) {
            .pp-projectsGrid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          }
          @media (min-width: 1024px) {
            .pp-projectsGrid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
          }
          @media (max-width: 768px) {
            .pp-toolbar { flex-direction: column !important; align-items: flex-start !important; }
          }
        `}</style>
        <h2 id="open-source-heading" style={pp.sectionTitle}>Open-source tools</h2>
        <nav aria-labelledby="tool-tasks-heading" style={{ margin: '0 0 16px' }}>
          <h3 id="tool-tasks-heading" style={{ color: 'var(--ad-copy)', fontSize: 16, fontWeight: 650, marginBottom: 8 }}>
            Choose a tool by task
          </h3>
          <div className="pp-taskLinks">
            {openSourceReleases.map(({ id, task }) => (
              <a key={id} href={`#${id}`} style={jumpLinkStyle}>
                {task} <span aria-hidden="true">↓</span>
              </a>
            ))}
          </div>
        </nav>
        <div style={pp.toolbar} className="pp-toolbar">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 12px' }}>
            <p role="status" aria-atomic="true" style={{ ...pp.toolbarChip, margin: 0 }}>
              {resultCount} {resultCount === 1 ? 'tool' : 'tools'} shown
              <span className="sr-only">
                {activeFilter === 'all' ? ' across all categories.' : ` for ${filterLabel}.`}
              </span>
            </p>
            <button
              type="button"
              className="pp-copyProjectLink"
              onClick={(event) => copyViewLink(event.currentTarget)}
              style={{ ...pp.filterPill, fontWeight: 500 }}
            >
              {viewCopied ? 'Link copied' : 'Copy this view'}
            </button>
          </div>
          <div role="group" aria-label="Filter open-source tools" style={pp.toolbarFilters}>
            {filters.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={activeFilter === f}
                aria-controls="open-source-results"
                onClick={() => selectFilter(f)}
                style={{
                  ...pp.filterPill,
                  ...(activeFilter === f ? pp.filterActive : null),
                  userSelect: 'none',
                }}
              >
                {f}
              </button>
            ))}
          </div>
          {shareFeedback?.key === viewCopyKey && shareFeedback.manualUrl && manualCopy(shareFeedback.manualUrl, 'view-copy-help', 'Filtered tools URL')}
        </div>

        <p className="sr-only" role="status">
          {viewCopied ? 'Link copied.' : shareFeedback && !shareFeedback.manualUrl && !shareFeedback.key.startsWith('view:') && 'Project link copied.'}
        </p>
        <div id="open-source-results" style={{ ...pp.projectsGrid, rowGap: 0 }} className="pp-projectsGrid">
          {visibleCards.map((tool) => (
            <ToolRelease
              key={tool.id}
              tool={tool}
              share={<>
                <button
                  type="button"
                  className="pp-copyProjectLink"
                  aria-label={`Copy link to ${tool.name}`}
                  onClick={(event) => void copyLink(tool.id, new URL(buildProjectHref(tool.id), window.location.origin), event.currentTarget)}
                >
                  Copy link {shareFeedback?.key === tool.id && !shareFeedback.manualUrl && <span aria-hidden="true">✓</span>}
                </button>
                {shareFeedback?.key === tool.id && shareFeedback.manualUrl && manualCopy(shareFeedback.manualUrl, `${tool.id}-copy-help`, `Project URL for ${tool.name}`)}
              </>}
            />
          ))}
        </div>
      </section>
      <CurrentProjects showCaseStudy />
    </AuroraPage>
  );
}
