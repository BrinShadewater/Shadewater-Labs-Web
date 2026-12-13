// Independent layers preserve the grouping of fish and plants as the
// shoreline changes size. Seeds come from the original 1440 × 900 scene.
function sequence(seed){
 return ()=>(seed=seed*16807%2147483647)/2147483647
}
// Pixel ocean from Pacific Ink. One animation owner per mounted canvas.
export function createOcean(canvas) {
 let tideFrame=0,reefCache,elapsed=0,lastPaint=null,light='Night',seaPaused=true;
 function visibility(){
  lastPaint=null;
  if(document.hidden)cancelAnimationFrame(tideFrame);else underwater(canvas)
 }
 // The mobile browser toolbar can fire resize events without changing the
 // canvas. Rebuild only when the actual drawing area changes, keeping time.
 const size=new ResizeObserver(()=>{
  if(canvas.width!==2*Math.ceil(canvas.offsetWidth/2)||canvas.height!==2*Math.ceil(canvas.offsetHeight/2))underwater(canvas)
 });
 size.observe(canvas);
 document.addEventListener('visibilitychange',visibility);
 return {
  update(phase,paused){
   if(paused!==seaPaused)lastPaint=null;
   light=phase;seaPaused=paused;underwater(canvas)
  },
  destroy(){cancelAnimationFrame(tideFrame);size.disconnect();document.removeEventListener('visibilitychange',visibility)}
 };
function underwater(c){
 // Keep the painted backdrop on the original grid. Only the moving layers
 // need a full-resolution surface so that half-pixel motion survives scaling.
 const w=Math.ceil(c.offsetWidth/2),h=Math.ceil(c.offsetHeight/2);
 if(c.width!==2*w||c.height!==2*h){c.width=2*w;c.height=2*h}
 if(!w||!h)return;
 cancelAnimationFrame(tideFrame);
 const {round:R, floor:F, min,max,abs,sin,cos,exp,sqrt,PI}=Math;
 const dark=light==='Night'||light==='Sunset',night=light==='Night',sunset=light==='Sunset',dawn=light==='Sunrise';
 const col={
  Day:['#87f6e4','#30b7c6','#117da0','#095279','#073751','#052135','#deffef','#b6ffdf'],
  Sunrise:['#ffe2ab','#84cfbd','#398cab','#315e85','#13395c','#0c1e3d','#fff3ce','#ffe4b9'],
  Sunset:['#fca484','#b77894','#69578a','#30396e','#102650','#091531','#ffcfac','#ffd4af'],
  Night:['#3b83a1','#164675','#102d55','#0a2043','#06122c','#030c1e','#78d5ff','#86e6ff']
 }[light];
 const scale=min(h/440,w/590,1.65),edge=w<371?.127:w<436?.022:w<561?.035:max(.055,(w-585)/4/w);
 const view=c.getContext('2d',{alpha:false}),id=[light,w,h].join('-');
 let g,rand=sequence(38453);
 let dot=(x,y,color,a=1,b=1)=>{g.fillStyle=color;g.fillRect(R(x),R(y),R(a),R(b))};
 function line(x,y,X,Y,color,size=1){
  const n=max(1,Math.ceil(max(abs(X-x),abs(Y-y))));
  for(let j=0;j<=n;j++)dot(x+(X-x)*j/n,y+(Y-y)*j/n,color,size,size)
 }
 function oval(x,y,a,b,color){
  for(let i=-F(b);i<=F(b);i++){
   let width=a*sqrt(1-(i/b)**2);dot(x-width,y+i,color,width*2+1)
  }
 }
 function glow(x,y,r,color){
  let grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
  dot(x-r,y-r,grad,2*r,2*r)
 }
 function build(){
  const base=document.createElement('canvas');base.width=w;base.height=h;
  g=base.getContext('2d');
  const grad=g.createLinearGradient(0,0,0,h);
  [0,.128,.34,.59,.8,1].forEach((p,i)=>grad.addColorStop(p,col[i]));
  dot(0,0,grad,w,h);
  const source=(dawn?.2:sunset?.8:.36)*w;
  glow(source,-.15*h,h*.78,col[6]+(night?'47':'78'));
  // Light refracted through a broken surface. Follow the same rays down into the water.
  const field=Float32Array.from({length:2048},rand);
  function noise(a){let i=F(a),f=a-i;return field[i&2047]+(field[(i+1)&2047]-field[i&2047])*f*f*(3-2*f)}
  const img=g.getImageData(0,0,w,h),pixels=img.data;
  let lightRgb=col[6].slice(1).match(/../g).map(s=>parseInt(s,16));
  for(let y=0;y<h;y++){
   let z=y/h,fade=(1-z)**2;
   for(let x=0;x<w;x++){
    const u=(x-source)/(1+z*.79)+source+z*h*.36;
    const v=noise(u*.021)*.52+noise(u*.056)*.24+noise(u*.17)*.14+noise(u*.4)*.1;
    let amt=max(0,v-.434)*fade*(night?.76:1.13);
    if(z<.165){
     const q=1-z/.165,xx=x/(16+z*240),yy=29*Math.log(1+z*12);
     const crest=sin(yy+3*noise(xx+yy*.034)+1.5*noise(x*.097+y*.17)+.35*noise(x*.38));
     const fleck=sin(yy*1.7+noise(xx*3-y*.021)*7+y*.21);
     amt+=q*(crest>.86?.46:crest>.44?.2:crest<-.4?-.14:0)+q*(fleck>.81?.32:0);
    }
    const index=4*(y*w+x);
    for(let k=0;k<3;k++)pixels[index+k]+=amt*(lightRgb[k]-pixels[index+k])
   }
  }
  g.putImageData(img,0,0);
  // Plankton and little pockets of light in suspension.
  for(let i=0;i<w*h/280;i++){
   const x=rand()*w,y=rand()*h;
   g.globalAlpha=rand()**2*.8;
   if(i%33===0)glow(x,y,5,col[7]+'72');
   dot(x,y,col[7],i%53===0?2:1,1)
  }
  g.globalAlpha=1;
  const ink=night?'#040b1d':sunset?'#090e29':'#021928';
  // Underwater slopes in receding blue silhouettes.
  function bed(x,k){
   const t=x/w,wall=Math.pow(abs(t-.52)*1.91,3);
   return R(h*(.74+k*.097-wall*(.28-.048*k)+.045*sin(t*11+k*4)+.053*noise(x*.023+22*k)+.014*noise(x*.17+k*2)))
  }
  rand=sequence(132185622);
  for(let k=0;k<3;k++){
   g.globalAlpha=[.26,.42,.66][k];
   for(let x=0;x<w;x++){
    let y=bed(x,k);
    dot(x,y,ink,1,max(0,h-y));
    if(rand()<.031){
     const high=h*(.029+rand()**3*.205),p=rand()*6;
     for(let i=1;i<high;i++){
      const dx=x+sin(i/11+p)*3;
      dot(dx,y-i,ink,1,2);
      if(i%5===1){let s=rand()>.5?1:-1;line(dx,y-i,dx+4*s,y-i-3-rand()*7,ink,2)}
     }
    }
   }
  }
  g.globalAlpha=1;
  // Light pools on the distant seabed.
  for(let j=0;j<1300;j++){
   const x=rand()*w,y=h*(.82+rand()*.18);
   if(y<bed(x,1)-5)continue;
   g.globalAlpha=rand()*.22;
   dot(x,y,col[2],rand()*13+1,1)
  }
  g.globalAlpha=1;
  // Plant geometry is seeded once. Each blade stays attached to its joint on the stem.
  const plants=[];
  const stem=sequence(199191660);
  function kelp(x,y,len,width,phase,palette){
   const leaf=sequence(199191660+plants.length*16807);
   const fronds=[],step=max(5,R(width*.59));
   for(let i=0;i<len;i+=step){
    const t=i/len,s=leaf()>.48?1:-1,a=(.58+leaf()*.66)*width*(1-.47*t),b=(.9+leaf()*1.6)*width,phi=leaf()*6;
    const blade=[];
    for(let j=0;j<b;j++){
     const f=j/b;
     blade.push({offset:s*a*(sin(f*1.9)+.2*sin(f*6+phi)*f),bend:f*f*width*.42,thick:R((.11+.065*sin(f*9+phi))*width*sin(f*PI)**.68)});
    }
    fronds.push({i,blade,phi,s})
   }
   // Only the current changes on each frame. Keep the static contour in
   // double precision until the drift is added to avoid shifting a pixel.
   const count=Math.ceil(len),contour=new Float64Array(count),rows=new Int32Array(count);
   for(let i=0;i<count;i++){
    const f=i/len;
    contour[i]=x+width*(.4*sin(f*11+phase)+.59*sin(f*5+phase)+.26*f);
    rows[i]=R(y-i)
   }
   plants.push({x,y,len,width,phase,palette,fronds,contour,rows,spine:new Float32Array(count)})
  }
  const mid=dark?['#081735','#102847','#1c4660']:['#07304a','#095063','#147886'];
  const front=night?['#020c20','#062038','#11505a']:sunset?['#060e25','#10243e','#24506a']:['#021829','#053943','#16736c'];
  for(let i=0;i<18;i++){
   let x=w*stem(),len=h*(.08+stem()*.24);
   if(x>.18*w&&x<.8*w)len*=.62;
   kelp(x,h,len,4+stem()*6,stem()*6,mid)
  }
  kelp(w*.009,h*.95,h*.74,13*scale,1.1,mid);
  kelp(w*.039,h*.95,h*.41,12*scale,3.1,mid);
  kelp(w*.98,h*.97,h*.48,11*scale,3,mid);
  kelp(w*.997,h*.95,h*.66,12*scale,5.2,mid);
  for(const [x,len,b,p] of [[.008,.57,18,3],[.047,.35,16,1],[.085,.24,13,3],[.156,.18,11,2],[.976,.35,15,2],[.999,.47,16,5],[.927,.19,14,6],[.83,.15,12,3]])
   kelp(w*x,h*.995,h*len,max(4,b*scale),p,front);
  const shore=document.createElement('canvas');shore.width=w;shore.height=h;
  g=shore.getContext('2d');
  rand=sequence(2056574613);
  const rock=dark?['#03091b','#09132b','#142344','#254464']:['#021424','#062437','#093a4a','#17606a'];
  for(let j=0;j<3;j++)for(let x=-10;x<w+24;){
   const size=(6+rand()*27)*max(.6,scale);
   const y=R(h*(.974+.034*j-.145*abs(x/w-.5)**3*4.5+.015*sin(x*.038+j)+.018*(rand()-.5)));
   oval(x,y,size,size*.53,rock[3-j]);
   oval(x+1,y+3,size,size*.49,rock[2-j]);
   oval(x-3,y+6,size*.93,size*.41,rock[0]);
   for(let n=0;n<18;n++)dot(x+(rand()-.5)*size,y-rand()*size*.36,rock[1+j],rand()*4+1);
   x+=size*.91
  }
  // Sea fans and low anemones frame the console's lower edge.
  function coral(x,y,len,angle,steps,base,tip){
   let dx=x,dy=y;
   for(let i=0;i<len;i++){
    const a=angle+.32*sin(i*.5);
    dx+=sin(a);dy-=cos(a);
    dot(dx,dy,base,steps>1?3:2,steps>1?3:2);
    dot(dx,dy,tip)
   }
   if(steps===0){oval(dx,dy,1,1,tip);return}
   for(let s of [-1,1])coral(dx,dy,len*(.53+.39*rand()),angle*.62+s*(rand()*.78+.22),steps-1,base,tip)
  }
  rand=sequence(929378619);
  const coralHue=night?['#564278','#9f93eb']:['#a04461','#f38b7d'];
  for(let [x,y,a] of [[.076,.91,13],[.121,.969,10],[.265,.99,7],[.917,.94,12],[.963,.92,8],[.754,1,8]]){
    coral(w*x,h*y,a*scale,-.14,4,...coralHue);
  }
  for(let i=0;i<66;i++){
    let x=rand()*w,y=h*(.995-.083*abs(2*x/w-1)**3+rand()*.03);
    for(let j=0;j<8;j++){
     let a=rand()*2-1,b=scale*(2+rand()*10);
     line(x,y,x+b*sin(a),y-b*cos(a),front[1],2);
     dot(x+b*sin(a),y-b*cos(a),night?'#55bfb6':'#62bf9e',2,1)
    }
  }
  function star(x,y,r){
   for(let j=0;j<5;j++){
    const a=j*2*PI/5+.44;
    for(let i=0;i<r;i++){
     const k=r*.23*(1-i/r),u=x+sin(a)*i,v=y+cos(a)*i*.79;
     dot(u-k,v-k+1,'#8b3550',2*k+1,k*2+1);
     dot(u-k,v-k,night?'#aa638d':'#ff935d',2*k+1,k*2+1);
     if(i%3===0)dot(u,v,'#ffe5a8')
    }
   }
  }
  star(w*.185,h*.963,10*scale);star(w*.848,h*.959,8*scale);
  const fish=sequence(1763842440);
  const shoal=Array.from({length:60},()=>[fish(),fish()-.5,1+fish()*4]);
  return {base,shore,plants,shoal}
 }
 if(reefCache?.id!==id)reefCache={id,...build()};
 const {base,shore,plants,shoal}=reefCache;
 g=view;
 g.setTransform(2,0,0,2,0,0);
 g.imageSmoothingEnabled=false;
 // Avoid repeatedly asking the canvas to parse the same colour for every
 // pixel of a line, an oval or a jellyfish. All moving layers use this setter.
 let lastInk;
 function fill(color){
  if(color!==lastInk){g.fillStyle=color;lastInk=color}
 }
 dot=(x,y,color,a=1,b=1)=>{fill(color);g.fillRect(x,y,a,b)};

 function sway(t){
  for(const {x,y,len,width,phase,palette,fronds,contour,rows,spine} of plants){
   const strength=min(width*1.18,len*.089),flow=.78*t+x*.015;
   const size=max(1,R(width*.12));
   fill(palette[0]);
   for(let i=0;i<len;i++){
    const f=i/len;
    const drift=strength*f*(.82*sin(flow-f*2.35)+.33*sin(1.37*t+phase-f*4.6));
    spine[i]=contour[i]+drift;
    const right=spine[i],left=i?spine[i-1]:right;
    g.fillRect(min(left,right),rows[i],abs(right-left)+size,1)
   }
   for(const {i,blade,phi,s} of fronds){
    const xx=spine[i],yy=y-i;
    const flutter=.74*sin(flow-i/len*2.35-.52)+.46*sin(t*1.93+phi-.03*i);
    // Keep the blade anchored and let the flexible tip lag behind.
    for(let layer=0;layer<3;layer++){
     fill(palette[(layer+1)%3]);
     for(let j=0;j<blade.length;j++){
      const {offset,bend,thick}=blade[j];
      if(thick<layer)continue;
      const u=xx+offset+bend*flutter;
      g.fillRect(u+(layer===0?-thick:layer===1?s*thick:0),rows[i]-j,layer===0?2*thick+1:1,1)
     }
    }
    if(width>10)oval(xx,yy-1,1,2,palette[2])
   }
  }
 }
 function shoaling(t){
  const ink=night?'#040b1d':sunset?'#090e29':'#021928';
  fill(ink);g.globalAlpha=.43;
  for(let k=0;k<shoal.length;k++){
   const [offset,height,r]=shoal[k];
   const u=((.16+.41*offset-(.009+.00033*r)*t+1.06)%1.06+1.06)%1.06-.03;
   const x=w*u,y=h*(.47+.103*sin(u*9+.19*t)+height*.13+.009*sin(t*1.1+k));
   const tail=r*(1.43+.17*sin(t*5+k));
   oval(x,y,r,r*.4,ink);
   line(x+r*.5,y,x+tail,y-r*.55,ink);line(x+r*.5,y,x+tail,y+r*.55,ink)
  }
  g.globalAlpha=1
 }
 const tint=night?'#7ffdf3':sunset?'#fbc7fc':'#adfff2',bright=night?'#c3fff4':'#f2fff8',shadow=night?'#427dd4':'#478fc7';
 const fringe=tint+'cb',shade=shadow+'92',bell=tint+'48',glint=bright+'7c',rib=bright+'89',fleck=bright+'cf';
 function jelly(cx,cy,r,tilt,t,p){
  // A short contraction pushes the bell up, followed by a longer glide and recovery.
  const cycle=t*(1.86+.11*sin(p))+p,jet=((1+cos(cycle))*.5)**2;
  const rad=r*(1.045-.19*jet),height=r*(.76+.18*jet);
  cx+=r*(.58*sin(t*.43+p)+.12*sin(cycle-.5));
  cy+=r*(.94*sin(t*.34+p*.74)-.26*sin(cycle));
  tilt+=.15*cos(.43*t+p)+.044*sin(cycle);
  glow(cx,cy,r*(2.5+jet*.33),tint+(night?'62':'32'));
  const ct=cos(tilt),st=sin(tilt);
  const pos=(x,y)=>[cx+x*ct-y*st,cy+y*ct+x*st];
  for(let i=0;i<11;i++){
   const a=(i-5)/5,b=r*(1.1+rand()*1.66),strand=tint+(i%3===1?'8a':'4e');
   for(let j=0;j<b;j+=.5){
    const f=j/b;
    const dx=a*rad*.78+.12*r*sin(f*7+i-1.7*t)+.16*r*sin(f*5-1.6*t+p)+f*r*(.58*sin(t*.77+p-f*2)+.34*cos(t*1.5-f*6+i*.26));
    const dy=j*(1+.047*cos(cycle-3*f));
    const [x,y]=pos(dx,dy);
    dot(x,y,strand,i%3===1&&r>11?1.7:.86,.9);
    if(i%3===1&&j%4<2)dot(x+1,y,glint);
   }
  }
  // A fixed grid in bell coordinates avoids adding or dropping columns
  // of highlights as the bell expands and contracts.
  const cols=Math.ceil(r),rows=Math.ceil(.85*r);
  for(let j=-cols;j<=cols;j++){
   const f=j/cols,z=sqrt(max(0,1-f*f)),hi=-R(rows*z),lo=R(rows*(.13*z+.07*cos(f*PI*4)));
   for(let k=hi;k<=lo;k++){
    dot(...pos(f*rad,k*height/rows),k===lo||k===hi?bright:k<hi+2?fringe:k>lo-3?shade:bell,1.55,1.55)
   }
   if(j%3===0)dot(...pos(f*rad,(lo+1)*height/rows),tint)
  }
  for(let k=-2;k<=2;k++)for(let j=0;j<rows;j++)dot(...pos(k*rad*.39*sqrt(j/rows),height*(j/rows-1)),rib);
  for(let i=0;i<r*.84;i++)dot(...pos((rand()-.5)*rad*1.26,-height*(.22+rand()*.50)),fleck)
 }
 function jellies(t){
  rand=sequence(845);
  const radius=max(5,min(18*scale,w*edge*.46));
  jelly(w*(1-edge*.95),h*.332,radius,.24,t,0);
  jelly(w*(1-edge*1.41),h*.52,radius*.5,-.27,t,3);
  jelly(w*(1-edge*.61),h*.185,radius*.35,.18,t,5);
  jelly(w*.63,h*.37,13*scale,-.28,t,4);
  jelly(w*.686,h*.29,6*scale,.12,t,1.3)
 }
 function swimmers(t){
  const gold=night?['#516993','#91c7d4','#e3fff2']:['#b45648','#f79849','#fff0a9'];
  function fish(cx,cy,r,s,phase,turn=1){
   const beat=sin(t*6.2+phase),x=cx,y=cy+.12*r*cos(t*2+phase);
   const wide=r*turn,len=wide*(1.5+.15*beat);
   // Keep the tail attached through the turn. A continuous heading lets
   // the tail pass behind the body before it appears on the other side.
   fill(gold[1]);g.beginPath();
   g.moveTo(x-s*wide*.48,y);
   g.lineTo(x-s*len,y+beat*.43-r*.55);
   g.lineTo(x-s*len,y+beat*.43+r*.55);
   g.closePath();g.fill();
   oval(x,y,wide,r*.49,gold[0]);oval(x,y-1,wide*.92,r*.38,gold[1]);
   line(x-s*wide*.36,y-1,x+s*wide*.55,y-1,gold[2]);
   if(r>3){dot(x+s*wide*.53,y-1,'#101b33');line(x,y,x-s*wide*.37,y+1.8+beat*.72,gold[0])}
  }
  // The near fish bank as they turn, narrowing to a head-on silhouette.
  for(const [initial,z,r,p] of [[-.16,.28,8,0],[.67,.235,4,1],[-.9,.355,5,3],[.4,.401,6,5],[-.13,.47,3,6]]){
   let a=t*(.54+.064*cos(p))+initial+.15*sin(t*.91+p);
   let u=1+.72*sin(a),v=z+.034*cos(a)+.009*sin(1.5*t+p);
   fish(w*edge*u,v*h,max(3,min(r*scale,w*edge*.24)),Math.tanh(4*cos(a)),p,.37+.63*(1-exp(-9*cos(a)**2)))
  }
  for(let i=0;i<6;i++){
   const u=(.33+i*.029-.035*t)%1.12;
   fish(w*((u+1.16)%1.12-.04),h*(.65+.033*sin(i*8)+.021*cos(.54*t+i*.44)),max(2,scale*(3+i%4)),-1,i)
  }
  if(w<=370)for(let i=0;i<4;i++){
   fish(w*((.36+i*.094+.044*t+.05)%1.1-.05),h*(.966+.007*sin(i*2+t)),[3.5,2.5,4.2,3][i],1,i*2)
  }
 }
 function surface(t){
  // Faint highlights spread along the underside of the surface.
  rand=sequence(3552);
  for(let i=0;i<w*.43;i++){
   const x=rand()*w,y=rand()*h*.094,phase=rand()*PI*2;
   const amount=.5+.5*sin(1.46*t+phase+sin(.45*t+x*.04));
   g.globalAlpha=amount*.32;
   dot(x+5*sin(t*.67+y),y+1.3*sin(t*.81+phase),col[6],1+(4+10*rand())*amount);
  }
  g.globalAlpha=1;
  rand=sequence(1987452769);
  for(let i=0;i<w/6;i++){
   const x=rand()*w+5*sin(.55*t+i),y=h*((rand()+1-((t*.008)%1))%1);
   g.globalAlpha=(.44+.36*cos(t*1.41+i))*min(1,y/22,(h-y)/22);
   dot(x,y,col[7])
  }
  g.globalAlpha=1
 }
 function bubbles(t){
  for(let i=0;i<40;i++){
   const a=i*17.28,x=(i%2?w*edge*1.32:w*(1-edge*.81))+sin(a)*w*edge*.29+sin(a*.2+t*.96)*3;
   const y=h*(.9-((i*.618+t*(.024+.008*sin(a)))%.85)),r=i%5===0?2:1;
   g.globalAlpha=max(0,min(1,(.9-y/h)*14,(y/h-.05)*14));
   if(r===2){oval(x,y,r,r,'#a3fff84a');dot(x-1,y-1,'#edfff9');dot(x+1,y+1,col[7]+'bd')}
   else dot(x,y,col[7]+'a6')
  }
  g.globalAlpha=1
 }
 function draw(t){
  g.drawImage(base,0,0);
  surface(t);shoaling(t);sway(t);
  g.drawImage(shore,0,0);
  jellies(t);swimmers(t);bubbles(t);suspension(t/.64)
 }
 function frame(now){
  if(!c.isConnected||seaPaused||document.hidden)return;
  tideFrame=requestAnimationFrame(frame);
  if(lastPaint===null)lastPaint=now;
  const dt=now-lastPaint;
  // Follow display refresh, discarding long stalls instead of jumping ahead.
  if(dt<=0)return;
  elapsed+=min(33.34,dt)*.001*.64;
  lastPaint=now;
  draw(elapsed)
 }
 draw(elapsed);
 if(!seaPaused&&!document.hidden)tideFrame=requestAnimationFrame(frame)
}

}
function suspension(seconds){
 const phase=seconds*Math.PI*2;
 const smooth=u=>{const a=Math.min(1,Math.max(0,u));return a*a*(3-2*a)};
 let blink=0;
 for(const onset of [3.8,9.9,17.6]){
  const t=seconds%20.8-onset;
  if(t>=0&&t<=.21)blink=smooth(t/.065)*(1-smooth((t-.085)/.125))
 }
 const sin=Math.sin;
 for(const figure of document.querySelectorAll('.D .plate .suspension, #pop[open] .suspension')){
  // The Recovery Console translates the registered portrait with independent periods.
  const dx=1.7*sin(phase/13)*917/526, dy=4*sin(phase/9.5)*917/526;
  figure.setAttribute('transform','translate('+dx+' '+dy+')');
  figure.querySelector('.brine-eyes').setAttribute('opacity',blink)
 }
 for(const [i,air] of Array.from(document.querySelectorAll('.D .plate .brine-air, #pop[open] .brine-air')).entries()){
  const j=i%6,f=(j*.359+seconds*(j%3===0?2:1)/8)%1;
  air.setAttribute('transform','translate('+(2.1*sin(6*f+j))+' '+(78-102*f)+')');
  air.setAttribute('opacity',.87*Math.min(1,6*f,6*(1-f)))
 }
}
