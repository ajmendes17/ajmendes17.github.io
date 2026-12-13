(() => {
  const ledger = document.querySelector('.ledger');
  const stage = ledger.querySelector('.stage');
  const story = ledger.querySelector('.walkthrough');
  const views = [...story.querySelectorAll('.view')];
  const desktop = matchMedia('(min-width: 960px) and (min-height: 660px) and (prefers-reduced-motion: no-preference)');
  const choices = document.createElement('div');
  choices.className = 'questions';
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Dashboard questions');

  const buttons = views.map((view, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = view.querySelector('h3').lastChild.textContent;
    view.id = 'dashboard-' + (index + 1);
    button.setAttribute('aria-controls', view.id);
    button.addEventListener('click', () => {
      const start = scrollY + ledger.getBoundingClientRect().top;
      // Jump directly so intermediate dashboards don't flash while navigating.
      scrollTo({top: start + index * step(), behavior: 'instant'});
      update();
    });
    choices.append(button);
    return button;
  });
  story.prepend(choices);

  const hint = document.createElement('div');
  hint.className = 'guide';
  hint.textContent = 'Scroll or select a question ↓';
  const skip = document.createElement('a');
  skip.href = '#framework';
  skip.textContent = 'Skip to the framework ↓';
  hint.append(skip);
  stage.append(hint);

  let active = -1;
  let pinned = false;
  function step() {
    return (ledger.clientHeight - stage.offsetHeight) / (views.length - 1);
  }

  function update() {
    if (!pinned) return;
    const position = -ledger.getBoundingClientRect().top / step();
    const next = Math.max(0, Math.min(views.length - 1, Math.round(position)));
    if (active === next) return;
    active = next;
    views.forEach((view, index) => {
      view.inert = index !== active;
      view.classList.toggle('current', index === active);
      buttons[index].setAttribute('aria-pressed', String(index === active));
    });
  }

  // In the stacked layout every question is readable without interaction.
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!pinned && entry.intersectionRatio >= .25) {
        entry.target.classList.add('play');
        observer.unobserve(entry.target);
      }
    }
  }, {threshold: .25}) : null;

  function layout() {
    if (!desktop.matches && !pinned && stage.dataset.ready) return;
    stage.dataset.ready = 'true';
    ledger.classList.toggle('pinned', desktop.matches);
    pinned = desktop.matches && stage.offsetHeight <= innerHeight + 1;
    ledger.classList.toggle('pinned', pinned);
    active = -1;
    observer?.disconnect();
    views.forEach(view => {
      view.inert = false;
      view.classList.remove('current');
      const graphic = view.querySelector('.graphic');
      graphic.classList.toggle('play', !observer);
      if (!pinned && observer) observer.observe(graphic);
    });
    update();
  }

  layout();
  addEventListener('scroll', update, {passive:true});
  addEventListener('resize', layout);
  desktop.addEventListener('change', layout);
  document.fonts.ready.then(layout);
})();

