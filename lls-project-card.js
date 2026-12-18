(() => {
  const notes = document.querySelectorAll('.map button');
  notes.forEach(node => node.disabled = false);
  notes.forEach(node => node.onclick = () => {
    notes.forEach(item => item.setAttribute('aria-pressed', item === node));
    document.querySelector('.vault p').textContent = node.dataset.note;
  });

  const choices = document.querySelector('.choices');
  const [direct, detour, hint] = choices.children;
  const feedback = document.querySelector('.feedback');
  let helped = false;
  choices.hidden = false;
  feedback.textContent = 'Choose a route to update the sample review below.';
  hint.onclick = () => {
    helped = true;
    feedback.textContent = 'Count the cost of each edge, even when a route has more stops.';
  };
  for (const answer of [direct, detour]) {
    answer.onclick = () => {
      const correct = answer === detour;
      direct.setAttribute('aria-pressed', !correct);
      detour.setAttribute('aria-pressed', correct);
      feedback.textContent = correct
        ? 'Correct. Going through B costs 3 + 2 = 5, saving 3 over the direct route.'
        : 'The direct route costs 8. Compare that with 3 + 2 through B. Try again.';
      document.querySelector('#result').textContent = correct
        ? helped ? 'Correct with hint' : 'Answered correctly'
        : 'Needs review';
      document.querySelector('#next').textContent = 'Next session · ' + (correct && !helped
        ? 'Move on to spanning trees' : 'Retry shortest paths without a hint');
    };
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const studio = document.querySelector('.studio');
  const sheet = document.querySelector('.sheet');
  const playback = document.querySelector('#playback');
  const blocks = [...sheet.querySelectorAll('[data-agent]')];
  const colors = ['#995028','#225dad','#18705b','#8a479c','#bb4b21','#356353','#6654ab','#394c73'];
  const crew = document.createElement('div');
  crew.className = 'crew';
  crew.setAttribute('aria-hidden','true');
  sheet.append(crew);
  let buildFrame, jobs = [];

  // Measure actual line endings. A moving clip preserves wrapping, selectable
  // text and the final layout even while several writers work simultaneously.
  function linesOf(block, rect) {
    const lines = [];
    const range = document.createRange();
    for (const line of block.querySelectorAll('p,h2,h3')) {
      range.selectNodeContents(line);
      for (const part of range.getClientRects()) {
        if (part.width < 1) continue;
        lines.push({x:part.left-rect.left, y:part.top-rect.top,
          width:part.width, height:part.height});
      }
    }
    return lines;
  }

  function prepare(block, i) {
    const rect = block.getBoundingClientRect();
    const board = sheet.getBoundingClientRect();
    const box = document.createElement('div');
    box.className = 'selection';
    box.style.cssText = '--agent:'+colors[i]+';left:'+(rect.left-board.left)+'px;top:'+(rect.top-board.top)+'px';
    const pointer = document.createElement('span');
    pointer.className = 'pointer';
    pointer.textContent = block.dataset.agent;
    box.append(pointer);
    crew.append(box);
    const lines = block.matches('figure,aside') ? [] : linesOf(block,rect);
    const start = [0,1050,350,1510,690,1970,1030,2900][i];
    block.style.clipPath = 'inset(0 100% 100% 0)';
    return {block,box,pointer,lines,start,rect, duration:lines.length ? (i ? 3500 : 2350) : 2000};
  }

  function drawJob(job, elapsed) {
    const {block,box,pointer,lines,start,duration,rect} = job;
    const t = (elapsed-start)/duration;
    if (t < 0 || job.done) return;
    if (t >= 1) {
      job.done = true;
      block.style.removeProperty('clip-path');
      box.remove();
      return;
    }
    box.style.opacity = Math.min(1,t*10,(1-t)*9);
    let x,y;
    if (lines.length) {
      const index = Math.floor(t*lines.length);
      const line = lines[index];
      const edge = line.y+line.height;
      x = line.x + line.width*Math.floor((t*lines.length-index)*50)/50;
      y = edge;
      const top = Math.max(0,line.y);
      block.style.clipPath = 'polygon(0 0,100% 0,100% '+top+'px,'+x+'px '+top+'px,'+x+'px '+edge+'px,0 '+edge+'px)';
      box.classList.add('writing');
      pointer.style.setProperty('--caret',line.height+'px');
    } else {
      const drag = ease(clamp(t/.8));
      x = rect.width*drag;
      y = rect.height*drag;
      box.style.width = x+'px';
      box.style.height = y+'px';
      block.style.clipPath = 'inset(0 '+(100-drag*100)+'% '+(100-drag*100)+'% 0)';
    }
    pointer.style.transform = 'translate('+x+'px,'+y+'px)';
    pointer.classList.toggle('flip',rect.left+x > innerWidth-145 || x > rect.width*.68);
  }

  function finish() {
    cancelAnimationFrame(buildFrame);
    jobs = [];
    crew.replaceChildren();
    blocks.forEach(block => block.style.removeProperty('clip-path'));
    sheet.classList.remove('building');
    playback.textContent = 'Replay build';
    playback.hidden = reduced.matches;
  }
  function build() {
    if (reduced.matches || sheet.contains(document.activeElement)) return;
    sheet.classList.add('building');
    playback.hidden = false;
    playback.textContent = 'Read now';
    jobs = blocks.map(prepare);
    const start = performance.now();
    function step(now) {
      for (const job of jobs) drawJob(job, now-start);
      if (jobs.every(job=>job.done)) finish();
      else buildFrame = requestAnimationFrame(step);
    }
    buildFrame = requestAnimationFrame(step);
  }
  playback.onclick = () => {
    if (jobs.length) finish();
    else {
      studio.scrollIntoView({behavior:'instant'});
      build();
    }
  };
  addEventListener('resize', () => { if (jobs.length) finish(); });
  sheet.addEventListener('focusin', finish);
  const reveal = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    reveal.disconnect();
    build();
  }, {rootMargin:'0px 0px -1px 0px'});
  if (!location.hash || location.hash === "#project-map") {
    reveal.observe(studio);
    document.querySelector(".open").addEventListener("click", () => {
      if (playback.hidden) {
        reveal.disconnect();
        build();
      }
    }, {once:true});
  }

  // Pin the particle emitter to the spine in the illustration's own coordinates.
  const canvas = document.querySelector('.library canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const toggle = document.querySelector('#motion');
  const replay = document.querySelector('#replay-book');
  canvas.width = 1672;
  canvas.height = 941;
  const motes = Array.from({length:145}, () => ({
    offset: Math.random(), speed: .08 + Math.random() * .14,
    drift: Math.random()*920 - 460, size: .6 + Math.random()*2.1
  }));
  let visible = false, paused = false, frame, time = 0, previous;
  // Sample the illuminated paper, binding and gold filaments in image space.
  // Ignore the table and the bright window above the book.
  const image = document.querySelector('.library img');
  const layer = document.querySelector('[data-particle-book]');
  const ink = layer.getContext('2d');
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => x*x*(3-2*x);
  let source, particles, progress = 1, returning = false;

  // Direct page visits have no gallery frame to inherit. Use the same three
  // alternating cover angles, page strata and warm copper lighting.
  function makeStack(count) {
    const points = [];
    for (let i=0; i<count; i++) {
      const level = i%3;
      const cover = Math.random()<.48;
      const face = Math.random()<.7;
      const side = Math.random()<.5 ? 1 : -1;
      const x = cover || face ? Math.random()*1.64-.82 : .8*side;
      const z = cover || !face ? Math.random()*1.04-.52 : .5*side;
      const y = cover ? side*.15 : (Math.random()-.5)*.26;
      const twist = [-.24,.23,-.10][level];
      points.push({x:x*Math.cos(twist)+z*Math.sin(twist),
        z:z*Math.cos(twist)-x*Math.sin(twist), y:y+.38*(level-1),
        tone:cover ? -.1 : .17+.12*Math.cos(y*210)});
    }
    const palette = Array.from({length:64}, (_,i) => {
      const t=i/63;
      return 'rgb('+[83+171*t,42+153*t*t,31+122*t*t*t].map(Math.round).join(',')+')';
    });
    return {points,palette,projected:new Float32Array(count*4),left:0,top:0};
  }

  function projectStack(t,left,top,width,height) {
    const yaw = -.94 + .57*ease(clamp(t/.53));
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const scale = width*.205;
    const {points,projected} = source;
    for (let i=0; i<points.length; i++) {
      const p = points[i];
      const spread = 1-ease(clamp((t-.045*(i%3))/.20));
      const x = p.x*cos+p.z*sin, depth = p.z*cos-p.x*sin;
      const k = 4*i;
      projected[k] = left + width*.66 + scale*(x+spread*(p.z*1.8+p.y));
      projected[k+1] = top + height*.49 + scale*(p.y+depth*.22+spread*(p.x*.76-p.z));
      projected[k+2] = Math.max(.72,scale/200)*(1-spread*.55);
      projected[k+3] = Math.round(63*clamp(.6+depth*.48-x*.15-p.y*.15+p.tone));
    }
  }

  function sampleBook(texture) {
    const sample = document.createElement('canvas');
    sample.width = 836;
    sample.height = 470;
    const brush = sample.getContext('2d');
    brush.drawImage(texture, 0, 0, 836, 470);
    const pixels = brush.getImageData(0, 0, 836, 470).data;
    const targets = [];
    for (let y=14; y<346; y++) {
      for (let x=304; x<805; x++) {
        const k = (y*836+x)*4;
        const light = pixels[k];
        const edge = Math.abs(light-pixels[k-836*4]);
        if (y < 180 && (x > 760 || light < 165)) continue;
        if (light < 80 && edge < 18) continue;
        if (light < 145 && edge < 9) continue;
        targets.push(k);
      }
    }
    if (!targets.length) return;
    if (!source) {
      source = makeStack(innerWidth < 700 ? 18000 : 32000);
      projectStack(.45,0,0,836,470);
    }
    const count = source.projected.length / 4;
    const cloud = [];
    for (let i=0; i<count; i++) {
      const k = targets[Math.floor(Math.random()*targets.length)];
      const x = ((k/4)%836 + Math.random())/836;
      const y = (Math.floor(k/4/836) + Math.random())/470;
      const grain = Math.random();
      cloud.push({x,y,grain,shine:pixels[k]/255,offset:i*4,
        bend:(Math.random()-.5)*.07, lift:Math.random()*.065});
    }
    // Pair successive page strata, then fan each stratum out from the spine.
    // Short horizontal runs keep the left and right covers from crossing.
    {
      const stack = source.projected;
      const offsets = cloud.map(p => p.offset).sort((a,b) => stack[a+1]-stack[b+1]);
      cloud.sort((a,b) => a.y-b.y);
      const run = Math.ceil(count/55);
      for (let i=0; i<count; i+=run) {
        const row = offsets.slice(i,i+run).sort((a,b) => stack[a]-stack[b]);
        const paper = cloud.slice(i,i+run).sort((a,b) => a.x-b.x);
        paper.forEach((point,j) => point.offset = row[j]);
      }
    }
    return cloud;
  }

  function dissolve() {
    layer.hidden = true;
    image.parentElement.style.opacity = '';
    progress = 1;
    // Release the backing surface after the handoff.
    layer.width = 0;
  }

  function renderBook() {
    if (!particles || progress >= 1) return;
    layer.hidden = false;
    const rect = layer.getBoundingClientRect();
    const art = image.getBoundingClientRect();
    const width = Math.round(rect.width), height = Math.round(rect.height);
    if (layer.width !== width || layer.height !== height) {
      layer.width = width;
      layer.height = height;
    }
    ink.clearRect(0,0,width,height);
    const left = art.left-rect.left, top = art.top-rect.top;
    const direct = !!source.points;
    const phase = direct ? clamp((progress-.37)/.63) : progress;
    if (direct) projectStack(progress,left,top,art.width,art.height);
    const reveal = ease(clamp((phase-.64)/.34));
    image.parentElement.style.opacity = reveal;
    ink.globalAlpha = 1-reveal*reveal;
    const stack = source.projected;
    const scale = Math.min(1.5, Math.max(.78, art.width/1150));
    for (const p of particles) {
      const k = p.offset;
      const u = ease(clamp((phase-.09-p.grain*.1)/.48));
      const sweep = 4*u*(1-u);
      const wing = (p.x-.65)*3;
      const x = left + p.x*art.width;
      const y = top + p.y*art.height;
      // Gallery coordinates are viewport-relative. Replay particles are already local.
      const fromX = source.left + stack[k] - (direct ? 0 : rect.left);
      const fromY = source.top + stack[k+1] - (direct ? 0 : rect.top);
      const size = stack[k+2];
      ink.fillStyle = p.grain > u ? source.palette[stack[k+3]]
        : p.shine + sweep*.22 > .86 ? '#fff2bb' : p.shine > .6 ? '#fbb553' : '#ae682d';
      const r = size*(1-u)+scale*(.65+p.shine*.9)*u;
      ink.fillRect(fromX+(x-fromX)*u + (p.bend+.04*wing)*sweep*art.width,
        fromY+(y-fromY)*u - (p.lift+.16*Math.abs(wing))*sweep*art.height, r, r);
    }
  }

  function enter(snapshot, texture = image) {
    source = snapshot?.projected ? snapshot : null;
    if (!ink || reduced.matches || paused || scrollY > 0 || !image.naturalWidth) return;
    try {
      particles = sampleBook(texture);
    } catch {
      // Local file origins can block pixel readback. Load a small inline copy
      // only in that case, keeping the full-size illustration for display.
      if (location.protocol === 'file:' && texture === image) {
        const script = document.createElement('script');
        script.src = 'assets/lls-particle-sample.js';
        script.onload = () => {
          const sample = new Image();
          sample.onload = () => enter(snapshot,sample);
          sample.src = window.llsParticleSample;
        };
        document.head.append(script);
      }
      return;
    }
    if (!particles) return;
    replay.hidden = false;
    progress = 0;
    renderBook();
  }

  if (window.frameElement?.classList.contains('project-viewer')) {
    addEventListener('sculpture-entry', event => enter(event.detail), {once:true});
    addEventListener('sculpture-return', ({detail}) => {
      if (source && !source.points) detail.angle = source.angle;
      if (!source || source.points || !particles || paused || reduced.matches || scrollY > 1 || !visible) return;
      returning = true;
      detail.delay = Math.round(progress*810);
      sync();
    }, {once:true});
  } else if (image.complete) enter();
  else image.addEventListener('load', () => enter(), {once:true});

  function paint(now) {
    const dt = Math.min(80, now - previous || 0);
    time += dt / 1000;
    if (returning || progress < 1) {
      progress = clamp(progress + dt / (returning ? -920 : source.points ? 4200 : 2450));
      if (progress === 1) dissolve();
      else renderBook();
    }
    previous = now;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff4bd';
    ctx.shadowColor = '#ffac35';
    ctx.shadowBlur = 9;
    for (const m of motes) {
      const t = (m.offset + time * m.speed) % 1;
      const x = 1075 + m.drift*Math.sqrt(t) + 63*Math.sin(t*7 + m.offset*5)*t;
      const y = 607 - 610*t;
      ctx.globalAlpha = Math.sin(t*Math.PI) * (.68 + .32*Math.cos(8*time + m.drift));
      ctx.beginPath();
      ctx.arc(x, y, m.size, 0, Math.PI*2);
      ctx.fill();
    }
    frame = requestAnimationFrame(paint);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = undefined;
    toggle.hidden = reduced.matches;
    if (playback.textContent === "Replay build") playback.hidden = reduced.matches;
    replay.hidden = reduced.matches || !particles;
    if (reduced.matches) {
      finish();
      dissolve();
      ctx.clearRect(0,0,canvas.width,canvas.height);
    } else if (visible && !document.hidden && !paused) frame = requestAnimationFrame(paint);
  }
  toggle.onclick = () => {
    paused = !paused;

    toggle.textContent = paused ? '▶' : 'Ⅱ';
    toggle.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    sync();
  };
  replay.onclick = () => {
    if (returning || reduced.matches) return;
    if (paused) toggle.click();
    progress = 0;
    renderBook();
    sync();
  };
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .01;
    sync();
  }, {threshold:.01}).observe(canvas);
})();
