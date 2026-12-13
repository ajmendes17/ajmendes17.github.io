(() => {
  const hero = document.querySelector('.orbit');
  const craft = hero.querySelector('.orbit-craft');
  const video = craft.querySelector('video');
  const button = hero.querySelector('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  let inView = false;

  // Paint a second layer of distant stars once and move it as a single surface.
  const points = Array.from({length: 220}, () => {
    const x = Math.random() * 104 - 2;
    const y = Math.random() * 68;
    return `${x}vw ${y}svh 0 rgba(203,224,255,${Math.random() * .65})`;
  });
  hero.querySelector('.orbit-stars').style.setProperty('--sky-points', points.join(','));

  // Keep the still in place until the browser can actually play the first frame.
  video.addEventListener('playing', () => craft.classList.add('is-playing'));
  video.addEventListener('error', () => craft.classList.remove('is-playing'));

  function syncMotion() {
    const running = inView && !document.hidden && !paused && !reduced.matches;
    hero.classList.toggle('is-running', running);
    hero.classList.toggle('is-paused', paused);
    button.hidden = reduced.matches;
    button.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    if (running) {
      if (!video.src && !navigator.connection?.saveData) video.src = 'assets/orbiter.mp4';
      if (video.src) video.play().catch(() => {
        if (!video.currentTime) craft.classList.remove('is-playing');
      });
    } else {
      video.pause();
    }
  }

  button.addEventListener('click', () => {
    paused = !paused;
    // Freeze any pointer easing at the current position, too.
    if (paused) craft.style.translate = getComputedStyle(craft).translate;
    syncMotion();
  });
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .01;
    syncMotion();
  }, {threshold: .01}).observe(hero);

  // A slow foreground drift relative to the horizon. Touch stays native for scrolling.
  hero.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || paused || reduced.matches) return;
    craft.style.translate = `${(event.clientX / innerWidth - .5) * 5}% ${(event.clientY / innerHeight - .5) * 7}%`;
  });
  hero.addEventListener('pointerleave', () => {
    if (!paused) craft.style.translate = '';
  });
})();
