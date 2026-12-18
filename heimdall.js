// Project the gallery's frozen particle positions onto the opaque frame pixels.
(() => {
  const art = document.querySelector('.hardware img');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const inGallery = window.frameElement?.classList.contains('project-viewer');

  function framePixels() {
    const sample = document.createElement('canvas');
    const size = sample.width = sample.height = 512;
    const brush = sample.getContext('2d');
    if (!brush) return [];
    brush.drawImage(art, 0, 0, size, size);
    const rgba = brush.getImageData(0, 0, size, size).data;
    const points = [];
    for (let i = 0; i < size * size; i++) {
      if (rgba[i * 4 + 3] > 150) points.push([(i % size) / size, Math.floor(i / size) / size]);
    }
    return points.sort((a,b) => a[0] - b[0]);
  }

  function enter(detail) {
    const {projected, palette, left, top} = detail;
    if (reduced.matches || !art.naturalWidth || scrollY > 2) return;
    const pixels = framePixels();
    if (!pixels.length) return;
    const layer = document.createElement('canvas');
    const ctx = layer.getContext('2d');
    if (!ctx) return;
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:5';
    layer.width = innerWidth;
    layer.height = innerHeight;
    document.body.append(layer);

    let bounds = art.getBoundingClientRect();
    // Map neighboring columns to one another to preserve the frame silhouette.
    const order = [];
    const targets = [];
    // Keep a staggered stream on small screens without repainting every dot.
    const live = projected?.length && palette;
    if (live) {
      const stride = Math.max(1, Math.floor(projected.length / 48000)) * 4;
      for (let k = 0; k < projected.length; k += stride) order.push(k);
      order.sort((a,b) => projected[a] - projected[b]);
    }
    const count = live ? order.length : 12000;
    for (let rank = 0; rank < count; rank++) {
      const k = order[rank];
      const [u,v] = pixels[Math.floor((rank + Math.random()) * pixels.length / count)];
      const endX = bounds.left + u * bounds.width, endY = bounds.top + v * bounds.height;
      // Direct visits have no gallery snapshot. Gather a cloud around the frame.
      const x = live ? left + projected[k] : endX + (Math.random() - .5) * bounds.width * .45;
      const y = live ? top + projected[k + 1] : endY + (Math.random() - .5) * bounds.height * .36;
      targets.push({
        x, y, u, v, dx: endX - x, dy: endY - y,
        delay: .15 * u + .1 * Math.random(),
        size: live ? projected[k + 2] : 1 + Math.random(),
        color: live ? palette[Math.round(projected[k + 3] * .52)] : '#a54924'
      });
    }
    function ease(value) {
      const t = Math.min(1, Math.max(0, value));
      return t * t * (3 - 2 * t);
    }
    let progress = 0, frame, last, done;
    function resize() {
      // Scrollbar and iframe layout changes can fire just as the viewer opens.
      bounds = art.getBoundingClientRect();
      layer.width = innerWidth;
      layer.height = innerHeight;
      for (const p of targets) {
        p.dx = bounds.left + scrollX + p.u * bounds.width - p.x;
        p.dy = bounds.top + scrollY + p.v * bounds.height - p.y;
      }
    }
    function cleanup() {
      cancelAnimationFrame(frame);
      art.style.opacity = '';
      layer.remove();
      removeEventListener('resize', resize);
      reduced.removeEventListener('change', cleanup);
      done?.();
    }
    function draw(now) {
      const dt = Math.min(90, now - (last ?? now));
      last = now;
      progress = Math.min(1, Math.max(0, progress + dt / (done ? -750 : 1550)));
      art.style.opacity = ease((progress - .53) / .43);
      ctx.clearRect(0, 0, layer.width, layer.height);
      ctx.globalAlpha = 1 - ease((progress - .71) / .29);
      for (const p of targets) {
        const t = ease((progress - p.delay) / .56);
        const arc = t * (1 - t) * .52;
        const size = Math.max(.95, p.size * (1 - .22 * t));
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x + p.dx*t - p.dy*arc, p.y + p.dy*t + p.dx*arc, size, size);
      }
      if (done && progress === 0) return done();
      if (!done && progress === 1) {
        if (!inGallery) return cleanup();
        layer.hidden = true;
        art.style.opacity = '';
        return;
      }
      frame = requestAnimationFrame(draw);
    }
    addEventListener('resize', resize);
    reduced.addEventListener('change', cleanup);
    if (inGallery) addEventListener('sculpture-return', ({detail}) => {
      if (scrollY > 2 || !layer.isConnected || reduced.matches) return;
      cancelAnimationFrame(frame);
      layer.hidden = false;
      last = undefined;
      detail.reassembled = new Promise(resolve => { done = resolve; });
      frame = requestAnimationFrame(draw);
    }, {once:true});
    draw(performance.now());
  }

  if (inGallery) {
    addEventListener('sculpture-entry', ({detail}) => enter(detail), {once:true});
  } else if (art.complete) {
    enter({});
  } else {
    art.addEventListener('load', () => enter({}), {once:true});
  }
})();
