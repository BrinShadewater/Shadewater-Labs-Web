import { useEffect } from 'react';
import { useGallery } from '@/components/sea/viewerHistory';
import { AuroraPage, type AuroraNavigate } from '@/components/aurora/chrome';
import { MoreFromLab } from '@/components/CaseStudyCard';
import { ShotLink, ShotViewer } from '@/components/sea/ShotViewer';
import { fishMail, futureproofCase, futureproofCompanion } from '@/content/currentProjects';
import { FishMailPreview } from './FishMailPreview';

const screens = [
  {
    ...futureproofCompanion.image,
    title: 'Festival programme',
    focus: { x: .34, y: .51 },
    caption: 'The 2026 programme with day tabs, search and My Plan.',
  },
  {
    ...fishMail.image,
    title: 'FishMail aquarium',
    focus: { x: .34, y: .54 },
    thumbnail: '/fishmail-demo-card-320w.webp',
    caption: 'A fish carries each note across the aquarium to its recipient.',
  },
];

export default function Futureproof({ onNavigate }: { onNavigate: AuroraNavigate }) {
  const [screen, setScreen] = useGallery(screens);
  useEffect(() => {
    const hash = location.hash;
    if (hash === '#futureproof-feature' || hash === '#fishmail-feature' || hash === '#more-from-the-lab') {
      document.getElementById(hash.slice(1))?.closest('section, .related')?.scrollIntoView();
    }
  }, []);
  return (
    <AuroraPage
      theme="ocean"
      active="projects"
      layout="article"
      onNavigate={onNavigate}
      sectionLabel="Futureproof"
      eyebrow="CASE STUDY · VANCOUVER · OCTOBER 28–30, 2026"
      title={futureproofCase.title}
      lede=""
    >
      <FishMailPreview />
      <section className="festival-story" aria-labelledby="futureproof-feature">
        <div className="festival-intro">
          <div>
            <h2 id="futureproof-feature">Planning a day at the festival</h2>
            <p>At Vancouver’s Futureproof Festival in October 2026, attendees could browse each day’s programme, search for speakers and save sessions to <strong>My Plan</strong>. They could sign in to FishMail to send a private note to someone they wanted to meet.</p>
          </div>
          <a className="press" href={futureproofCompanion.link.href}>
            {futureproofCompanion.link.label} <span aria-hidden="true">↗</span>
          </a>
        </div>
        <div className="festival-screens">
          {screens.map((shot, index) => (
            <figure key={shot.src}>
              <ShotLink shot={shot} open={() => setScreen(index)}>
                <img src={shot.src} alt={shot.alt} width={960} height={540} loading="lazy" decoding="async" />
              </ShotLink>
              <figcaption>{shot.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <MoreFromLab page="futureproof" />
      <ShotViewer collection="Futureproof Festival and FishMail" shots={screens} index={screen} select={setScreen} />
    </AuroraPage>
  );
}
