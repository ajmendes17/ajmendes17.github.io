// Capture gestures only while the viewport is moving between project pages.
(() => {
  const pages = [...document.querySelectorAll('article[id^="project-"]')];
  if (!pages.length) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let moving = false;
  let lastWheel = -Infinity;
  let consumed = false;
  let distance = 0;
  let frame = 0;

  function destination(direction) {
    const first = pages[0].getBoundingClientRect();
    const last = pages.at(-1).getBoundingClientRect();
    if (first.top > innerHeight * .55 || last.top < -2) return null;
    const candidates = direction > 0 ? pages : [...pages].reverse();
    return candidates.find(page => direction * page.getBoundingClientRect().top > 2);
  }

  function stop() {
    cancelAnimationFrame(frame);
    moving = false;
  }
  function advance(page) {
    const start = scrollY;
    const offset = page.getBoundingClientRect().top;
    const began = performance.now();
    moving = true;
    function step(now) {
      const t = motion.matches ? 1 : Math.min(1, (now - began) / 880);
      const eased = t * t * (3 - 2 * t);
      scrollTo({top: start + offset * eased, behavior: 'instant'});
      if (t < 1) frame = requestAnimationFrame(step);
      else moving = false;
    }
    frame = requestAnimationFrame(step);
  }

  addEventListener('wheel', event => {
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
    const now = performance.now();
    if (now - lastWheel > 170) {
      consumed = false;
      distance = 0;
    }
    lastWheel = now;
    if (moving || consumed) {
      event.preventDefault();
      return;
    }
    const target = destination(Math.sign(event.deltaY));
    if (!target) return;
    event.preventDefault();
    distance += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    if (Math.abs(distance) >= 7) {
      consumed = true;
      advance(target);
    }
  }, {passive:false});

  let touchY, touchX, touchTarget, swipe;
  addEventListener('touchstart', event => {
    stop();
    swipe = false;
    touchTarget = null;
    touchY = event.touches[0].clientY;
    touchX = event.touches[0].clientX;
  }, {passive:true});
  addEventListener('touchmove', event => {
    if (event.touches.length !== 1 || !event.cancelable) return;
    const delta = touchY - event.touches[0].clientY;
    if (!swipe && Math.abs(delta) > Math.abs(touchX - event.touches[0].clientX)) {
      touchTarget = destination(Math.sign(delta));
      swipe = Boolean(touchTarget);
    }
    if (swipe) event.preventDefault();
  }, {passive:false});
  addEventListener('touchend', event => {
    if (swipe && !event.touches.length && Math.abs(touchY-event.changedTouches[0].clientY)>24) advance(touchTarget);
    swipe = false;
  }, {passive:true});
  addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.matches('input,textarea,select,button,[contenteditable=true]')) return;
    const direction = {ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1,' ':event.shiftKey?-1:1}[event.key];
    if (!direction) {stop();return;}
    const target = destination(direction);
    if (!moving && !target) return;
    event.preventDefault();
    if (!moving && !event.repeat) advance(target);
  });
  addEventListener('resize', stop);
  addEventListener('pointerdown', stop);
})();
