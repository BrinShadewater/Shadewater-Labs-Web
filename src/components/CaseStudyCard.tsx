import { buildPath, buildProjectHref, CASE_STUDIES_SECTION_ID } from '@/lib/routes';
import { board, layouts, roomFrame } from '@/content/desalination';
import station from './sea/study0.svg';
import fish from './sea/study1.svg';
import exportsPlate from './sea/study2.svg';
import './sea/related.css';

const destinations = {
  brinespace: { title: 'BrineSpace', label: 'Survival game', image: station },
  futureproof: { title: 'FishMail', label: 'Festival aquarium', image: fish },
  'webp-example': { title: 'Responsive WebP', label: 'Image export', image: exportsPlate },
  'brinespace-asset-case': { title: 'Making a room', label: 'BrineSpace art' },
  'seo-audit-example': { title: 'Crawler access', label: 'SEO audit' },
};
type Project = keyof typeof destinations;
const related: Record<Project, [Project, Project]> = {
  brinespace: ['futureproof', 'webp-example'],
  'brinespace-asset-case': ['futureproof', 'webp-example'],
  futureproof: ['brinespace-asset-case', 'webp-example'],
  'webp-example': ['seo-audit-example', 'futureproof'],
  'seo-audit-example': ['webp-example', 'brinespace'],
};

function ProjectArt({ page }: { page: Project }) {
  if (page === 'brinespace-asset-case') {
    const { top, width, height } = roomFrame;
    return <svg viewBox="0 0 604 460">
      <path fill="none" stroke="currentColor" strokeWidth="6"
        d="M32 96V32h64m412 0h64v64m0 268v64h-64m-412 0H32v-64" />
      <svg x="126" y="24" width={width} height={height} overflow="hidden"
        viewBox={[layouts[0].left, top, width, height].join(' ')}>
        <image href={board.src} width={board.width} height={board.height} />
      </svg>
    </svg>;
  }
  if (page === 'seo-audit-example') {
    return <svg viewBox="0 0 140 96" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="#f4f1e7">
      <g transform="rotate(-8 64 48)">
        <path fill="currentColor" d="M26 13h74v70H26z" />
        <path d="M23 10h74v70H23zM23 23h74M30 17h3m3 0h3m3 0h3M33 33h48m-48 8h32M33 56h23M33 64h15" />
      </g>
      <g transform="rotate(-42 87 48)">
        <path d="M84 69h6v18h-6z" /><path fill="currentColor" d="M83 73h8v17h-8z" />
        <circle cx="87" cy="46" r="23"/><circle cx="87" cy="46" r="19"/>
        <path d="M77 43v-7h19v7M80 58v-8h13v8M82 36v-5m10 5v-5m-5 13v6" fill="none" />
        <circle cx="87" cy="45" r="4" fill="currentColor" />
      </g>
    </svg>;
  }
  return <img src={destinations[page].image} alt="" loading="lazy" decoding="async" />;
}

export function MoreFromLab({ page }: { page: Project }) {
  return <nav className="related" aria-labelledby="more-from-the-lab">
    <div className="related-heading">
      <h2 id="more-from-the-lab" tabIndex={-1}>More from the lab</h2>
      <a href={buildProjectHref(CASE_STUDIES_SECTION_ID)}>Case studies <span aria-hidden="true">→</span></a>
    </div>
    <div className="related-pair">
      {related[page].map(key => <a className="related-link" key={key} href={buildPath(key)}>
        <span aria-hidden="true" className={'related-art art-' + key}><ProjectArt page={key} /></span>
        <span className="related-copy">
          <small>{destinations[key].label}</small>
          <b>{destinations[key].title}</b>
        </span>
        <svg aria-hidden="true" className="related-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
          <path d="M3 12h17m-7-7 7 7-7 7"/>
        </svg>
      </a>)}
    </div>
  </nav>;
}
