import { MoreFromLab } from '@/components/CaseStudyCard';
import { useState } from 'react';
import { ReadingBar } from '@/components/sea/ReadingBar';
import { WebpCompare } from './WebpCompare';
import { AuroraPage, TG_MUTED, pp, type AuroraNavigate } from '@/components/aurora/chrome';
import { webpExample } from '@/content/webpExample';
import { buildPath, buildProjectHref, LABS_ORIGIN } from '@/lib/routes';

const sections = [
  ['webp-example-files', 'Exported files'],
  ['webp-example-browser-selection', 'Browser tests'],
  ['webp-example-html', 'Responsive HTML'],
] as const;

const { title, preview, variants } = webpExample;
const snippetSrcSet = variants.map(({ src, width }) => `${LABS_ORIGIN}${src} ${width}w`).join(',\n    ');
const htmlSnippet = `<img
  src="${LABS_ORIGIN}${preview.src}"
  srcset="
    ${snippetSrcSet}"
  sizes="(max-width: 440px) calc(100vw - 40px), 400px"
  width="${preview.width}"
  height="${preview.height}"
  alt="${preview.alt}"
  style="width: min(calc(100vw - 40px), 400px); max-width: 100%; height: auto;"
>`;
const formatSize = (bytes: number) => `${(bytes / 1000).toFixed(1)} kB`;
const cellStyle = { padding: '10px 8px', borderBottom: 'var(--ad-card-border)', textAlign: 'left' } as const;
const tableStyle = { width: '100%', borderCollapse: 'collapse', color: 'var(--ad-copy)', fontSize: 14 } as const;
const fileLinkStyle = { color: 'var(--ocean-accent)', textDecoration: 'underline', textUnderlineOffset: 3 } as const;

// Fresh Chromium 145 contexts at each viewport and DPR. File widths come from
// currentSrc after decoding and a successful image response. Preview widths are rounded.
const browserMeasurements = [
  { viewport: 360, previewWidth: 306, density: 1, fileWidth: 320 },
  { viewport: 360, previewWidth: 306, density: 2, fileWidth: 768 },
  { viewport: 360, previewWidth: 306, density: 3, fileWidth: 800 },
  { viewport: 390, previewWidth: 335, density: 1, fileWidth: 480 },
  { viewport: 390, previewWidth: 335, density: 2, fileWidth: 768 },
  { viewport: 640, previewWidth: 528, density: 1, fileWidth: 768 },
  { viewport: 768, previewWidth: 672, density: 1, fileWidth: 768 },
  { viewport: 768, previewWidth: 672, density: 2, fileWidth: 800 },
  { viewport: 1024, previewWidth: 494, density: 1, fileWidth: 768 },
  { viewport: 1440, previewWidth: 625, density: 1, fileWidth: 768 },
  { viewport: 1440, previewWidth: 625, density: 2, fileWidth: 800 },
] as const;
const filePathsByWidth = new Map(variants.map(({ width, src }) => [width, src]));

