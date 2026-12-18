(() => {
// Each point keeps its identity across the sampled surfaces.
const canvas = document.querySelector('canvas[data-sculpture], .sculpture-stage canvas, main > canvas');
const ctx = canvas.getContext('2d');
const chapters = [...document.querySelectorAll('article[id^=project-]')];
const isCase = canvas.hasAttribute('data-sculpture');
const caseIndex = Number(canvas.dataset.sculpture);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
if (isCase) {
  const hero=canvas.closest('.case-particle-hero');
  const header=document.querySelector('.site-header');
  const alignCase=()=>hero.style.setProperty('--case-offset', (hero.getBoundingClientRect().top+scrollY)+'px');
  alignCase();
  new ResizeObserver(alignCase).observe(header);
  addEventListener('resize',alignCase);
}

// A native link over the visible cloud also supports touch and open-in-new-tab.
const sculptureLink=isCase ? null : document.createElement('a');
const projectLinks=chapters.map(chapter=>chapter.querySelector('a'));
let selectedLink;
if(sculptureLink){
  sculptureLink.className='sculpture-link';
  sculptureLink.tabIndex=-1; // The adjacent View project link is the keyboard stop.
  sculptureLink.hidden=true;
  canvas.after(sculptureLink);
  sculptureLink.addEventListener('click',event=>{
    if(event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
    event.preventDefault();
    selectedLink.click();
  });
}
function updateSculptureLink(index,left,top){
  const link=projectLinks[index];
  if(link!==selectedLink){
    selectedLink=link;
    sculptureLink.href=link.href;
    sculptureLink.setAttribute('aria-label','View '+chapters[index].querySelector('h1,h2').textContent);
  }
  // Sample the projected cloud so narrow and edge-on objects have a useful hit area.
  let xMin=Infinity,yMin=Infinity,xMax=-Infinity,yMax=-Infinity;
  for(let i=0;i<projected.length;i+=64){
    const x=projected[i],y=projected[i+1];
    xMin=Math.min(xMin,x);xMax=Math.max(xMax,x);
    yMin=Math.min(yMin,y);yMax=Math.max(yMax,y);
  }
  sculptureLink.style.left=Math.round(left+xMin-8)+'px';
  sculptureLink.style.top=Math.round(top+yMin-8)+'px';
  sculptureLink.style.width=Math.max(44,Math.ceil(xMax-xMin+16))+'px';
  sculptureLink.style.height=Math.max(44,Math.ceil(yMax-yMin+16))+'px';
  sculptureLink.hidden=false;
}
const tau = Math.PI * 2;
let seed = 824;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function box(x, y, z, width, height, depth) {
  const face = random() * (width * height + width * depth + height * depth);
  const edge = random() < .5 ? -.5 : .5;
  let a = random() - .5, b = random() - .5, c = random() - .5;
  if (face < width * height) c = edge;
  else if (face < width * (height + depth)) b = edge;
  else a = edge;
  return [x + a * width, y + b * height, z + c * depth];
}
function glassesRim(side,u,v) {
  const rounded=n=>Math.sign(n)*Math.pow(Math.abs(n),.62);
  const tube=.041*Math.cos(tau*v);
  return [side*.535+(.397+tube)*rounded(Math.cos(tau*u)),
          (.293+tube)*rounded(Math.sin(tau*u)),.68+.045*Math.sin(tau*v)];
}
function glasses() {
  const side=random()<.5 ? -1 : 1;
  const part=random();
  if(part<.62) return glassesRim(side,random(),random());
  if(part<.69) return box(0,-.105,.68,.31,.072,.09);
  if(part<.9) return box(side*.93,-.155,.04,.085,.13,1.28);
  if(part<.97) return box(side*.93,-.07,-.67,.08,.24,.16);
  return [...box(side*.93,-.155,.68,.12,.11,.1),.32];
}
// Keep case sculpture IDs independent of the order of featured work.
const samplers=[gear,textbookStack,lock,chart,pawn,fieldRadio,glasses];
const galleryOrder=chapters.map(article=>samplers[Number(article.dataset.sculpture)]);
const shapes=isCase ? samplers : galleryOrder;
function gear() {
  const angle = random() * tau;
  const rim = .83 + .16 * Math.min(1, Math.max(0, 1.1 + 2 * Math.cos(12 * angle)));
  const face = random();
  const radius = face < .7 ? Math.sqrt(.11 + random() * (rim * rim - .11)) : face < .94 ? rim : .33;
  const depth = face < .7 ? (random() < .5 ? -.17 : .17) : .34 * (random() - .5);
  return [radius * Math.cos(angle), radius * Math.sin(angle), depth];
}
function textbookStack() {
  const level = Math.floor(random()*3);
  const binding = random();
  const thickness = .26;
  let surface, tone;
  if (binding < .5) {
    surface = box(0, random()<.5 ? -.155 : .155, 0, 1.68,.045,1.08);
    tone = -.08;
  } else if (binding < .58) {
    surface = box(-.80,0,0,.08,.31,1.07);
    tone = -.14;
  } else {
    surface = box(0,0,0,1.55,thickness,.98);
    // Dense horizontal strata distinguish the cut page edges from the covers.
    tone = .22 + .13*Math.cos(surface[1]*210);
  }
  const [x,y,z] = surface;
  const twist = [-.24,.23,-.10][level];
  return [x*Math.cos(twist)+z*Math.sin(twist),y+.38*(level-1),
    z*Math.cos(twist)-x*Math.sin(twist),tone];
}
function lock() {
  if (random() < .67) return box(0,.31,0,1.25,.9,.44);
  const angle = random() * Math.PI, tube = random() * tau;
  const r = .43 + .085 * Math.cos(tube);
  if (random() < .3) return [(random()<.5?-1:1)*r,-.18-random()*.23,.085*Math.sin(tube)];
  return [r*Math.cos(angle),-.4-r*Math.sin(angle),.085*Math.sin(tube)];
}
function chart() {
  const heights = [.51,.87,.68,1.22,1.56];
  const i = Math.floor(random()*heights.length);
  return box((i-2)*.37,.78-heights[i]/2,0,.24,heights[i],.48);
}
function pawn() {
  const profile = [[-.95,.01],[-.90,.16],[-.77,.24],[-.63,.21],[-.53,.13],[-.47,.28],[-.38,.29],[-.30,.15],[.0,.17],[.37,.32],[.47,.43],[.55,.38],[.65,.49],[.79,.49],[.83,0]];
  const i = Math.floor(random()*(profile.length-1));
  const [y,r] = profile[i], [nextY,nextR] = profile[i+1], t=random(), a=random()*tau;
  const radius = r+(nextR-r)*t;
  return [radius*Math.cos(a),y+(nextY-y)*t,radius*Math.sin(a)];
}
function fieldRadio() {
  const part = random();
  if (part < .47) {
    const [x,y,z] = box(0,.25,0,.91,1.24,.47);
    // Chamfer the handset shoulders and lower corners.
    return [x*(1-.95*Math.max(0,Math.abs(y-.25)-.50)),y,z,-.12];
  }
  if (part < .64) {
    const angle=random()*tau, h=random(), radius=.055-.022*h;
    return [-.29+Math.cos(angle)*radius,-.34-.72*h,Math.sin(angle)*radius,.15];
  }
  if (part < .70) return box(.24,-.42,0,.16,.16,.18);
  if (part < .81) return [...box(0,-.03,.25,.62,.27,.045),.32];
  if (part < .96) {
    const rib=Math.floor(random()*5);
    return [...box(0,.23+rib*.085,.248,.59,.026,.047),.25];
  }
  return [...box(-.46,.13,0,.06,.30,.20),.10];
}
const palette = Array.from({length:64}, (_,i) => {
  const t=i/63;
  return `rgb(${Math.round(83+171*t)},${Math.round(42+153*t*t)},${Math.round(31+122*t*t*t)})`;
});
const points = Array.from({length:matchMedia("(max-width:700px)").matches ? 21000 : 42000}, () => {
  const azimuth=random()*tau, vertical=random()*2-1, radial=Math.sqrt(1-vertical*vertical);
  const distance=.45+random()*1.3;
  return {forms:shapes.map(sample=>sample()),burst:[Math.cos(azimuth)*radial*distance,vertical*distance,Math.sin(azimuth)*radial*distance],grain:random()};
});
// Center the horizontal footprint of every form on the turntable axis.
const centers=points[0].forms.map(()=>[0,0,0]);
for (let i=0;i<points[0].forms.length;i++) {
  for (const axis of [0,2]) {
    const values=points.map(point=>point.forms[i][axis]);
    const center=(Math.max(...values)+Math.min(...values))/2;
    centers[i][axis]=center;
    for (const point of points) point.forms[i][axis]-=center;
  }
}
const depthBins=Array.from({length:96},()=>[]);
const projected=new Float32Array(points.length*4);
// Screen-space offsets let particles yield to the cursor while their 3D forms keep turning.
const displacement = new Float32Array(points.length * 2);
const pointer = {x:Infinity, y:Infinity};
function releasePointer() {
  pointer.x = pointer.y = Infinity;
}
addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return releasePointer();
  pointer.x = event.clientX;
  pointer.y = event.clientY;
}, {passive:true});
addEventListener('pointerout', event => { if (!event.relatedTarget) releasePointer(); });
addEventListener('blur', releasePointer);
let angle=0, previousTime=0, focusSpread=0;
// The viewer freezes this frame while a case study is open. Copy it so the
// receiving page can reuse the same particles, including pointer displacement.
if (!isCase) addEventListener('sculpture-snapshot', ({detail}) => {
  const {left, top} = canvas.getBoundingClientRect();
  Object.assign(detail, {left, top, angle, projected: projected.slice(), palette});
});
// Keep the turntable orientation through a same-tab project navigation.
try {
  const key='sculpture-entry';
  if(isCase){
    const entry=JSON.parse(sessionStorage.getItem(key));
    if(entry?.path===location.pathname && Date.now()-entry.time<15000) angle=entry.angle;
    sessionStorage.removeItem(key);
  } else {
    addEventListener('click',event=>{
      const link=event.target.closest('article[id^="project-"] a');
      if(link && !event.metaKey && !event.ctrlKey) {
        sessionStorage.setItem(key,JSON.stringify({path:new URL(link.href).pathname,angle,time:Date.now()}));
      }
    });
  }
} catch { /* Storage is optional for direct entry. */ }
// Cache the lit plinth at display resolution. Only the particles move.
const display = document.createElement('canvas');
function paintDisplay(w,h,ratio) {
  display.width = Math.round(w*ratio);
  display.height = Math.round(h*ratio);
  const g = display.getContext('2d');
  const unit = Math.min(w,h);
  g.setTransform(ratio*unit,0,0,ratio*unit,ratio*w/2,ratio*h*.46);
  const beam = g.createRadialGradient(0,-.62,.01,0,-.18,.78);
  beam.addColorStop(0,'rgba(255,226,180,.20)');
  beam.addColorStop(.62,'rgba(237,204,161,.065)');
  beam.addColorStop(1,'rgba(237,204,161,0)');
  g.fillStyle=beam;
  g.fillRect(-w/unit,-h/unit,2*w/unit,2*h/unit);
  const oval=(y,rx,ry,fill)=>{
    g.beginPath();g.ellipse(0,y,rx,ry,0,0,tau);g.fillStyle=fill;g.fill();
  };
  function glow(y,rx,ry,color){
    g.save();
    g.translate(0,y);
    g.scale(rx,ry);
    const gradient=g.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=gradient;
    g.fillRect(-1,-1,2,2);
    g.restore();
  }
  // Light scattered into the air immediately above the stone.
  g.save();
  g.translate(0,.322);
  g.scale(.40,.25);
  const haze=g.createRadialGradient(0,0,.05,0,0,1);
  haze.addColorStop(0,'rgba(255,177,89,.20)');
  haze.addColorStop(.48,'rgba(255,158,72,.09)');
  haze.addColorStop(1,'rgba(246,135,62,0)');
  g.fillStyle=haze;
  g.fillRect(-1,-1,2,1);
  g.restore();
  glow(.448,.52,.091,'rgba(232,126,71,.60)');
  oval(.437,.326,.041,'rgba(22,15,12,.75)');
  glow(.443,.386,.033,'rgba(255,168,90,.64)');
  const stone=g.createLinearGradient(-.35,0,.35,0);
  stone.addColorStop(0,'#25241f');stone.addColorStop(.27,'#5d5648');stone.addColorStop(.7,'#413d35');stone.addColorStop(1,'#262520');
  oval(.413,.35,.047,stone);
  g.fillStyle=stone;g.fillRect(-.35,.327,.7,.086);
  oval(.329,.35,.047,'#a3967c');
  const top=g.createRadialGradient(-.04,.32,0,0,.32,.36);
  top.addColorStop(0,'#938772');top.addColorStop(1,'#514c40');
  oval(.326,.35,.046,top);
  // Mineral flecks follow the curved face and the elliptical top.
  for (let i=0;i<11000;i++) {
    const x=random()*.70-.35;
    const edge=Math.sqrt(1-(x/.35)**2);
    const y=.326-edge*.046+random()*(.087+edge*.092);
    g.fillStyle=random()<.55?'rgba(15,14,12,.23)':'rgba(244,226,191,.19)';
    g.fillRect(x,y,.0007+random()*.002,.0006+random()*.0011);
  }

  // A continuous diffuser set into a dark machined channel, viewed in perspective.
  g.save();
  g.translate(0,.326);
  g.scale(1,.133);
  const spill=g.createRadialGradient(0,0,.20,0,0,.349);
  spill.addColorStop(0,'rgba(255,177,84,0)');
  spill.addColorStop(.62,'rgba(255,183,106,.40)');
  spill.addColorStop(1,'rgba(255,177,84,0)');
  g.fillStyle=spill;
  g.beginPath();g.arc(0,0,.349,0,tau);g.fill();
  g.beginPath();g.arc(0,0,.292,0,tau);
  g.strokeStyle='#443025';g.lineWidth=.020;g.stroke();
  g.strokeStyle='#d29154';g.lineWidth=.013;g.stroke();
  g.strokeStyle='#ffe5ac';g.lineWidth=.008;g.stroke();
  g.restore();

  // Catch a narrow highlight along the near lip of the bevel.
  g.beginPath();
  g.ellipse(0,.327,.349,.046,0,.10,Math.PI-.10);
  g.strokeStyle='rgba(255,211,145,.56)';
  g.lineWidth=.0016;
  g.stroke();
}
// Project a sample of each form onto the top plane. Wider forms cast wider shadows.
const shadows = points[0].forms.map((_,index)=>{
  const layer=document.createElement('canvas');
  layer.width=360; layer.height=56;
  const g=layer.getContext('2d');
  g.fillStyle='rgba(12,10,8,.12)';
  for(let i=0;i<points.length;i+=6){
    const [x,y,z]=points[i].forms[index];
    g.beginPath();
    g.ellipse(178+x*129+z*15-y*14,27+z*18+y*3,5,2,0,0,tau);
    g.fill();
  }
  return layer;
});
const renderSolid=isCase ? createSolidSculpture(caseIndex) : null;
const bloomLayer=isCase ? document.createElement('canvas') : null;
const wave=isCase ? new Float32Array(points.length) : null;
const solidHeights=isCase ? points.map(point=>point.forms[caseIndex][1]) : [];
const bottom=Math.max(...solidHeights),top=Math.min(...solidHeights);
const bloomContext=bloomLayer?.getContext('2d');
function paintFusionGlow(width,height,strength){
  if(!bloomContext || strength<.01)return;
  const w=Math.ceil(width/5),h=Math.ceil(height/5);
  if(bloomLayer.width!==w || bloomLayer.height!==h){
    bloomLayer.width=w;bloomLayer.height=h;
  }
  bloomContext.clearRect(0,0,w,h);
  bloomContext.fillStyle='rgba(255,190,111,.21)';
  for(let offset=0;offset<projected.length;offset+=20){
    if(wave[offset/4]<=0 || wave[offset/4]>=1)continue;
    bloomContext.fillRect(projected[offset]/5,projected[offset+1]/5,1.8,1.8);
  }
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=strength*.53;
  ctx.filter='blur(8px)';
  ctx.drawImage(bloomLayer,0,0,width,height);
  ctx.globalAlpha=strength*.40;
  ctx.filter='blur(2px)';
  ctx.drawImage(bloomLayer,0,0,width,height);
  ctx.restore();
}
let revealTime=0;
let departing=false;
addEventListener('sculpture-return',event=>{
  if(isCase){
    departing=true;
    revealTime=Math.min(1020,revealTime);
    event.detail.angle=angle;
  } else {
    angle=event.detail.angle;
    previousTime=0;
  }
  requestDraw();
});
let scheduled=false;
function draw(now) {
  scheduled=false;
  if (!ctx) return;
  const width=canvas.clientWidth, height=canvas.clientHeight, ratio=Math.min(devicePixelRatio,2);
  if(canvas.width!==Math.round(width*ratio)||canvas.height!==Math.round(height*ratio)){
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);

  const bounds=(isCase ? canvas : chapters[0]).getBoundingClientRect();
  if(document.hidden || document.documentElement.classList.contains("case-open") || bounds.top>=innerHeight || (isCase ? bounds.bottom : chapters.at(-1).getBoundingClientRect().bottom)<=0){
    if(sculptureLink)sculptureLink.hidden=true;
    previousTime=0;
    return;
  }
  ctx.clearRect(0,0,width,height);
  const spinning=!reduced.matches;
  if(spinning && previousTime) angle=(angle+Math.min(100,now-previousTime)*tau/(isCase?36000:24000))%tau;
  const elapsed=Math.min(100,previousTime ? now-previousTime : 16);
  const response=1-Math.exp(-elapsed/85);
  previousTime=now;
  if (display.width !== canvas.width || display.height !== canvas.height) paintDisplay(width,height,ratio);
  ctx.drawImage(display,0,0,width,height);
  const progress=isCase ? caseIndex : Math.min(chapters.length-1,Math.max(0,-bounds.top/bounds.height));
  const current=reduced.matches?Math.round(progress):Math.floor(progress);
  const phase=Math.min(1,Math.max(0,progress-current));
  const t=phase*phase*(3-2*phase), scatter=.78*Math.sin(Math.PI*phase)**2;
  // Keep a little residual spread after the scroll locks, then resolve the silhouette.
  focusSpread=spinning ? Math.max(scatter*.18,focusSpread*Math.exp(-elapsed/175)) : 0;
  if(focusSpread<.0008) focusSpread=0;
  // Rotate the outgoing cloud around the display axis as it disperses.
  // Driving the arc from scroll position keeps reverse scrubbing continuous.
  const arc=.95*Math.sin(Math.PI*phase), curlCos=Math.cos(arc), curlSin=Math.sin(arc);
  const turn=reduced.matches?0:angle;
  const yaw=turn-.38+.65*scatter, scale=Math.min(width,height)*.31;
  const unit=Math.min(width,height);
  if(departing)revealTime=Math.max(0,revealTime-elapsed*2.5);
  else if(isCase && (!window.frameElement?.classList.contains('project-viewer') || window.frameElement.classList.contains('ready'))) revealTime+=elapsed;
  const linearReveal=isCase ? (reduced.matches ? 1 : Math.min(1,Math.max(0,(revealTime-120)/900))) : 0;
  const reveal=linearReveal*linearReveal*(3-2*linearReveal);
  const shadowRect=[width/2-.34*unit,height*.46+.29*unit,.68*unit,.07*unit];
  ctx.save();
  const shadowX=width/2, shadowY=height*.46+.325*unit;
  ctx.translate(shadowX,shadowY);
  ctx.scale(1,.13);
  ctx.rotate(-turn);
  ctx.scale(1,1/.13);
  ctx.translate(-shadowX,-shadowY);
  ctx.globalAlpha=.38*(1-t)*(1-.7*scatter);
  ctx.drawImage(shadows[current],...shadowRect);
  if(t>0){
    ctx.globalAlpha=.38*t*(1-.7*scatter);
    ctx.drawImage(shadows[current+1],...shadowRect);
  }
  ctx.restore();
  const lift=isCase ? reveal*(.326*unit-bottom*.98*scale) : 0;
  if(reveal>0){
    ctx.save();
    ctx.translate(shadowX,shadowY);
    const contactWidth=[.18,.77,.55,.83,.43,.43][current]*scale;
    ctx.scale(contactWidth,Math.max(3,contactWidth*.14));
    const contact=ctx.createRadialGradient(0,0,0,0,0,1.12);
    contact.addColorStop(0,'rgba(16,13,10,.72)');
    contact.addColorStop(.64,'rgba(16,13,10,.44)');
    contact.addColorStop(1,'rgba(16,13,10,0)');
    ctx.fillStyle=contact;
    ctx.globalAlpha=reveal*reveal;
    ctx.fillRect(-1.12,-1.12,2.24,2.24);
    ctx.restore();
  }
  ctx.translate(0,lift);
  if(renderSolid) renderSolid(ctx,width,height,ratio,scale,yaw,centers[current],reveal);
  if(reveal===1){
    if(spinning) requestDraw();
    return;
  }
  const fusion=Math.sin(Math.PI*reveal)**1.4;
  ctx.globalAlpha=1;
  for(const bin of depthBins) bin.length=0;
  const cosine=Math.cos(yaw), sine=Math.sin(yaw);
  const rect=canvas.getBoundingClientRect();
  const cursorX=pointer.x-rect.left, cursorY=pointer.y-rect.top-lift;
  const baseRadius=Math.max(34,Math.min(75,unit*.14));
  const radius=baseRadius*2.1;
  const stirAmplitude=baseRadius*.27;
  const seconds=now*.001;
  const interactive=spinning && cursorX>=0 && cursorX<=width && cursorY>=0 && cursorY<=height;
  for(let i=0;i<points.length;i++){
    const {forms,burst,grain}=points[i];
    const start=forms[current], end=forms[Math.min(current+1,forms.length-1)];
    const localPhase=Math.max(0,Math.min(1,(phase-grain*.12)/.88));
    const blend=localPhase*localPhase*(3-2*localPhase);
    const wobble=focusSpread ? focusSpread*Math.sin(seconds*(5+3*grain)+grain*19) : 0;
    const x=start[0]+(end[0]-start[0])*blend+(burst[0]*curlCos+burst[2]*curlSin)*scatter+burst[1]*wobble;
    const y=start[1]+(end[1]-start[1])*blend+burst[1]*scatter+burst[2]*wobble;
    const z=start[2]+(end[2]-start[2])*blend+(burst[2]*curlCos-burst[0]*curlSin)*scatter+burst[0]*wobble;
    const horizontal=x*cosine+z*sine;
    const depth=z*cosine-x*sine;
    const uplight=.17*Math.max(0,y+.12)**2;
    const ambient=Math.min(1,Math.max(0,uplight+.54+depth*.54-horizontal*.23-y*.16+grain*.20));
    const light=Math.max(0,Math.min(1,ambient+(start[3] || 0)*(1-t)+(end[3] || 0)*t));

    const size=(.55+light*.55+grain*.42)*Math.max(.7,scale/230);
    const offset=i*4;
    const px=width/2+horizontal*scale, py=height*.46+(y*.98+depth*.2)*scale;
    const dx=px-cursorX, dy=py-cursorY;
    const squared=dx*dx+dy*dy;
    let targetX=0, targetY=0;
    if(interactive && squared<radius*radius){
      const falloff=(1-squared/(radius*radius))**2;
      const amplitude=stirAmplitude*falloff;
      // Independent phases keep the center populated, even when the pointer is still.
      const phase=grain*tau;
      targetX=amplitude*(.75*Math.sin(seconds*(2.2+grain)+phase+burst[0]*2)+.25*Math.sin(seconds*4.1+phase*5));
      targetY=amplitude*(.75*Math.cos(seconds*(1.8+grain)+phase*3+burst[2]*2)+.25*Math.sin(seconds*3.7+phase*7));
    }
    const k=i*2;
    const settling=interactive && squared<radius*radius ? response : 1-Math.exp(-elapsed/(125+grain*85));
    displacement[k]+=(targetX-displacement[k])*settling;
    displacement[k+1]+=(targetY-displacement[k+1])*settling;
    projected[offset]=px+(spinning ? displacement[k] : 0);
    projected[offset+1]=py+(spinning ? displacement[k+1] : 0);
    const frontier=isCase ? (bottom-y)/(bottom-top)+.024*Math.sin(8*x+3*z)*Math.sin(6*z-y) : 0;
    const band=isCase && reveal>0 ? Math.max(0,Math.min(1,(reveal*1.26-frontier+.03)/.26)) : 0;
    if(isCase)wave[i]=band;
    if(band===1)continue;
    projected[offset+2]=size*Math.sqrt(1-band*band);
    projected[offset+3]=Math.round((light+(1-light)*Math.sin(Math.PI*band)*.95)*63);
    depthBins[Math.max(0,Math.min(95,Math.floor(48+depth*22)))].push(offset);
  }
  if(sculptureLink)updateSculptureLink(Math.round(progress),canvas.offsetLeft,canvas.offsetTop);
  for(const bin of depthBins){
    for(const offset of bin){
      ctx.fillStyle=palette[projected[offset+3]];
      const size=projected[offset+2];
      ctx.fillRect(projected[offset],projected[offset+1],size,size);
    }
  }
  ctx.globalAlpha=1;
  if(isCase)paintFusionGlow(width,height,fusion);
  if(spinning) requestDraw();
  const hint=document.querySelector('body > footer:not(.site-footer)');
  if(!isCase && hint && !document.querySelector('.orbit')) hint.hidden=progress>chapters.length-1.04;
}
function requestDraw(){if(!scheduled){scheduled=true;requestAnimationFrame(draw)}}
addEventListener('scroll',requestDraw,{passive:true});
addEventListener('resize',requestDraw);
reduced.addEventListener('change',()=>{previousTime=0;requestDraw()});
document.addEventListener('visibilitychange',()=>{previousTime=0;requestDraw()});
requestDraw();
})();