// Carry the gallery's live gear into the cropped photograph, including on Back.
(() => {
  const art = document.querySelector('.cover-art');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!window.frameElement?.classList.contains('project-viewer') || !art) return;

  function sampleMetal(width, height, count) {
    // Match object-fit: cover and the breakpoint-specific object-position.
    const scale = Math.max(width / art.naturalWidth, height / art.naturalHeight);
    const w = art.naturalWidth * scale, h = art.naturalHeight * scale;
    const [x, y] = getComputedStyle(art).objectPosition.split(' ').map(parseFloat);
    const sample = document.createElement('canvas');
    const cols = sample.width = 640;
    const rows = sample.height = Math.max(2, Math.round(cols * height / width));
    const brush = sample.getContext('2d');
    brush.scale(cols / width, rows / height);
    brush.drawImage(art, (width - w) * x / 100, (height - h) * y / 100, w, h);
    const pixels = brush.getImageData(0, 0, cols, rows).data;
    const light = new Uint8Array(cols * rows);
    const weights = new Float64Array(light.length);
    let total = 0;
    for (let i = 0; i < light.length; i++) {
      const l = light[i] = (pixels[i*4] + pixels[i*4+1]) / 2;
      const edge = i < cols ? 0 : Math.abs(l-light[i-cols]) + Math.abs(l-light[i-1]);
      total += Math.max(0, l-35) + 4 * edge;
      weights[i] = total;
    }
    // Stratified sampling keeps the teeth sharp. Shuffle to avoid scan lines.
    const targets = [];
    for (let i = 0, j = 0; i < count; i++) {
      const target = total * (i + Math.random()) / count;
      while (weights[j] < target) j++;
      const slot = Math.floor(Math.random() * (i+1));
      targets[i] = targets[slot];
      targets[slot] = {
        x: (j % cols + Math.random()) * width / cols,
        y: (Math.floor(j / cols) + Math.random()) * height / rows,
        light: Math.min(63, Math.floor(light[j] / 4) + 9),
        seed: Math.random()
      };
    }
    return targets;
  }

  addEventListener('sculpture-entry', ({detail}) => {
    const {projected, palette, left, top, angle} = detail;
    if (!projected?.length || reduced.matches || !art.naturalWidth) return;
    const {width, height} = art.getBoundingClientRect();
    const targets = sampleMetal(width, height, projected.length / 4);
    const layer = document.createElement('canvas');
    layer.setAttribute('aria-hidden', 'true');
    layer.width = width;
    layer.height = Math.max(height, innerHeight);
    layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:-2';
    const ctx = layer.getContext('2d');
    if (!ctx) return;
    art.after(layer);
    const ease = n => {
      const t = Math.max(0, Math.min(1, n));
      return t*t*(3-2*t);
    };
    let phase = 0, last, raf, reverse = false, completeReturn, startScroll;
    function onResize() {
      if (Math.abs(art.width - width) > 1 || Math.abs(art.height - height) > 1) finish();
    }
    function finish() {
      cancelAnimationFrame(raf);
      art.style.opacity = '';
      layer.remove();
      completeReturn?.();
      removeEventListener('resize', onResize);
      reduced.removeEventListener('change', finish);
    }
    function paint(now) {
      const dt = Math.min(80, now - (last ?? now));
      last = now;
      phase = Math.max(0, Math.min(1, phase + dt / (reverse ? -900 : 2300)));
      if (reverse && startScroll) {
        scrollTo({top: startScroll * ease((phase - .52) / .48), behavior: 'instant'});
      }
      const reveal = ease((phase - .31) / .66);
      art.style.opacity = reveal;
      ctx.clearRect(0, 0, layer.width, layer.height);
      ctx.globalAlpha = 1 - ease((phase - .72) / .28);
      for (let i = 0; i < targets.length; i++) {
        const p = targets[i], k = i * 4;
        const u = ease((phase - .08 - p.seed * .16) / .49);
        const dx = p.x - left - projected[k], dy = p.y - top - projected[k+1];
        const curl = u * (1-u) * 1.35;
        const size = projected[k+2] * (1-u) + u * (0.7 + p.light / 65);
        ctx.fillStyle = palette[p.seed < u ? p.light : projected[k+3]];
        ctx.fillRect(p.x - dx*(1-u) - dy*curl, p.y - dy*(1-u) + dx*curl, size, size);
      }
      if (reverse ? phase === 0 : phase === 1) {
        layer.hidden = !reverse;
        if (reverse) completeReturn();
        return;
      }
      raf = requestAnimationFrame(paint);
    }
    addEventListener('resize', onResize);
    reduced.addEventListener('change', finish);
    addEventListener('sculpture-return', event => {
      event.detail.angle = angle;
      if (scrollY >= height || !layer.isConnected || reduced.matches) return;
      startScroll = scrollY;
      cancelAnimationFrame(raf);
      reverse = true;
      last = undefined;
      layer.hidden = false;
      event.detail.reassembled = new Promise(resolve => { completeReturn = resolve; });
      raf = requestAnimationFrame(paint);
    }, {once:true});
    paint(performance.now());
  }, {once:true});
})();
