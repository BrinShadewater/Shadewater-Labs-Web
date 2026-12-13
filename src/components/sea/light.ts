function localDate(t:number){return new Date(t+(t>=Date.UTC(2026,2,8,10)?-7:-8)*3600000)}
export function sunlight(t:number){
 const d=localDate(t),year=d.getUTCFullYear(),start=Date.UTC(year,0,1),today=Date.UTC(year,d.getUTCMonth(),d.getUTCDate()),days=(Date.UTC(year+1,0,1)-start)/86400000;
 // NOAA fractional-year approximation, Vancouver city centre. Compute in UTC, including next-day sunsets.
 const lat=49.2827*Math.PI/180,lon=-123.1207,{cos,sin,acos}=Math;
 function at(sign:number){
  let m=720-4*lon+sign*360;
  for(let i=0;i<3;i++){
   const g=2*Math.PI/days*((today-start)/86400000+m/1440-.5);
   const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
   const dec=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g);
   const ha=acos((cos(90.833*Math.PI/180)-sin(lat)*sin(dec))/(cos(lat)*cos(dec)));
   m=720-4*lon-eq+sign*720/Math.PI*ha
  }
  return today+Math.round(m)*60000
 }
 const rise=at(-1),set=at(1),span=30*60000;
 return {rise,set,phase:t<rise-span?'Night':t<rise+span?'Sunrise':t<set-span?'Day':t<set+span?'Sunset':'Night'}
}
export const timeLabel=(t:number)=>localDate(t).toISOString().slice(11,16);