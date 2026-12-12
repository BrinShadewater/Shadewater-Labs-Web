import { useState, type ReactNode } from 'react';
import { ad, pp } from '@/components/aurora/chrome';
import { releaseLinks, thumbSrcSet, type OpenSourceRelease } from '@/content/openSource';
import { buildPath } from '@/lib/routes';

const examples: Partial<Record<string, { href: string; label: string }>> = {
  'game-asset-pipeline': { href: buildPath('brinespace-asset-case'), label: 'See a BrineSpace room' },
  'webp-me-daddy-skill': { href: buildPath('webp-example'), label: 'Compare four WebP sizes' },
  'shadewater-seo-skill': { href: buildPath('seo-audit-example'), label: 'Check crawler access' },
};

function OfflineDemo({ tool }: { tool: OpenSourceRelease }) {
  const [message, setMessage] = useState('');
  const { guide, folder } = releaseLinks(tool);
  const script = tool.demo.commands.join('\n');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(script);
      setMessage('Copied');
    } catch {
      setMessage('Select the text above and copy it manually.');
    }
  };

  return (
    <details className="tool-demo" onToggle={() => setMessage('')}>
      <summary>Try it offline<span className="sr-only"> with {tool.name}</span></summary>
      <p>
        Extract the ZIP and open a terminal in <code>{folder}</code>.
        {tool.demo.commands.length > 1 && ' Install the dependencies first. Use a new output folder each time.'}
      </p>
      <pre><code>{script}</code></pre>
      <div className="tool-copyCommands">
        <button type="button" onClick={() => void copy()}>{tool.demo.commands.length > 1 ? 'Copy commands' : 'Copy command'}</button>
        <span role="status">{message}</span>
      </div>
      <p><strong>What to expect</strong><br />{tool.demo.result}</p>
      <a className="tool-textLink" href={guide}>{tool.guide.label} <span aria-hidden="true">↗</span></a>
    </details>
  );
}

export function ToolRelease({ tool, share }: { tool: OpenSourceRelease; share: ReactNode }) {
  const { notes, zip } = releaseLinks(tool);
  const example = examples[tool.id];
  return (
    <article
      id={tool.id}
      tabIndex={-1}
      aria-labelledby={`${tool.id}-title`}
      className="pp-releaseCard"
      style={{ ...pp.projectCard, display: 'grid' }}
    >
      <div className="tool-meta">
        <span>{tool.language} {tool.demo.python} · {tool.licence}</span>
        <a href={notes} aria-label={`${tool.name} ${tool.version} release notes`}>
          {tool.version} <span aria-hidden="true">↗</span>
        </a>
      </div>
      <a className="tool-heading" href={tool.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${tool.name} on GitHub`}>
        {tool.thumb && (
          <img
            src={`/${tool.thumb}.webp`}
            srcSet={thumbSrcSet(tool.thumb)}
            sizes="(min-width: 1024px) 320px, (min-width: 640px) 44vw, 90vw"
            alt={tool.thumbAlt ?? ''}
            width={800}
            height={450}
            loading="lazy"
            decoding="async"
          />
        )}
        <h3 id={`${tool.id}-title`} style={pp.projectName}>{tool.name}</h3>
      </a>
      <div>
        <p style={pp.projectBlurb}>{tool.summary}</p>
        {example && <a className="tool-textLink" href={example.href}>{example.label} <span aria-hidden="true">→</span></a>}
      </div>
      <div className="tool-actions">
        <a href={zip} style={ad.btnPrimary} aria-label={`Download ZIP for ${tool.name} ${tool.version}`}>
          <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 2v10m-4-4 4 4 4-4M3 13v4h14v-4" />
          </svg>
          Download ZIP
        </a>
        <a href={tool.url} style={ad.btnGhost} target="_blank" rel="noopener noreferrer" aria-label={`View ${tool.name} on GitHub`}>GitHub <span aria-hidden="true">↗</span></a>
      </div>
      <div className="tool-footer">
        <OfflineDemo tool={tool} />
        {share}
      </div>
    </article>
  );
}
