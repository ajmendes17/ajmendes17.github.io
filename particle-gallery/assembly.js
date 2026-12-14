// A single scroll position drives the camera, parts, annotations and chapter links.
const section = document.querySelector('.assembly');
const stage = section.querySelector('.assembly-stage');
const view = section.querySelector('.assembly-view');
const notes = Array.from(section.querySelectorAll('.assembly-notes > div'));
const nav = section.querySelector('nav');
const last = notes.length - 1;
const clamp = n => Math.min(1, Math.max(0,n));
const ease = n => clamp(n)**2 * (3-2*clamp(n));
const motion = matchMedia('(prefers-reduced-motion: reduce), (max-height: 580px)');
let active = -1, scheduled = false, draw, loading = false, failed = false;
const buttons = notes.map(({dataset},i) => {
  const button = document.createElement('button');
  const number = document.createElement('span');
  number.textContent = String(i+1).padStart(2,'0');
  button.append(number,dataset.tab);
  button.setAttribute('aria-label', dataset.tab);
  button.addEventListener('click', () => {
    const top = scrollY + section.getBoundingClientRect().top;
    scrollTo({top:top + (section.offsetHeight-stage.offsetHeight)*i/last, behavior:'smooth'});
  });
  nav.append(button);
  return button;
});

function syncLayout(){
  const live = !motion.matches && !failed;
  section.classList.toggle('live', live);
  if (!live) {
    notes.forEach(note => note.removeAttribute('aria-hidden'));
    active = -1;
  }
  requestDraw();
}
function requestDraw(){
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(update);
}
function update(){
  scheduled = false;
  if (!section.classList.contains('live') || document.hidden) return;
  const rect = section.getBoundingClientRect();
  if (rect.top > innerHeight * 2 || rect.bottom < -innerHeight) return;
  if (!loading) {
    loading = true;
    setup().then(render => {draw=render;requestDraw()}).catch(error => {
      console.warn('Using still satellite view',error);
      failed = true;
      syncLayout();
    });
  }
  const step = last * clamp(-rect.top/(rect.height-stage.offsetHeight));
  const current = Math.round(step);
  if (active !== current) {
    active = current;
    notes.forEach((note,i) => {
      note.classList.toggle('current',i===current);
      note.setAttribute('aria-hidden',String(i!==current));
      if (i===current) buttons[i].setAttribute('aria-current','step');
      else buttons[i].removeAttribute('aria-current');
    });
    view.querySelector('span').textContent = notes[current].dataset.part;
  }
  buttons.forEach((button,i)=>button.style.setProperty('--fill',clamp(step-i+.5)));
  // Paint the first pose before the gallery snaps into this section.
  if (draw && rect.bottom>0 && rect.top<innerHeight*1.2) draw(step,current);
}

