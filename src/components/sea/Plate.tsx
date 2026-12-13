import { useContext } from 'react';
import { useViewerSelection } from './viewerHistory';
import { PlateViewer, type PlateView } from './PlateViewer';
import { usePreviewSwipe } from './usePreviewSwipe';
import { Night } from './theme';
import { drawing } from './drawing';
import stationImage from './study0.svg';
import samples from './featured.json';

type Props = { index: number; home?: boolean; photo?: boolean; onToggle?: () => void; onStep?: (delta: number) => void };
const labels = ['Station cutaway', 'Aquarium study', 'Export sizes'];

export function Plate({index,home=false,photo=false,onToggle,onStep}: Props) {
  const dark = useContext(Night);
  const [view, setView] = useViewerSelection<PlateView>('plate-' + index, ['drawing', 'photo', 'core', 'unit']);
  const swipe = usePreviewSwipe<HTMLButtonElement>(onStep);
  const art = photo ? <img alt={samples[index].alt} src={samples[index].img}/>
    : <span dangerouslySetInnerHTML={{__html:drawing(index,dark)}}/>;
  const plus = <span className="plus" aria-hidden="true">＋</span>;
  const frame = <>
    <div className="bar">{home && 'Fig. 0'+(index+1)+' / '}{photo?'Screenshot':labels[index]}</div>
    {typeof window === 'undefined' && home && index === 0 ?
      <a className="plate" href={stationImage} aria-label="Open station cutaway">{art}{plus}</a> :
    <button type="button" className="plate" aria-haspopup="dialog" aria-label={'Enlarge '+(photo?'screenshot':labels[index])}
      {...(onStep ? swipe : {})}
      onClick={event=>{
        event.currentTarget.focus({preventScroll:true});
        setView(photo ? 'photo' : 'drawing');
      }}>
      {art}{plus}
    </button>}
    {home && <figcaption className="tagC">
      {index===0 && !photo?<button id="inspect" aria-haspopup="dialog" onClick={event=>{event.currentTarget.focus({preventScroll:true});setView('core')}}>Inspect BRINE</button>:<span>{photo?'Project preview':'Illustration'}</span>}
      <button id="toggle" onClick={onToggle}>Show {photo?'illustration':'screenshot'} ⇄</button>
    </figcaption>}
  </>;
  return <>
    {home?<figure>{frame}</figure>:<div className="prints">{frame}</div>}
    <PlateViewer index={index} label={labels[index]} view={view} setView={setView} />
  </>;
}
