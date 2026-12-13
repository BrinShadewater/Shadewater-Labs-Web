import { useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { MotionContext } from '@/lib/motion';
import { buildPath, CONTACT_SECTION_ID, PAGE_HEADING_ID, parseLocation } from '@/lib/routes';
import { createOcean } from './ocean.js';
import { usePhotoOpen } from './viewerHistory';
import { sunlight, timeLabel } from './light';
import { Night } from './theme';
import { rememberIndexLink } from './projectTrail';
import { currentProjects, fishMail } from '@/content/currentProjects';
import './console.css';
import './folio.css';
import './shared.css';
import './spruce.css';

const contactHref = buildPath('about') + '#' + CONTACT_SECTION_ID;
const sections = ['Projects','Websites','Toolkit','Research','About'];
const symbols = [
 'M2 6h7l2 2h10v11H2zM2 10h19',
 'M3 5h18v14H3zM3 10h18M6 7.5h.5M9 7.5h.5',
 'M2 8h20v12H2zM8 8V5h8v3M2 13h20M10 12v3h4v-3',
 'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14',
 'M5 20v-2a7 5 0 0 1 14 0v2M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
];
const phases=['Auto','Sunrise','Day','Sunset','Night'];
const storeKey='shadewater.seaglass.light';
function initialPhase(){
 try{const saved=localStorage.getItem(storeKey);if(saved&&phases.includes(saved))return saved}catch{ /* Storage is optional. */ }
 return 'Night';
}
function Ocean({phase,paused}:{phase:string;paused:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null);
 const resting=usePhotoOpen()||paused;
 const surface=useRef<ReturnType<typeof createOcean>|null>(null);
 useEffect(()=>{
  const ocean=createOcean(canvas.current!);
  surface.current=ocean;
  return ()=>ocean.destroy();
 },[]);
 useEffect(()=>{surface.current?.update(phase,resting)},[phase,resting]);
 return <canvas id="coast" ref={canvas} aria-hidden="true"/>;
}
function StudioNavigation({active = '', home = false}: {active?: string; home?: boolean}) {
  return <nav className="tabsbar" aria-label="Primary">
    {sections.map((label,i) => (
      <a key={label} href={buildPath(label.toLowerCase())}
         aria-current={active===label.toLowerCase()?'page':undefined}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
          <path d={symbols[i]}/>
        </svg>
        {home && label==='Websites'
          ? <span className="website-label"><span>All </span>websites</span>
          : label}
      </a>
    ))}
  </nav>;
}

function clearMenuFragment() {
  if (location.hash === '#current-projects') {
    history.replaceState(history.state, '', location.pathname + location.search);
  }
}

function StudioMenu() {
  const menu = useRef<HTMLDetailsElement>(null);
  // A visitor may already have opened the native menu while the app loaded.
  const [initiallyOpen] = useState(() => typeof document !== 'undefined' &&
    Boolean(document.querySelector('[data-prerender-route] .site-guide[open]')));
  useEffect(() => {
    const panel = menu.current!;
    const sync = () => {
      if (location.hash === '#current-projects') {
        panel.open = true;
        requestAnimationFrame(() => {
          if (panel.open && location.hash === '#current-projects') panel.querySelector<HTMLElement>('#current-projects')?.scrollIntoView();
        });
      }
    };
    const dismiss = (event: KeyboardEvent) => {
      if (!panel.open || event.key !== 'Escape' || event.defaultPrevented) return;
      // Let the topmost dialog handle Escape without collapsing the menu behind it.
      if (event.target instanceof Element && event.target.closest('dialog[open]')) return;
      // Escape can land before the anchor's queued hashchange and toggle events.
      // Clear the fragment now so that pending work cannot reopen the menu.
      clearMenuFragment();
      panel.open = false;
      panel.querySelector('summary')?.focus();
    };
    sync();
    window.addEventListener('hashchange',sync);
    document.addEventListener('keydown',dismiss);
    return () => {
      window.removeEventListener('hashchange',sync);
      document.removeEventListener('keydown',dismiss);
    };
  }, []);
  return <details className="site-guide" ref={menu} open={initiallyOpen} onToggle={event => {
    if (!event.currentTarget.open) clearMenuFragment();
  }}>
    <summary onClick={event => {
      // Save the centered console’s inset before the native disclosure grows.
      // Opening the guide must leave the close control under the pointer.
      const deck = event.currentTarget.closest<HTMLElement>('.deck');
      if (deck && !menu.current?.open) {
        deck.parentElement?.style.setProperty('--guide-top', deck.offsetTop + 'px');
      }
    }}>
      <svg width="16" height="16" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M2 4h14M2 9h14M2 14h14"/>
        <path d="M3 3l12 12M3 15L15 3"/>
      </svg>
      Menu
    </summary>
    <section className="menu-panel">
      <StudioNavigation home/>
      <h2>Games, tools, and creative technology</h2>
      <div className="guide-links">
        <a href="#current-projects">Current projects</a>
        <a href="/projects#open-source-tools" data-project-click="browse-open-source">Browse open-source tools</a>
        <a href="/projects#case-studies">Case studies</a>
        <a href={contactHref}>Contact Alex</a>
      </div>
      <div id="current-projects" tabIndex={-1}>
        {[fishMail,...currentProjects].map(item=>
          <article key={item.id}>
            <h3><a href={'/projects#'+item.id}>{item.name} →</a></h3>
            <p>{item.summary}</p>
          </article>
        )}
      </div>
    </section>
  </details>;
}

type Props={page:string;onNavigate?:(page:string)=>void;children:ReactNode};
export function SeaGlass({page,onNavigate,children}:Props){
 const motion=useContext(MotionContext);
 const [light,setLight]=useState(initialPhase);
 const [time,setTime]=useState(()=>typeof window==='undefined'?0:Date.now());
 // Never hide the incoming page, even when Back precedes the next paint.
 const [minimizedPage,setMinimizedPage]=useState<string|null>(null);
 const hidden=minimizedPage===page;
 useEffect(()=>{
  const showDestination=()=>setMinimizedPage(null);
  window.addEventListener('popstate',showDestination);
  return ()=>window.removeEventListener('popstate',showDestination);
 },[]);

 const restore=useRef<HTMLButtonElement>(null);
 const minimize=useRef<HTMLButtonElement>(null);
 const home=page==='labs';
 const auto=sunlight(time).phase;
 const phase=light==='Auto'?auto:light;
 const dark=phase==='Night'||phase==='Sunset';
 const paused=motion?.paused??true;
 const active=buildPath(page).split('/')[1];
 const change=(v:string)=>{
  setLight(v);
  try{localStorage.setItem(storeKey,v)}catch{ /* Session only. */ }
 };
 useEffect(()=>{
  const interval=window.setInterval(()=>setTime(Date.now()),15000);
  return ()=>clearInterval(interval);
 },[]);
 const switchWindow=(collapsed:boolean)=>{
  setMinimizedPage(collapsed?page:null);
  requestAnimationFrame(()=>{
   const target=(collapsed?restore:minimize).current;
   if(target&&!target.closest('[hidden]'))target.focus();
  });
 };
 const navigate=(e:MouseEvent<HTMLDivElement>)=>{
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||!onNavigate)return;
  const link=(e.target as Element).closest('a');
  if(!link||link.origin!==location.origin||link.target||link.hasAttribute('download'))return;
  if((link.search || link.hash) && !link.hasAttribute('data-project-return'))return;
  const next=parseLocation(link.pathname).page;
  if(next==='not-found')return;
  e.preventDefault();
  if(page==='projects')rememberIndexLink(link);
  onNavigate(next);
 };
 const pause=<button type="button" data-current="" onClick={()=>motion?.toggle()} aria-label={paused?'Play sea':'Pause sea'}>{paused?'▶ Play sea':'Ⅱ Pause sea'}</button>;
 return <Night.Provider value={dark}>
 <div className={'D'+(home?' home':' folio')+(dark?' night':'')} onClick={navigate}>
  <Ocean phase={phase} paused={paused}/>
  <div className="deck" hidden={hidden}>
   {['left','right'].flatMap(x=>['top','bottom'].map(y=><i aria-hidden="true" key={x+y} className="screw" style={{[x]:'1.3%',[y]:'1.35%'}}/>))}
   <a className="skip-link" href={'#' + PAGE_HEADING_ID} onClick={event => {
     if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
     const heading = document.getElementById(PAGE_HEADING_ID);
     if (!heading) return;
     // Moving focus must not replace a bookmarked folder or clear the active search.
     event.preventDefault();
     heading.focus({ preventScroll: true });
     heading.scrollIntoView({ block: 'start', behavior: 'instant' });
   }}>Skip to content</a>
   <header className="mast" id="top" tabIndex={-1}>
    <b><a className="wordmark" href="/" aria-current={home?"page":undefined} aria-label="Shadewater Labs home">
     <svg width="78" viewBox="0 0 84 48" aria-hidden="true">{[0,10,20].map(y=><path key={y} transform={'translate(0 '+y+')'} d="M1 21H18C32 21 32 5 45 5H83" fill="none" strokeWidth="7"/>)}</svg>
     Shadewater Labs</a></b>
    <div className="lighting-row"><time data-time={time?timeLabel(time)+' PT':''}>{time?'Vancouver · '+timeLabel(time)+' PT':''}</time>
    <div className="light-controls">
    <select id="lighting" aria-label="Vancouver lighting" value={light} onChange={e=>change(e.target.value)}>
     {phases.map(v=><option value={v} key={v}>{v==='Auto'&&time?'Auto · '+auto:v}</option>)}
    </select>
    <button id="theme" onClick={()=>change(dark?'Day':'Night')} aria-label={'Switch to '+(dark?'day':'night')}>{dark?'☀︎ Day':'☾ Night'}</button>
    </div>
    </div>
    {home?<StudioMenu/>:<a className="mastlink" href="/">Home</a>}
    <button ref={minimize} className="min" aria-label="Minimize to ocean" onClick={()=>switchWindow(true)}>−</button>
   </header>
   {!home&&<StudioNavigation active={active}/>}
   <div className={home?'consolefront':'sheet'}>{children}</div>
   {home?<footer className="base"><span>VANCOUVER, BC</span><a className="more" href="/about">Studio info</a>
    <span className="choose"> / Select a folder or turn the dial</span><i className="speaker"/>{pause}
   </footer>:<footer className="returnline">
     <span>VANCOUVER, BC</span><a href="/">← Home</a><a href={contactHref}>Contact</a>{pause}
   </footer>}
  </div>
  <button className="dock" ref={restore} hidden={!hidden} onClick={()=>switchWindow(false)}>Restore Shadewater Labs</button>
  {hidden&&pause}

 </div>
 </Night.Provider>;
}