async function setup(){
  const T = await import('../assets/vendor/three-assembly.js');
  const model = await new T.GLTFLoader().loadAsync(new URL('../assets/assembly.glb',import.meta.url).href);
  const scene = new T.Scene();
  const cam = new T.OrthographicCamera(-1,1,1,-1,.1,80);
  const canvas = view.querySelector('canvas');
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .89;
  const studio = new T.RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio,.04).texture;
  scene.environmentIntensity = .34;
  studio.dispose();
  pmrem.dispose();
  const sun = new T.DirectionalLight(0xffdaa1,2.1);
  sun.position.set(5,6,4);
  const rim = new T.DirectionalLight(0xa1d1ff,2.6);
  rim.position.set(-4,2,-4);
  scene.add(model.scene, sun, rim, new T.HemisphereLight(0xcbe5ff,0x584b41,.39));
  const meshes=[];
  model.scene.traverse(o=>{
    if (o.isMesh) meshes.push({o,origin:o.position.clone(),part:o.userData.part});
  });
  // GLB coordinates: Y up, Z forward. Each pose specifies a target, eye direction,
  // framing width, roll, then the leader's anchor in the assembled model.
  const poses = [
    [[0,.14,0],[.46,.67,1],10.1,.39, 'frame',[.7,.48,.6]],
    [[2.64,.12,0],[.25,1.15,1],8.5,.22, 'arrayR',[3,.31,0]],
    [[-.12,1.06,0],[.53,.7,1],7.65,.10, 'dish',[-.48,.97,-.39]],
    [[0,-1.57,4.32],[1.45,.38,1],3.85,-.08, 'lens',[.05,-.14,1.37]],
    [[.32,0,1.1],[.58,.30,1],5.35,.12, 'computer',[0,.035,.44]],
    [[0,.18,0],[.32,.5,1],13.7,.24, 'dish',[-.48,.97,-.39]],
    [[0,.14,0],[-.54,.74,1],10.2,-.36, 'frame',[.2,.75,0]]
  ];
  const shifts = {};
  const move = (key,x,y,z) => {shifts[key] = new T.Vector3(x,y,z)};
  const guides = view.querySelector('.guides');
  const line = view.querySelector('.leader'), dot=view.querySelector('circle');
  const label = view.querySelector('span');
  let width,height,previousStep;
  canvas.addEventListener('webglcontextlost',()=>{
    failed=true;syncLayout();
  });
  return (step,current)=>{
    const w=view.clientWidth, h=view.clientHeight;
    if (!w || !h) return;
    if (previousStep===step && w===width && h===height) return;
    previousStep=step;
    if (w!==width || h!==height) {
      width=w;height=h;
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(2400000/(w*h))));
      renderer.setSize(w,h,false);
    }
    const a = Math.min(last-1,Math.floor(step));
    const t = ease((step-a-.08)/.84);
    const start=poses[a], end=poses[a+1];
    const vector = i=>new T.Vector3(...start[i]).lerp(new T.Vector3(...end[i]),t);
    const scalar = i=>start[i]+(end[i]-start[i])*t;
    const spread = (open,close) => ease((step-open)/.72)*(1-ease((step-close)/(5.94-close)));
    const wings=spread(.14,5.39), signal=spread(1.11,5.32), optics=spread(2.1,5.27);
    const door=ease((step-3.03)/.5)*(1-ease((step-5.29)/.32));
    const board=ease((step-3.48)/.43)*(1-ease((step-5.06)/.25));
    // Continue moving the wings and optics clear of the camera during close-ups.
    const focus = ease((step-1.1)/.72)*(1-ease((step-4.1)/.82));
    const clear = ease((step-3.14)/.8)*(1-ease((step-4.08)/.82));
    const macro = ease((step-2.1)/.8)*(1-ease((step-3.14)/.65));
    for (const [side,sign] of [['L',-1],['R',1]]) {
      move('array'+side,sign*(1.55*wings+4*focus),0,0);
      move('module'+side,sign*(.65*wings+2.9*clear),0,0);
      move('mast'+side,sign*1.18*signal,1.2*signal,0);
      move('tracker'+side,sign*.57*signal,.68*signal+2*clear,0);
    }
    move('frame',0,0,0);
    move('dish',-.15*signal,1.45*signal+1.9*clear,0);
    move('barrel',0,-1.32*optics,1.08*optics+1.9*macro+4*clear);
    move('hood',0,-1.50*optics,1.62*optics+1.9*macro+4*clear);
    move('lens',0,-1.68*optics,2.16*optics+1.9*macro+4*clear);
    move('door',2.12*ease((door-.3)/.7),-.48*door,.86*ease(door*3));
    move('computer',0,0,1.75*board);
    for(const {o,origin,part} of meshes) o.position.copy(origin).add(shifts[part]);
    const center=vector(0);
    cam.position.copy(vector(1).normalize().multiplyScalar(20)).add(center);
    cam.lookAt(center);
    // Use the extra vertical space on phones for the full-span views.
    const portrait = clamp((h/w-.9)*2) * (1-ease(step)+ease(step-4));
    cam.rotateZ(-scalar(3)*(1+portrait));
    const span=scalar(2)*Math.max(1,w/h*.59)*(1-.1*portrait);
    cam.right=span/2;cam.left=-cam.right;
    cam.top=span*h/w/2;cam.bottom=-cam.top;
    cam.updateProjectionMatrix();
    renderer.render(scene,cam);
    view.classList.add('ready');
    // Project guide lines using the same camera as the moving meshes.
    const project = v => {
      const p = v.project(cam);
      return [(1+p.x)*w/2,(1-p.y)*h/2];
    };
    const links = [
      ['arrayL',-.85,.24,0],['arrayR',.85,.24,0],['dish',-.48,.97,-.39],
      ['trackerL',-.38,.84,.34],['trackerR',.38,.84,.34],
      ['computer',0,0,.44],['door',.8,0,.7],['barrel',.05,-.14,1.37]
    ];
    const paths = [];
    for (const [part,...coords] of links) {
      if (shifts[part].length() < .1 || shifts[part].length()>2.6) continue;
      const v = new T.Vector3(...coords);
      paths.push('M'+project(v.clone())+' L'+project(v.add(shifts[part])));
    }
    guides.setAttribute('d', paths.join(' '));
    const [,,,,key,anchor]=poses[current];
    const [x,y]=project(new T.Vector3(...anchor).add(shifts[key]));
    const tx=label.offsetLeft, ty=label.offsetTop+label.offsetHeight/2;
    line.setAttribute('d',`M${x},${y} L${tx-20},${ty} H${tx}`);
    dot.setAttribute('cx',x);dot.setAttribute('cy',y);
    const opacity=clamp((.5-Math.abs(step-current))*5);
    line.style.opacity=dot.style.opacity=label.style.opacity=opacity;
  };
}
motion.addEventListener('change',syncLayout);
addEventListener('scroll',requestDraw,{passive:true});
addEventListener('resize',requestDraw);
document.addEventListener('visibilitychange',requestDraw);
new ResizeObserver(requestDraw).observe(view);
syncLayout();
