import study0 from './study0.svg?raw';
import study1 from './study1.svg?raw';
import study2 from './study2.svg?raw';
import unit from './station-unit.svg?raw';
import core from './station-core.svg?raw';
import study4 from './study4.svg?raw';
const plates = [study0,study1,study2], brineClose=study4;
// The small print has no suit switch. Fetch the alternate sprite only
// when the visitor opens the station viewer.
const prints = [study0.replace(/<image class="suit-wetsuit"[^>]*\/>/, ''), study1, study2];

function ink(art: string, dark: boolean) {
  return art
    .replaceAll("#f5f2e9",dark?"#c4d5d4":"#f5f2e9")
    .replaceAll("#191b18",dark?"#0b171d":"#191b18")
    .replaceAll('#ed4026',dark?'#537b84':'#335561')
    .replaceAll('#171916',dark?'#a4bfc3':'#171916')
    .replaceAll('#191a18',dark?'#a4bfc3':'#191a18')
    .replaceAll('#f4f1e7',dark?'#11232c':'#f4f1e7');
}

export function drawing(index: number, dark: boolean, enlarged = false) {
  if (!enlarged) return ink(prints[index], dark);
  let plate = plates[index].replaceAll('st-', 'zoom-st-');
  if (index === 0) {
    // The two focus rings follow the station's tank and filter positions in SVG units.
    const targets = '<g aria-hidden="true" fill="none" stroke-width="3">' +
      '<circle class="focus-unit" cx="500" cy="340" r="39"/>' +
      '<circle class="focus-core" cx="542" cy="216" r="73"/></g>';
    plate = plate.replace('viewBox="0 0 900 506"', 'viewBox="46 16 808 492"')
      .replace('</svg>', targets + '</svg>');
  }
  return ink(plate, dark);
}

// These insets retain only the marks and definitions used by the viewer.
const details = { unit, core };
export function stationDetail(kind: 'unit' | 'core', dark: boolean, enlarged = false) {
  const art = kind === 'core' && enlarged ? brineClose.replaceAll('st-', 'inspect-st-') : details[kind];
  return ink(art, dark);
}

export function icon(i:number){return '<svg viewBox="0 0 64 54" aria-hidden="true" stroke="#291e39" stroke-width="2" stroke-linejoin="round"><path fill="'+['#ffaf8b','#a1e4db','#ffe18b'][i]+'" d="M5 47V7H26L32 13H55V47Z"/><path fill="#fff5db" d="M10 41V17H53V41Z"/><path fill="'+['#ffd5ab','#bbf8ef','#fff1aa'][i]+'" d="M5 48L11 22H61L55 48Z"/>'+['<circle cx="33" cy="35" r="8" fill="#fd8d73"/><path d="M24 35H42M33 26V44"/>','<path d="M20 35Q31 21 40 35L48 29V41L40 35Q30 48 20 35Z" fill="#ff9988"/><circle cx="27" cy="34" r="1"/>','<path d="M23 41V28H44V41Z M24 40L32 33L36 37L39 35L44 40" fill="#ffc397"/>'][i]+'</svg>'}