export default function WebpExample({ onNavigate }: { onNavigate: AuroraNavigate }) {
  const [copyStatus, setCopyStatus] = useState('');
  const copyHtml = async () => {
    try {
      await navigator.clipboard.writeText(htmlSnippet);
      setCopyStatus('HTML copied.');
    } catch {
      setCopyStatus('Select the HTML below and copy it manually.');
    }
  };

  return (
    <AuroraPage theme="ocean" layout="article" active="projects" onNavigate={onNavigate} sectionLabel="Webp Me Daddy example" eyebrow="WORKED EXAMPLE · IMAGE OPTIMIZATION" title={title} lede="">
      <ReadingBar page="WebP" sections={sections} />
      <article className="webp-article">
        <WebpCompare />
        <nav className="webp-shortcuts" aria-label="Example files">
          <a className="press" href="#webp-example-html">Get the HTML ↓</a>
          <a href="/webp-example/webp-me-daddy-example.zip" download>Download ZIP ↓</a>
          <a href="#webp-example-browser-selection">Browser tests ↓</a>
        </nav>
        <section aria-labelledby="webp-example-files" style={{ marginTop: 32 }}>
          <h2 tabIndex={-1} id="webp-example-files" style={pp.sectionTitle}>The exported files</h2>
          <p style={pp.projectBlurb}>Webp Me Daddy exported four sizes from a {webpExample.source.width} × {webpExample.source.height} JPEG. Choose Auto above to let your browser select a file. The <code>srcset</code> lists available widths and <code>sizes</code> describes the space for the image.</p>
          <table aria-labelledby="webp-example-files" style={tableStyle}>
            <thead>
              <tr><th scope="col" style={cellStyle}>WebP dimensions</th><th scope="col" style={cellStyle}>File size</th><th scope="col" style={cellStyle}>Example use</th></tr>
            </thead>
            <tbody>
              {variants.map(({ src, width, height, bytes, use }) => (
                <tr key={width}>
                  <th scope="row" style={cellStyle}><a href={src} style={fileLinkStyle}>{width} × {height}</a></th>
                  <td style={{ ...cellStyle, whiteSpace: 'nowrap' }}>{formatSize(bytes)}</td>
                  <td style={cellStyle}>{use}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ color: TG_MUTED, fontSize: 14, marginTop: 12 }}>These are the sizes from this run. The best file for a visitor depends on the display width and pixel density.</p>
        </section>
        <section aria-labelledby="webp-example-browser-selection" style={{ marginTop: 32 }}>
          <h2 tabIndex={-1} id="webp-example-browser-selection" style={pp.sectionTitle}>Which WebP did the browser load?</h2>
          <p id="webp-example-browser-method" style={{ ...pp.projectBlurb, maxWidth: '65ch', marginBottom: 12 }}>
            We tested Auto in a fresh Chromium 145 session for each viewport width and device pixel ratio (DPR), then checked the image URL the browser loaded. Viewport and preview widths are in CSS pixels.
          </p>
          <table aria-labelledby="webp-example-browser-selection" aria-describedby="webp-example-browser-method" style={tableStyle}>
            <thead>
              <tr>
                <th scope="col" style={cellStyle}>Viewport</th>
                <th scope="col" style={cellStyle}>Preview</th>
                <th scope="col" style={cellStyle}>DPR</th>
                <th scope="col" style={cellStyle}>WebP loaded</th>
              </tr>
            </thead>
            <tbody>
              {browserMeasurements.map(({ viewport, previewWidth, density, fileWidth }) => (
                <tr key={`${viewport}-${density}`}>
                  <th scope="row" style={cellStyle}>{viewport} px</th>
                  <td style={cellStyle}>{previewWidth} px</td>
                  <td style={cellStyle}>{density}×</td>
                  <td style={{ ...cellStyle, whiteSpace: 'nowrap' }}><a href={filePathsByWidth.get(fileWidth)} style={fileLinkStyle}>{fileWidth}w WebP</a></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ color: TG_MUTED, fontSize: 14, marginTop: 12 }}>
            A larger display or higher pixel density can lead to a wider file. Some browsers reuse a larger file from the cache. Choose Auto in the comparison above to see the file your browser loaded.
          </p>
        </section>
        <section aria-labelledby="webp-example-html" style={{ marginTop: 32 }}>
          <h2 tabIndex={-1} id="webp-example-html" style={pp.sectionTitle}>Use responsive WebP images with <code>srcset</code> and <code>sizes</code></h2>
          <p style={{ ...pp.projectBlurb, maxWidth: '65ch' }}>
            This example uses a card up to 400 pixels wide, with 20 pixels of space on each side on narrow screens. If you host the files yourself, replace the image URLs and adjust <code>sizes</code> to match your layout.
          </p>
          <p style={{ ...pp.projectBlurb, maxWidth: '65ch' }}>
            At a 360 px viewport, the copied snippet gives the image 320 CSS pixels of space. At 2× pixel density, that calls for about 640 image pixels. The on-page preview uses its own layout, so use the measurements above for that preview.
          </p>
          <p style={{ ...pp.projectBlurb, maxWidth: '65ch' }}>
            The ZIP includes the original JPEG, all four WebPs, and a standalone demo. Unzip it and open <code>index.html</code> to try the example offline.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px 14px', marginTop: 16 }}>
            <a href="/webp-example/webp-me-daddy-example.zip" download className="example-download">Download example files <span aria-hidden="true">↓</span></a>
            <button type="button" className="webp-copy-html press" onClick={() => void copyHtml()}>Copy HTML</button>
            <span role="status" style={{ color: TG_MUTED, fontSize: 14 }}>{copyStatus}</span>
          </div>
          <pre style={{ ...pp.projectCard, display: 'block', padding: 16, marginTop: 12, color: 'var(--ad-copy)', fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}><code>{htmlSnippet}</code></pre>
        </section>
        <p style={{ ...pp.projectBlurb, marginTop: 24 }}>
          See how we used this page to <a href={buildPath('seo-audit-example')} className="underline underline-offset-4">test crawler access in the SEO audit</a>.
        </p>
        <a href={buildProjectHref('webp-me-daddy-skill')} className="example-return"><span aria-hidden="true">←</span> Back to Webp Me Daddy</a>
      </article>
      <MoreFromLab page="webp-example" />
    </AuroraPage>
  );
}
