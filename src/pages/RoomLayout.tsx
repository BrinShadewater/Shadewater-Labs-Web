import { useState } from 'react';
import { ShotLink } from '@/components/sea/ShotViewer';
import { board, layouts, roomFrame, type IntakeLayout } from '@/content/desalination';
import './RoomLayout.css';

const labelPositions = ['translate(240 24)', 'translate(448 283) rotate(90)',
  'translate(240 484)', 'translate(32 283) rotate(-90)'];

function SideLabel({ index, intake }: { index: number; intake: boolean }) {
  return (
    <g transform={labelPositions[index]} fill="currentColor" color={intake ? '#96e3dc' : '#e6d3aa'}>
      <g transform={intake ? 'translate(-57 0)' : 'translate(-45 0)'} fill="none" stroke="currentColor"
        strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        {intake
          ? <path d="M0 -3q3-4 6 0t6 0t6 0t6 0M0 4q3-4 6 0t6 0t6 0t6 0"/>
          : <path d="M2 8V-8h15V8M10 8V-8M0 8h19"/>}
      </g>
      <text x="14" y="6" textAnchor="middle">{intake ? 'INTAKE' : 'DOOR'}</text>
    </g>
  );
}

export function RoomLayout({ layout, onChange, openBoard }: {
  layout: IntakeLayout;
  onChange: (layout: IntakeLayout) => void;
  openBoard: () => void;
}) {
  const direction = layouts.indexOf(layout);
  const [markFilters, setMarkFilters] = useState(false);
  const doors = layouts.filter(item => item !== layout).map(item => item.side.toLowerCase());
  const doorList = doors[0] + ', ' + doors[1] + ' and ' + doors[2];

  return (
    <section className="room-layout" aria-labelledby="asset-checks">
      <h2 id="asset-checks">Desalination Unit</h2>
      <div className="room-drawing">
        <svg viewBox="0 0 480 508" role="img" aria-label={layout.side + ' intake with doors to the ' + doorList + '.'}>
          <path d="M14 40V14h26m400 0h26v26m0 428v26h-26m-400 0H14v-26" fill="none" stroke="#71948f" strokeWidth="2" />
          <svg x="64" y="48" width={roomFrame.width} height={roomFrame.height} overflow="hidden"
            viewBox={[layout.left, roomFrame.top, roomFrame.width, roomFrame.height].join(' ')}>
            <image href={board.src} width={board.width} height={board.height} />
          </svg>
          {layouts.map(({ side }, i) => <SideLabel key={side} index={i} intake={direction === i} />)}
          {markFilters && (
            <g transform={'translate(' + (layout.filterX + 64) + ' ' + (layout.filterY + 48) + ')'}>
              <circle r="51" fill="none" stroke="#0b1b23" strokeWidth="8" />
              <circle r="51" fill="none" stroke="#ffdb86" strokeWidth="4" />
            </g>
          )}
        </svg>
      </div>
      <p className="room-intro">The intake draws seawater through one wall. The other three need clear doorways. <span>Switch sides to see how the equipment fits.</span></p>
      <fieldset className="intake-keys">
        <legend>Intake direction</legend>
        {layouts.map(({side}, index) => (
          <label key={side}>
            <input type="radio" name="intake" value={side} checked={direction === index}
              onChange={() => onChange(layouts[index])} />
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 18V2M3 9l7-7 7 7" transform={'rotate(' + index * 90 + ' 10 10)'} />
            </svg>
            {side}
          </label>
        ))}
      </fieldset>
      <div className="room-observation" role="status" aria-atomic="true">
        <p>With the intake facing {layout.side.toLowerCase()}, the filters sit {layout.placement}. Doors open to the {doorList}.</p>
      </div>
      <div className="layout-actions">
        <button type="button" aria-pressed={markFilters} onClick={() => setMarkFilters(!markFilters)}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 22 22" stroke="currentColor" strokeWidth="1.7" fill="none">
            <circle cx="11" cy="11" r="7"/><circle cx="11" cy="11" r="2"/><path d="M11 0v6m0 10v6M0 11h6m10 0h6"/>
          </svg>
          Mark filters
        </button>
        <ShotLink shot={board} open={openBoard} label="View all rotations" badge={null}>
          View all rotations
        </ShotLink>
      </div>
      <div className="static-board">
        <img src={board.src} width={board.width} height={board.height} alt={board.alt} />
      </div>
    </section>
  );
}
