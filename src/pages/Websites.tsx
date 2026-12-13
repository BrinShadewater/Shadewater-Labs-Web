import { AuroraPage, type AuroraNavigate } from '@/components/aurora/chrome';
import { Folders, FolderLink, type Folder } from '@/components/sea/Folders';
import { managedWebsites } from '@/content/websites';

const sites: Folder[] = managedWebsites.map(site => {
  const base = '/' + (site.id === 'strangeharvestmovie' ? 'strangeharvest' : site.id) + 'webthumb';
  const previousDesign = site.id === 'shadewaterlabs';
  return {
    id: site.id, name: site.name, summary: site.description, status: site.status,
    keywords: [site.role, site.status, site.url].join(' '),
    action: site.status === 'Unavailable' ? undefined : { href: site.url, label: 'Visit site' },
    image: {
      src: base + '.webp',
      srcSet: [320, 480, 768].map(w => base + '-' + w + 'w.webp ' + w + 'w').join(', ') + ', ' + base + '.webp 800w',
      alt: previousDesign ? 'Earlier Shadewater Labs homepage' :
        site.name + (site.status === 'Unavailable' ? ' archived preview' : ' homepage'),
    },
    extras: <div className="meta"><span>{site.role}</span>
      {previousDesign && <span>Previous design</span>}
      {site.status !== 'Unavailable' && <span>{new URL(site.url).hostname}</span>}
    </div>,
  };
});

export default function Websites({ onNavigate }: { onNavigate: AuroraNavigate }) {
  return (
    <AuroraPage active="websites" theme="ocean" onNavigate={onNavigate}
                sectionLabel="Websites" eyebrow="" title="Websites" lede="">
      <Folders title="Websites" items={sites} />
      <section className="site-directory" aria-label="Website directory">
        <p>Managed web properties.</p>
        {sites.map(site => <article key={site.id} className="reference">
          <h2 id={'site-' + site.id + '-heading'}>{site.name}</h2>
          <div><p>{site.summary}</p>{site.action ? <FolderLink action={site.action} /> : <strong>{site.status}</strong>}</div>
        </article>)}
      </section>
    </AuroraPage>
  );
}

