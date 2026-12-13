import { useEffect, useRef, useState } from 'react';
import { webpExample } from '@/content/webpExample';
import './WebpCompare.css';

const { source, preview, variants } = webpExample;
const srcSet = variants.map(({ src, width }) => src + ' ' + width + 'w').join(', ');
const fileSize = (bytes: number) => (bytes / 1000).toFixed(1) + ' kB';
type Variant = (typeof variants)[number];

function loadedFile(image: HTMLImageElement) {
  if (!image.complete || !image.naturalWidth || !image.currentSrc) return;
  const path = new URL(image.currentSrc).pathname;
  return variants.find(file => file.src === path);
}

export function WebpCompare() {
  const [split, setSplit] = useState(60);
  const [choice, choose] = useState<Variant>();
  const [loaded, setLoaded] = useState<Variant>();
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    // A cached export can finish loading before the event handler attaches.
    if (image.current) setLoaded(loadedFile(image.current));
  }, [choice]);

  return (
    <div className="webp-bench">
      <figure>
        <div className="webp-view">
          <img key={choice?.src ?? 'auto'} ref={image} {...preview}
            src={choice?.src ?? preview.src}
            srcSet={choice ? undefined : srcSet}
            sizes={choice ? undefined : 'auto, (max-width: 740px) 90vw, 570px'}
            decoding="async" loading="lazy"
            onError={() => { setLoaded(undefined); setFailed(true); }}
            onLoad={event => { setLoaded(loadedFile(event.currentTarget)); setFailed(false); }} />
          <img className="webp-source" src={source.src} alt="" width={source.width} height={source.height}
            style={{ clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' }} />
          <div className="webp-divider" aria-hidden="true" style={{ left: split + '%' }}>
            <span>‹ ›</span>
          </div>
          <input type="range" aria-label="Compare JPEG and WebP" aria-describedby="compare-help"
            aria-valuetext={split + '% JPEG, ' + (100 - split) + '% WebP'}
            value={split} onChange={event => setSplit(event.currentTarget.valueAsNumber)} />
        </div>
        <figcaption>
          <a href={source.src}>JPEG · {fileSize(source.bytes)}</a>
          {loaded ? <a href={loaded.src}>WebP · {fileSize(loaded.bytes)}</a> : <span>WebP</span>}
        </figcaption>
      </figure>
      <div className="webp-control">
        <h2 id="webp-compare" tabIndex={-1}>Original and optimized</h2>
        <p id="compare-help">Drag the divider to compare the JPEG on the left with a WebP on the right. Both show an earlier homepage.</p>
        <fieldset aria-label="WebP width in pixels">
          <legend>WebP width in pixels</legend>
          <div>
            {[undefined, ...variants].map(file => (
              <button type="button" key={file?.width ?? 'auto'} aria-pressed={choice === file}
                onClick={() => {
                  if (file === choice) return;
                  setFailed(false);
                  setLoaded(undefined);
                  choose(file);
                }}>{file?.width ?? 'Auto'}</button>
            ))}
          </div>
        </fieldset>
        <div className="webp-result" role="status" aria-live="polite" aria-atomic="true">
          {loaded ? <>
            <strong>{loaded.width} × {loaded.height} WebP</strong>
            <span>{fileSize(source.bytes - loaded.bytes)} smaller than the JPEG</span>
          </> : failed ? 'Could not load this WebP. Choose another width.' : 'Responsive WebP preview'}
        </div>
      </div>
    </div>
  );
}
