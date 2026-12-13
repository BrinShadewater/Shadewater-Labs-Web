import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { PAGE_HEADING_ID } from '@/lib/routes';
import { openSourceReleases } from '@/content/openSource';
import { Plate } from '@/components/sea/Plate';
import { icon } from '@/components/sea/drawing';
import { keepProjectOrigin } from '@/components/sea/projectTrail';
import projects from '@/components/sea/featured.json';

type Choice = { index: number; photos: boolean[] };

function readChoice(): Choice {
 const saved = typeof window !== 'undefined' && history.state?.featured;
 if (saved && Number.isInteger(saved.index) && projects[saved.index] && Array.isArray(saved.photos)) {
   return { index: saved.index, photos: projects.map((_, i) => saved.photos[i] === true) };
 }
 return {index:0, photos:projects.map(()=>false)};
}

export default function ShadewaterLabs(){
 const [choice, setChoice] = useState(readChoice);
 const { index, photos } = choice;
 // Opening Current projects in the menu is a native anchor jump on the homepage.
 useLayoutEffect(keepProjectOrigin, [choice]);
 function remember(next: Choice) {
   setChoice(next);
   // Back restores the console without adding a history entry for every turn of the dial.
   history.replaceState({...history.state, featured:next}, '');
 }
 function select(i:number) { remember({...choice,index:i}); }
 function toggleImage() {
   remember({index,photos:photos.map((value,i)=>i===index?!value:value)});
 }
 function move(event: KeyboardEvent<HTMLButtonElement>, i: number) {
   const positions: Record<string,number> = {
     ArrowLeft:(i+projects.length-1)%projects.length,ArrowRight:(i+1)%projects.length,Home:0,End:projects.length-1,
   };
   if (!Object.hasOwn(positions,event.key)) return;
   event.preventDefault();
   const next = positions[event.key];
   select(next);
   event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus();
 }
 const project=projects[index];
 const release=openSourceReleases.find(item=>item.id===project.folder);
 const drag=useRef<number|null>(null);
 const rotate=(step:number)=>select((index+step+projects.length)%projects.length);
 return <>
   <div className="spread">
    <div className="introC">
     <small>{project.kind}{release && ' / ' + release.version}</small>
     <h1 className={project.title.length>11?'long-name':undefined} id={PAGE_HEADING_ID} tabIndex={-1} aria-live="polite">{project.title}</h1>
     <p>{project.copy}</p>
     <div className="project-links">
      <a className="detail" href={project.more}>Project details →</a>
      <a className="allprojects" href="/projects">
       <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M1.5 4h6l2 2h9v10h-17zM1.5 8.5h17"/>
       </svg>
       All projects
      </a>
     </div>
    </div>
    <Plate index={index} home photo={photos[index]} onToggle={toggleImage} onStep={rotate}/>
   </div>
   <div className="face">
     <div className="keys" role="group" aria-label="Featured projects">
      {projects.map((p,i)=><button key={p.title} className="key" aria-pressed={i===index} onClick={()=>select(i)} onKeyDown={event=>move(event,i)}>
       <i/><span className="keyicon" dangerouslySetInnerHTML={{__html:icon(i)}}/>{p.title}
      </button>)}
     </div>
     <div className="dial">
      <button id="dial" aria-label="Next project. Use arrow keys to change projects" title="Click or drag to select a project"
       onPointerDown={e=>{if(e.button!==0||!e.isPrimary)return;e.currentTarget.setPointerCapture(e.pointerId);drag.current=e.clientX-e.clientY}}
       onPointerMove={e=>{
        if(drag.current===null||!e.isPrimary)return;
        const offset=e.clientX-e.clientY-drag.current;
        e.currentTarget.style.setProperty('--drag',Math.max(-75,Math.min(75,offset))+'deg');
       }}
       onPointerCancel={e=>{drag.current=null;e.currentTarget.style.removeProperty('--drag')}}
       onPointerUp={e=>{
        if(!e.isPrimary)return;
        e.currentTarget.style.removeProperty('--drag');
        if(drag.current!==null)rotate(e.clientX-e.clientY-drag.current < -9 ? -1 : 1);
        drag.current=null;
       }}
       onClick={e=>{if(!e.detail)rotate(1)}}
       onKeyDown={e=>{if(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key)){e.preventDefault();rotate(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)}}}>
       <i style={{transform:'rotate(calc('+((index-1)*60)+'deg + var(--drag, 0deg)))'}}/>
      </button>
     </div>
     <a className="go" href={project.url} data-project-click={index===0?'play-brinespace':undefined}>{project.action} ↗</a>
   </div>
 </>;
}
