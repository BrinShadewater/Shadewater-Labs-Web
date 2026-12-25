import { MoreFromLab } from '@/components/CaseStudyCard';
import { ReadingBar } from '@/components/sea/ReadingBar';
import { ProjectReturn } from '@/components/sea/ProjectReturn';
import { useGallery } from '@/components/sea/viewerHistory';
import { ShotLink, ShotViewer } from '@/components/sea/ShotViewer';
import { ad, type AuroraNavigate } from '@/components/aurora/chrome';
import devLog from '@/content/brinespace-dev-log.json';
import { brineSpace } from '@/content/currentProjects';
import { buildPath, buildProjectHref, PAGE_HEADING_ID, BRINESPACE_DOWNLOAD_HEADING_ID as downloadHeadingId } from '@/lib/routes';

const expeditionHeadingId = 'expedition-heading';
const devLogHeadingId = 'dev-log';
const logDateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});
const screenshotPath = '/brinespace-050';

const gallery = [
  { id: 'vessari', title: 'Vessari boarding', focus: { x: .345, y: .53 },
    alt: 'A Vessari boarder inside the station beside BRINE’s core.' },
  { id: 'recovery-console', title: 'Recovery Console', focus: { x: .714, y: .45 },
    alt: 'The Windows 0.5.0 title screen with Continue Loop and a lit recovery chamber.' },
  { id: 'studio', title: 'Room Layout Studio', focus: { x: .40, y: .47 },
    alt: 'The Studio shows the layout of a crew habitat and a tray of furnishings.' },
] as const;

const expedition = [
  {
    id: 'draft',
    title: 'Draft a room',
    focus: { x: .41, y: .74 },
    alt: 'Three room cards below a small station built around its central core.',
    caption: 'Every hand gives you a different set of blueprints. Compare the cost and what each room produces, then rotate your choice to match an open doorway. A room you can afford now may be more useful than the one you were waiting for.',
    detail: 'The hand offers a Mining Drone Bay, a Hydroponics Bay, and a Current Turbine.'
  },
  {
    id: 'station',
    title: 'Keep the station running',
    focus: { x: .41, y: .65 },
    alt: 'An expanded underwater station with room details open and resource gauges along the top.',
    caption: 'Expansion changes the balance of power, oxygen, water, and food. Recover crew, put drones to work, and look for rooms that support each other. The Desalination Unit, for example, gives you another way to make water if you can supply the power.',
    detail: 'The Solar Array card and inspector show how the room contributes power.'
  },
  {
    id: 'archive',
    title: 'Archive the expedition',
    focus: { x: .35, y: .37 },
    alt: 'The Expedition Archived report showing Archived Data rewards and a link to upgrades.',
    caption: 'End an expedition to see what you earned. Archived Data carries forward, so you can unlock blueprints, crew, and companions before you draw your next hand.',
    detail: 'The report shows 21 Archived Data earned and the Parts Passage pattern stabilized.'
  },
] as const;

const screenshots = [
  { ...brineSpace.image, title: 'Station view', focus: { x: .38, y: .52 }, thumbnail: `${screenshotPath}/overview-320w.webp` },
  ...[...expedition, ...gallery].map(shot => ({
    ...shot, src: `${screenshotPath}/${shot.id}.webp`, thumbnail: `${screenshotPath}/${shot.id}-640w.webp`,
  })),
];

const sections = [
  [downloadHeadingId, 'Before you download'],
  ['brine-release-heading', 'Release notes'],
  [expeditionHeadingId, 'Expedition guide'],
  ['brine-gallery-heading', 'Gallery'],
  [devLogHeadingId, 'Dev Log'],
  ['brinespace-start-heading', 'Start a new loop'],
  ['brinespace-feedback-heading', 'Feedback'],
  ['brinespace-pipeline-heading', 'Tools'],
] as const;

