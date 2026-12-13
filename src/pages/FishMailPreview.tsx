import { useContext, useRef, useState, type CSSProperties } from 'react';
import { MotionContext } from '@/lib/motion';
import { fishMail } from '@/content/currentProjects';
import './FishMailPreview.css';

// The FishMail sprite sheet has four 160 × 80 frames per species.
// Reuse the artwork alone. The preview never starts a FishMail session.
const choices = [
  { name: 'Sockeye salmon', row: 11 },
  { name: 'Tiger rockfish', row: 10 },
  { name: 'Albacore tuna', row: 7 },
  { name: 'Lingcod', row: 3 },
];
const sampleNote = 'See you after the talk?';

function Fish({ row }: { row: number }) {
  return <span className="mail-fish" aria-hidden="true" style={{ '--species': row } as CSSProperties} />;
}

function Aquarium() {
  return (
    <>
      <img className="festival-mural" src="/fishmail/assets/festival-ocean-v2-uTZbpE34.webp" alt="" />
      <img className="mail-kelp" src="/fishmail/assets/emerald-kelp-CfQqHSc3.webp" alt="" />
      <img className="mail-grass" src="/fishmail/assets/eelgrass-CvQSCyqR.webp" alt="" />
      <img className="mail-centre" src="/fishmail/assets/space-centre-ornament-CXrOofff.webp" alt="" />
      <img className="mail-coral" src="/fishmail/assets/cold-water-coral-TYDhdfK6.webp" alt="" />
      <img className="mail-lettuce" src="/fishmail/assets/sea-lettuce-6lzUlN20.webp" alt="" />
      <div className="shoal"><Fish row={1} /><Fish row={1} /><Fish row={1} /></div>
      <div className="mail-bubbles">{[0,1,2,3,4,5].map(i => <i key={i} />)}</div>
      <div className="mail-receiver"><Fish row={2} /></div>
    </>
  );
}

type Phase = 'ready' | 'swimming' | 'opened';

export function FishMailPreview() {
  const motion = useContext(MotionContext);
  const windowRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [choice, setChoice] = useState(choices[0]);
  const [phase, setPhase] = useState<Phase>('ready');
  const still = !motion || motion.paused || paused;
  const opened = phase === 'opened';
  const swimming = phase === 'swimming';

  function preview() {
    // If reaching the button pushed the scene off a short screen, bring just
    // the missing part of the aquarium back into view.
    const box = windowRef.current?.getBoundingClientRect();
    if (box && box.top < 0) window.scrollBy({ top: box.top - 12, behavior: 'instant' });
    if (swimming) setPhase('opened');
    else if (still) setPhase(opened ? 'ready' : 'opened');
    else setPhase('swimming');
  }

  return (
    <section className="fishmail-preview" aria-labelledby="fishmail-feature">
      <div ref={windowRef} className="aquarium-window" data-phase={phase} data-still={still}>
        <img className="mail-poster" src={fishMail.image.src} srcSet={fishMail.image.srcSet} sizes="(max-width: 600px) 92vw, 575px" alt={fishMail.image.alt} />
        <div className="mail-water" aria-hidden="true">
          <Aquarium />
          <div className="mail-courier" onAnimationEnd={event => {
            if (event.animationName === 'carry-note' && swimming) setPhase('opened');
          }}>
            <div className="courier-body">
              <Fish row={choice.row} />
              <svg className="sample-envelope" viewBox="0 0 36 27" fill="none" stroke="#213331" strokeWidth="1.8" strokeLinejoin="round">
                <rect x="1" y="1" width="34" height="25" rx="3" fill="#fff1c8" />
                <path d="m2 24 11-10m21 10L23 14" />
                <path d="m2 3 16 14L34 3" fill="#fff7df"/>
                <circle cx="18" cy="15" r="3" fill="#bf573d" strokeWidth="1" />
              </svg>
            </div>
          </div>
          {opened && <div className="mail-bubble">{sampleNote}</div>}
        </div>
        {motion && !motion.paused && <button className="pause-swimmers" type="button" onClick={() => setPaused(!paused)}
          aria-label={paused ? 'Resume aquarium' : 'Pause aquarium'}>
          <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path d={paused ? 'M4 2L18 10 4 18Z' : 'M4 3h4v14H4zM12 3h4v14h-4z'}/>
          </svg>
        </button>}
      </div>
      <div className="mail-desk">
        <h2 id="fishmail-feature">Sending a note through the aquarium</h2>
        <p className="preview-help">Choose a fish to carry a sample note. The preview runs on your device.</p>
        <p className="poster-help">At the festival, a fish carried each note across the aquarium to another attendee’s inbox.</p>
        <fieldset className="mail-choice">
          <legend>Messenger <span aria-hidden="true">{choice.name}</span></legend>
          <div>
            {choices.map(fish => (
              <label key={fish.row} title={fish.name}>
                <input type="radio" name="messenger" aria-label={fish.name} checked={choice === fish}
                  onChange={() => { setChoice(fish); setPhase('ready'); }} />
                <Fish row={fish.row} />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mail-actions">
          <button className="press" type="button" onClick={preview}>
            {swimming ? 'Show note' : opened ? (still ? 'Reset preview' : 'Replay delivery') : 'Preview delivery'}
          </button>
          <a href={fishMail.link.href} data-project-click={fishMail.link.clickAction}>
            {fishMail.link.label} <span aria-hidden="true">↗</span>
          </a>
        </div>
        <p className="mail-status" role="status" aria-atomic="true">
          {opened ? <>Sample note “{sampleNote}”</> : swimming ? (still ? 'Preview paused.' : 'Carrying a sample note…') : 'Join the public demo with a nickname.'}
        </p>
      </div>
    </section>
  );
}
