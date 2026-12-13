import { useEffect, useRef, useState } from 'react';
import { AuroraPage, type AuroraNavigate } from '@/components/aurora/chrome';
import { openSourceReleases } from '@/content/openSource';
import { buildPath, CONTACT_EMAIL, CONTACT_SECTION_ID } from '@/lib/routes';
import './About.css';

function StudioContact() {
  const contactRef = useRef<HTMLElement>(null);
  const address = useRef<HTMLAnchorElement>(null);
  const [status, setStatus] = useState<'ready' | 'copied' | 'manual'>('ready');

  useEffect(() => {
    const contact = contactRef.current;
    if (contact && window.location.hash === '#' + CONTACT_SECTION_ID) {
      // Restore the fragment target after React replaces the prerendered page.
      contact.focus({ preventScroll: true });
      contact.scrollIntoView();
    }
  }, []);

  useEffect(() => {
    if (status !== 'copied') return;
    const timer = window.setTimeout(() => setStatus('ready'), 3000);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setStatus('copied');
    } catch {
      const selection = window.getSelection();
      if (selection && address.current) {
        const range = document.createRange();
        range.selectNodeContents(address.current);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setStatus('manual');
    }
  }

  const mail = 'mailto:' + CONTACT_EMAIL;
  return (
    <section className="studio-contact" ref={contactRef} id={CONTACT_SECTION_ID}
      aria-labelledby="contact-heading" tabIndex={-1}>
      <h3 className="profile-label" id="contact-heading">Projects &amp; collaborations</h3>
      <a className="studio-email" ref={address} href={mail}>{CONTACT_EMAIL}</a>
      <div className="contact-actions">
        <a className="press" href={mail}>
          <svg aria-hidden="true" viewBox="0 0 22 18" width="19" height="16" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round">
            <rect x="1" y="2" width="20" height="14" rx="2"/>
            <path d="M2 3l9 7 9-7"/>
          </svg>
          Email Alex
        </a>
        <button type="button" onClick={copyEmail} className="copy-address">
          <svg aria-hidden="true" viewBox="0 0 20 22" width="16" height="18" fill="none" stroke="currentColor" strokeWidth="1.65">
            <rect x="6" y="6" width="12" height="14" rx="2"/>
            <path d="M13 4V2H2v13h2"/>
          </svg>
          {status === 'copied' ? 'Copied' : 'Copy email'}
        </button>
      </div>
      <div role="status" aria-live="polite" className={status === 'manual' ? 'manual-copy' : 'sr-only'}>
        {status === 'manual' && 'Copy the address above using your device’s Copy command.'}
        {status === 'copied' && 'Email address copied.'}
      </div>
    </section>
  );
}

export default function About({ onNavigate }: { onNavigate: AuroraNavigate }) {
  return (
    <AuroraPage theme="ocean" active="about" onNavigate={onNavigate} sectionLabel="About"
      eyebrow="ABOUT" title="The person behind the lab." lede="">
      <article className="studio-profile" aria-labelledby="profile-name">
        <div className="profile-intro">
          <figure className="studio-portrait">
            <img
              src="/Alexbiopic.webp"
              srcSet="/Alexbiopic-320w.webp 320w, /Alexbiopic-640w.webp 640w, /Alexbiopic-900w.webp 900w, /Alexbiopic-1200w.webp 1200w, /Alexbiopic.webp 1448w"
              sizes="(max-width: 740px) 92vw, (max-width: 1200px) 520px, 560px"
              alt="Alex Yesilcimen" width={1448} height={1086} loading="eager" decoding="async"
            />
            <figcaption>
              <svg aria-hidden="true" viewBox="0 0 18 22" width="14" height="17" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M9 20S2 13 2 9a7 7 0 0 1 14 0c0 4-7 11-7 11Z"/>
                <circle cx="9" cy="9" r="2.5"/>
              </svg>
              Vancouver, BC
            </figcaption>
          </figure>
          <div className="profile-copy">
            <h2 id="profile-name">Alex Yesilcimen</h2>
            <span className="profile-label">Brin Shadewater online</span>
            <p>Alex is a Vancouver filmmaker, creative technologist and founder of Shadewater Labs.</p>
            <p>He makes games like <a href={buildPath('brinespace')}>BrineSpace</a> and shares the <a href={buildPath('brinespace-asset-case')}>tools behind the artwork</a>.</p>
            <StudioContact />
          </div>
        </div>
        <details className="studio-repos">
          <summary>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7">
              <circle cx="12" cy="12" r="9"/><path d="M12 6v8m0 2v2"/>
            </svg>
            Report a bug in an open-source tool
          </summary>
          <p>Choose a repository on GitHub. Open an issue with the steps you took, what you expected and what happened.</p>
          <ul>
            {openSourceReleases.map(tool => (
              <li key={tool.id}>
                <a href={tool.url} target="_blank" rel="noopener noreferrer">{tool.name} <span aria-hidden="true">↗</span></a>
              </li>
            ))}
          </ul>
        </details>
        <div className="profile-notes">
          <section>
            <h3>Film &amp; software</h3>
            <p>Alex’s background spans film production and computer science. He works as a producer and Assistant Director. His independent film credits include the horror feature <em>Strange Harvest</em>.</p>
            <p>He’s the CEO of Shadewater Labs and a producer at Adorable Damage and Pathogen Pictures.</p>
            <p>His <a href={buildPath('projects')}>other projects</a> include Data Goblin’s bilingual reader, InkMaster’s print preparation tools and an e-ink desk prototype.</p>
          </section>
          <section>
            <h3>Guild &amp; community</h3>
            <p>Alex belongs to the Directors Guild of Canada in British Columbia. He helped found the DGC AI Working Group, which explores how the Canadian film industry can use AI responsibly and protect workers’ jobs.</p>
            <p>He’s also a member of <a href="https://vancouver.bc-ai.net/" target="_blank" rel="noopener noreferrer">Vancouver AI</a> and the <a href="https://bc-ai.ca/" target="_blank" rel="noopener noreferrer">BC + AI Ecosystem</a>.</p>
            <div className="studio-elsewhere">
              <a href="https://brinshadewater.com" target="_blank" rel="noopener noreferrer">brinshadewater.com ↗</a>
              <a href="https://www.twitch.tv/brinshadewater" target="_blank" rel="noopener noreferrer">Twitch ↗</a>
            </div>
          </section>
        </div>
      </article>
      <nav className="fineprint" aria-label="SL Notebook policies">SL Notebook <a href="/sl-notebook/privacy">Privacy policy</a><a href="/sl-notebook/terms">Terms of service</a></nav>
    </AuroraPage>
  );
}