export default function BrineSpace(_props: { onNavigate: AuroraNavigate }) {
  const [view, setView] = useGallery(screenshots);


  return (
    <div className="ocean-theme brine-page">
      <ReadingBar page="BrineSpace" sections={sections} />
      <header className="ocean-pageHero brine-hero">
        <div className="brine-wrap">
          <div className="introline">
            <h1 id={PAGE_HEADING_ID} tabIndex={-1}>BrineSpace</h1>
            <ProjectReturn className="brine-back" />
          </div>
          <div className="brine-hero-grid">
            <div>
              <p className="brine-kicker">Card-driven colony builder</p>
              <p className="brine-intro">{brineSpace.installIntro}</p>
              <div className="brine-actions">
                <a href={brineSpace.url} data-project-click="play-brinespace" className="press">
                  Download on itch.io <span aria-hidden="true">↗</span>
                </a>
                <div className="brine-jump-links">
                  <a href={`#${downloadHeadingId}`} className="brine-text-link">Check platform details <span aria-hidden="true">↓</span></a>
                  <a href={`#${expeditionHeadingId}`} className="brine-text-link">See how it plays <span aria-hidden="true">↓</span></a>
                  <a href={`#${devLogHeadingId}`} className="brine-text-link">Read the Dev Log <span aria-hidden="true">↓</span></a>
                </div>
              </div>
            </div>
            <figure className="brine-hero-art">
              <ShotLink shot={screenshots[0]} open={() => setView(0)}>
                <img
                  src={brineSpace.image.src}
                  srcSet={brineSpace.image.srcSet}
                  sizes="(max-width: 768px) calc(100vw - 40px), (max-width: 1180px) 52vw, 600px"
                  width={brineSpace.image.width}
                  height={brineSpace.image.height}
                  alt={brineSpace.image.alt}
                  fetchPriority="high"
                  decoding="async"
                />
              </ShotLink>
              <figcaption><span>Station view</span><span>Windows {brineSpace.windows.version}</span></figcaption>
            </figure>
          </div>
          <section className="brine-download-notes" aria-labelledby={downloadHeadingId}>
            <h2 id={downloadHeadingId} tabIndex={-1}>Before you download</h2>
            <div className="brine-platforms">
              <section aria-labelledby="brine-windows-heading">
                <h3 id="brine-windows-heading">Windows {brineSpace.windows.version} <span>{brineSpace.windows.downloadSize}</span></h3>
                <p className="brine-platform-status">Signed 64-bit release</p>
                <ol>
                  <li>Install through the itch app, or download <code>brinespace-windows.zip</code> and extract the entire ZIP.</li>
                  <li>Keep <code>BrineSpace.exe</code> and <code>BrineSpace.pck</code> together. Open the EXE from the extracted folder.</li>
                  <li>Use <strong>Continue Loop</strong> to resume a checkpoint from Windows 0.4.0 RC1.</li>
                </ol>
                <p>The game runs offline and uses about {brineSpace.windows.installSize} after extraction. The ZIP includes <code>Docs/TROUBLESHOOTING.txt</code>.</p>
              </section>
              <section aria-labelledby="brine-mac-heading">
                <h3 id="brine-mac-heading">macOS {brineSpace.mac.version} <span>{brineSpace.mac.downloadSize}</span></h3>
                <p className="brine-platform-status">Signed and notarized preview</p>
                <ol>
                  <li>Download <code>brinespace-mac-alpha.zip</code> from itch.io and extract it.</li>
                  <li>Open the extracted BrineSpace app. Keep the app bundle intact.</li>
                </ol>
                <p>Tested on Apple M4. The download includes Intel binaries, and testing on physical Intel Macs is still pending.</p>
                <p>Large stations can use several gigabytes of memory and may stutter, especially at higher simulation speeds.</p>
              </section>
              <section aria-labelledby="brine-ipad-heading">
                <h3 id="brine-ipad-heading">iPad</h3>
                <p className="brine-platform-status">No public download</p>
                <p>There’s no announced iPad release date.</p>
              </section>
            </div>
          </section>
          <section className="brine-release-notes" aria-labelledby="brine-release-heading">
            <h2 id="brine-release-heading" tabIndex={-1}>What’s new in Windows {brineSpace.windows.version}</h2>
            <ul>
              <li><strong>Vessari encounters.</strong> Power exterior floodlights to repel scouts. Defend the hull, respond to boarding, and contain infestations left after a breach.</li>
              <li><strong>Recovery Console.</strong> Continue Loop, the Codex, Meta Progression, and Room Layout Studio share the new title screen.</li>
              <li><strong>Refined crew animation.</strong> The crew has updated movement, work, and reaction animations.</li>
              <li><strong>Smaller Windows install.</strong> The complete offline install is about 40% smaller than Windows RC1.</li>
            </ul>
            <a className="brine-text-link" href={brineSpace.releaseNotes}>
              Read the Windows {brineSpace.windows.version} release notes on itch.io <span aria-hidden="true">↗</span>
            </a>
          </section>
        </div>
      </header>

      <article className="brine-wrap brine-content">
        <section aria-labelledby={expeditionHeadingId}>
          <p className="brine-kicker">The gameplay loop</p>
          <h2 id={expeditionHeadingId} tabIndex={-1}>How an expedition works</h2>
          <p className="brine-section-intro">You’re BRINE, a damaged AI core on an underwater station. Draft room cards, connect the station one module at a time, and keep the colony alive.</p>
          <p className="brine-section-intro">These screenshots from Windows {brineSpace.windows.version} show three stages of an expedition, from your first room choice to the report that closes the loop.</p>
          <div className="brine-expedition">
            {expedition.map(({ id, title, alt, caption, detail }, index) => (
              <figure className="brine-step" key={id}>
                <ShotLink shot={screenshots[index + 1]} open={() => setView(index + 1)}>
                  <img
                    src={`${screenshotPath}/${id}.webp`}
                    srcSet={`${screenshotPath}/${id}-640w.webp 640w, ${screenshotPath}/${id}.webp 1200w`}
                    sizes="auto, (max-width: 768px) calc(100vw - 40px), 65vw"
                    width={1200}
                    height={675}
                    alt={alt}
                    loading="lazy"
                    decoding="async"
                  />
                </ShotLink>
                <figcaption>
                  <span className="brine-step-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{title}</h3>
                  <p>{caption}</p>
                  <p className="brine-shot-detail"><strong>Look for</strong> {detail}</p>
                  <a
                    className="brine-text-link brine-shot-link"
                    href={`${screenshotPath}/${id}.webp`}
                    target="_blank"
                    rel="noopener"
                    aria-label={`Open full screenshot for ${title} in a new tab`}
                  >
                    Open full screenshot <span aria-hidden="true">↗</span>
                  </a>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="brine-gallery" aria-labelledby="brine-gallery-heading">
          <h2 id="brine-gallery-heading" tabIndex={-1}>More from Windows {brineSpace.windows.version}</h2>
          <div className="brine-gallery-grid">
            {gallery.map(({ id, title, alt }, index) => (
              <figure key={id}>
                <ShotLink shot={screenshots[index + 1 + expedition.length]} open={() => setView(index + 1 + expedition.length)}>
                  <img
                    src={`${screenshotPath}/${id}.webp`}
                    srcSet={`${screenshotPath}/${id}-640w.webp 640w, ${screenshotPath}/${id}.webp 1200w`}
                    sizes="auto, (max-width: 520px) calc(100vw - 40px), (max-width: 768px) 50vw, 32vw"
                    width={1200}
                    height={675}
                    alt={alt}
                    loading="lazy"
                    decoding="async"
                  />
                </ShotLink>
                <figcaption>
                  <h3>{title}</h3>
                  <a
                    className="brine-text-link brine-shot-link"
                    href={`${screenshotPath}/${id}.webp`}
                    target="_blank"
                    rel="noopener"
                    aria-label={`Open full screenshot for ${title} in a new tab`}
                  >
                    Open full screenshot <span aria-hidden="true">↗</span>
                  </a>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="brine-dev-log" aria-labelledby={devLogHeadingId}>
          <h2 id={devLogHeadingId} tabIndex={-1}>Dev Log</h2>
          <p className="brine-section-intro">Browse BrineSpace’s releases and development builds from 0.4.0 onward. Each entry shows its build status and platforms.</p>
          <div className="brine-log-entries">
            {devLog.map((entry) => (
              <details className="brine-log-entry" key={entry.version}>
                <summary>
                  <span className="brine-log-header">
                    <span className="brine-log-meta">
                      <strong className="brine-log-version">{entry.version}</strong>
                      <span className="brine-log-status" data-status={entry.status}>
                        {entry.status === 'Development' ? 'In development' : entry.status}
                      </span>
                      <time dateTime={entry.date}>{logDateFormat.format(new Date(entry.date))}</time>
                    </span>
                    <span className="brine-log-title">{entry.title}</span>
                    <span className="brine-log-overview">{entry.summary}</span>
                  </span>
                  <span className="brine-log-toggle" aria-hidden="true" />
                </summary>
                <div className="brine-log-body">
                  <p className="brine-log-platforms"><strong>Platforms</strong> {entry.platforms}</p>
                  {entry.sections.map((section) => (
                    <section className="brine-log-group" key={section.title}>
                      <h3>{section.title}</h3>
                      <ul>
                        {section.changes.map((change) => <li key={change}>{change}</li>)}
                      </ul>
                    </section>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </section>

        <div className="brine-notes">
          <section aria-labelledby="brinespace-start-heading">
            <p className="brine-kicker">First run</p>
            <h2 id="brinespace-start-heading" tabIndex={-1}>Start a new loop</h2>
            <ol>
              <li>Find the illustrated <strong>Tutorial Guide</strong> in Settings, either from the title screen or during a run.</li>
              <li>Choose <strong>New Loop</strong>. Check the room card’s cost and line up a door with the station. On Windows, use <kbd>R</kbd> to rotate the room or <kbd>Esc</kbd> to put the card down without placing it.</li>
              <li>Taking a break? Choose <strong>Save &amp; Quit</strong> from the pause menu and use <strong>Continue Loop</strong> to pick up later. <strong>End Expedition</strong> finishes the run and opens the rewards report.</li>
            </ol>
          </section>
          <section aria-labelledby="brinespace-feedback-heading">
            <p className="brine-kicker">Player feedback</p>
            <h2 id="brinespace-feedback-heading" tabIndex={-1}>Help shape the next loop</h2>
            <p>What did you build? Where did you get stuck? What broke?</p>
            <p>If you hit a bug, include your platform, the version and build ID from Credits / Build, and what happened just before it.</p>
            <p><a href="/projects/brinespace/privacy.html" className="brine-text-link">What’s included in a bug report?</a></p>
            <div className="brine-feedback-action">
              <a href={`${brineSpace.url}#comments`} style={ad.btnGhost}>
                Share feedback on itch.io <span aria-hidden="true">↗</span>
              </a>
            </div>
          </section>
          <section className="brine-pipeline-note" aria-labelledby="brinespace-pipeline-heading">
            <p className="brine-kicker">From the lab</p>
            <h2 id="brinespace-pipeline-heading" tabIndex={-1}>Tools built along the way</h2>
            <p>BrineSpace is an AI-assisted game. Alex directs the project and uses AI tools in almost every part of making it, including code, art, and audio.</p>
            <p>The Shadewater Game Asset Pipeline grew out of making BrineSpace’s rooms and characters. It packages reusable tools for planning 2D assets, slicing animation strips, and checking room geometry.</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 20 }}>
              <a href={buildPath('brinespace-asset-case')} className="brine-text-link">
                Read the asset case study <span aria-hidden="true">→</span>
              </a>
              <a href={buildProjectHref('game-asset-pipeline')} className="brine-text-link">
                View the open-source asset pipeline <span aria-hidden="true">→</span>
              </a>
            </div>
          </section>
        </div>
      </article>
      <MoreFromLab page="brinespace" />
      <ShotViewer shots={screenshots} index={view} select={setView} />
    </div>
  );
}
