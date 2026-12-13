import { buildPath } from '@/lib/routes';
import './Toolkit.css';
import { tools } from '@/content/tools';
import { AuroraPage, type AuroraNavigate } from '@/components/aurora/chrome';

const examples = [
  {
    route: 'webp-example', title: 'Compare WebP sizes', type: 'Images',
    mark: <><path d="M4 28V6h30v4M9 33V11h30v4"/><rect x="14" y="16" width="30" height="22" rx="2"/>
      <path d="m15 34 9-9 7 7 5-5 7 7"/><circle cx="35" cy="22" r="2.5"/></>,
  },
  {
    route: 'brinespace-asset-case', title: 'Build a BrineSpace room', type: 'Game art',
    mark: <><path d="m24 3 19 10v19L24 42 5 32V13Z"/><path d="m5 13 19 10 19-10M24 23v19M15 8l19 10M15 18 34 8"/>
      <path d="M10 34V23l8 4v11M30 26l8-4v6l-8 4Z"/></>,
  },
  {
    route: 'seo-audit-example', title: 'Check crawler access', type: 'SEO audit',
    mark: <><path d="M21 36H5V5h31v10M5 13h31M10 9h1m4 0h1m4 0h1M10 19h9m-9 6h5"/>
      <circle cx="29" cy="27" r="10"/><path d="m36 34 7 7M25 27l3 3 5-6"/></>,
  },
] as const;

export default function Toolkit({ onNavigate }: { onNavigate: AuroraNavigate }) {
  const categories = Array.from(new Set(tools.map((tool) => tool.category)));

  return (
    <AuroraPage
      theme="ocean"
      active="toolkit"
      onNavigate={onNavigate}
      sectionLabel="Toolkit"
      eyebrow="WHAT WE ACTUALLY USE"
      title="The toolkit."
      lede="Examples from our projects and the tools we use to build them."
    >
      <nav aria-label="Studio examples" className="studio-examples">
        {examples.map(({route, title, type, mark}) => (
          <a key={route} href={buildPath(route)}>
            <svg viewBox="0 0 48 46" width="48" height="46" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{mark}</svg>
            <span><small>{type}</small>{title}</span>
            <span aria-hidden="true">→</span>
          </a>
        ))}
      </nav>
      <h2 className="studio-tools-title">Third-party tools</h2>
      <div className="toolsheet">
        {categories.map((category) => (
          <section key={category}>
            <h3 className="tool-category">{category}</h3>
            {tools.filter((tool) => tool.category === category).map((tool) => (
              <article key={tool.id}>
                <h4>
                  <a href={tool.url} target="_blank" rel="noopener noreferrer">
                    {tool.name} <span aria-hidden="true">↗</span>
                  </a>
                </h4>
                <p>{tool.use}</p>
                {tool.caveat && <p><strong>Caveat</strong> {tool.caveat}</p>}
              </article>
            ))}
          </section>
        ))}
      </div>
      <p className="tools-note">
        We use these tools in the studio. There are no affiliate links or sponsorships.
      </p>
    </AuroraPage>
  );
}
