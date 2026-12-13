import { SeaGlass } from './components/sea/SeaGlass';
import { renderToStaticMarkup } from 'react-dom/server';
import ShadewaterLabs from './pages/ShadewaterLabs';
import Projects from './pages/Projects';
import BrineSpace from './pages/BrineSpace';
import BrineSpaceAssetCase from './pages/BrineSpaceAssetCase';
import WebpExample from './pages/WebpExample';
import SeoAuditExample from './pages/SeoAuditExample';
import Futureproof from './pages/Futureproof';
import Websites from './pages/Websites';
import Toolkit from './pages/Toolkit';
import Research from './pages/Research';
import About from './pages/About';

const pages = {
  labs: ShadewaterLabs,
  projects: Projects,
  brinespace: BrineSpace,
  'brinespace-asset-case': BrineSpaceAssetCase,
  'webp-example': WebpExample,
  'seo-audit-example': SeoAuditExample,
  futureproof: Futureproof,
  websites: Websites,
  toolkit: Toolkit,
  research: Research,
  about: About,
};

/** Build-only rendering of the same components used by the interactive app. */
export function renderRoute(page: string) {
  const Page = pages[page as keyof typeof pages];
  if (!Page) throw new Error(`No prerender component for ${page}`);
  return renderToStaticMarkup(
    <div data-prerender-route={page} data-motion="paused" className="relative min-h-screen flex flex-col">
      <main className="flex-grow"><SeaGlass page={page}><Page onNavigate={() => {}} /></SeaGlass></main>
    </div>,
  );
}
