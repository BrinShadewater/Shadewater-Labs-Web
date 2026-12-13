import { useEffect, useState } from 'react';
import { useGallery } from '@/components/sea/viewerHistory';
import { AuroraPage, type AuroraNavigate } from '@/components/aurora/chrome';
import { MoreFromLab } from '@/components/CaseStudyCard';
import { ShotLink, ShotViewer } from '@/components/sea/ShotViewer';
import { brineSpaceAssetCase } from '@/content/currentProjects';
import { gameAssetPipelineUrl } from '@/content/openSource';
import { buildPath } from '@/lib/routes';
import { layouts, rotationBoard, type IntakeLayout } from '@/content/desalination';
import { RoomLayout } from './RoomLayout';

const sourceArt = {
  title: 'Original wall art',
  src: '/brinespace-desalination-source.webp',
  alt: 'Blue-green pipes, gauges and filter housings flank a plain center panel.',
  width: 1200,
  height: 402,
};
const inGame = {
  ...brineSpaceAssetCase.image,
  title: 'In game · Windows 0.4.0 RC1',
  focus: { x: 0.274, y: 0.695 },
};

export default function BrineSpaceAssetCase({ onNavigate }: { onNavigate: AuroraNavigate }) {
  const [layout, setLayout] = useState<IntakeLayout>(layouts[0]);
  const images = [sourceArt, rotationBoard(layout), inGame];
  const [view, setView] = useGallery(images);

  useEffect(() => {
    // The static page shows the full board. Re-anchor after it becomes the interactive layout.
    const id = location.hash.slice(1);
    if (!['asset-checks', 'asset-source', 'asset-in-game', 'more-from-the-lab'].includes(id)) return;
    document.getElementById(id)?.closest('section, .related')?.scrollIntoView();
  }, []);

  return (
    <AuroraPage
      theme="ocean"
      active="projects"
      layout="article"
      onNavigate={onNavigate}
      sectionLabel="BrineSpace asset case study"
      eyebrow="CASE STUDY · BRINESPACE"
      title={brineSpaceAssetCase.title}
      lede=""
    >
      <RoomLayout layout={layout} onChange={setLayout} openBoard={() => setView(1)} />
      <article className="case-sections room-story">
        <section aria-labelledby="asset-source">
          <h2 id="asset-source">Source art</h2>
          <p>Pipes, gauges and filters at the edges make the wall recognizable at game scale. The middle stays clear so the game can add a doorway when it needs one.</p>
          <figure>
            <ShotLink shot={sourceArt} label="Enlarge original wall art" badge="＋" open={() => setView(0)}>
              <img {...sourceArt} loading="lazy" decoding="async" />
            </ShotLink>
            <figcaption>The original wall, before the door goes in.</figcaption>
          </figure>
        </section>
        <section aria-labelledby="asset-in-game">
          <h2 id="asset-in-game">The finished room in-game</h2>
          <p>Across four layouts, we checked all 12 door approaches and confirmed that the intake side stays closed to traffic. In the station, a neighboring room can block the intake. When that happens, water production stops and the inspector shows why.</p>
          <figure>
            <ShotLink shot={inGame} label="Enlarge the Desalination Unit in the station" badge="＋" open={() => setView(2)}>
              <img {...brineSpaceAssetCase.image} loading="lazy" decoding="async" />
              <i className="station-locator" aria-hidden="true" />
            </ShotLink>
            <figcaption>The Desalination Unit is below and left of the tank in this Windows 0.4.0 RC1 preview.</figcaption>
          </figure>
        </section>
        <div className="room-resources">
          <p>The open-source Shadewater Game Asset Pipeline shows how to plan a room, track its artwork and check the layout.</p>
          <div>
            <a href={gameAssetPipelineUrl} className="press">View on GitHub <span aria-hidden="true">↗</span></a>
            <a href={buildPath('brinespace')}>Back to BrineSpace</a>
          </div>
        </div>
      </article>
      <MoreFromLab page="brinespace-asset-case" />
      <ShotViewer collection="Desalination Unit artwork" shots={images} index={view} select={setView} />
    </AuroraPage>
  );
}
