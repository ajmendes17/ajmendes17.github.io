// One gesture per project or satellite view. Release native scrolling at the bio.
(() => {
  const pages = [...document.querySelectorAll('article[id^="project-"], #more-projects')];
  if (!pages.length) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const assembly = document.querySelector('.assembly');
  const stage = assembly?.querySelector('.assembly-stage');
  const bio = document.getElementById('about');
  let moving = false;
  let lastWheel = -Infinity;
  let consumed = false;
  let distance = 0;
  let frame = 0;

  function destination(direction) {
    const projects = pages.map(page => page.getBoundingClientRect().top);
    if (projects[0] > innerHeight * .55) return null;
    const last = projects.at(-1);
    // Allow short screens to traverse the whole list before the next snap.
    const more = document.getElementById('more-projects');
    if (more && more.offsetHeight > innerHeight) {
      const bottom = last + more.offsetHeight - innerHeight;
      if (last <= 2 && bottom >= -2 && (direction > 0 ? bottom > 2 : last < -2)) return null;
    }
    const live = stage && assembly.classList.contains('live');
    if (live) {
      const rect = assembly.getBoundingClientRect();
      const travel = rect.height - stage.offsetHeight;
      const count = assembly.querySelectorAll('.assembly-notes > div').length;
      const end = rect.top + travel;
      const exit = bio ? bio.getBoundingClientRect().top : end;
      // Don't intercept normal scrolling below the sequence.
      if (exit < -2 || (direction > 0 && end < -2)) return null;
      // Use the same sticky travel as assembly.js, including after a resize.
      const stops = Array.from({length:count}, (_,i) => rect.top + travel*i/(count-1));
      if (bio) stops.push(exit);
      if (direction < 0) stops.reverse();
      if (direction < 0 || last <= 2) {
        const offset = stops.find(y => direction*y > 2);
        if (offset !== undefined) return {offset, duration:560};
      }
    } else if (last < -2) return null;

    if (direction < 0) projects.reverse();
    const offset = projects.find(y => direction*y > 2);
    return offset === undefined ? null : {offset, duration:880};
  }

  function stop() {
    cancelAnimationFrame(frame);
    moving = false;
  }
  function advance({offset, duration}) {
    const start = scrollY;
    const began = performance.now();
    moving = true;
    function step(now) {
      const t = motion.matches ? 1 : Math.min(1, (now - began) / duration);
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
    const chapterArrow = event.target.closest('.assembly-steps') && ['ArrowUp','ArrowDown','PageUp','PageDown'].includes(event.key);
    if (event.altKey || event.ctrlKey || event.metaKey || !chapterArrow && event.target.matches('input,textarea,select,button,[contenteditable=true]')) return;
    const direction = {ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1,' ':event.shiftKey?-1:1}[event.key];
    if (!direction) return;
    const target = destination(direction);
    if (!moving && !target) return;
    event.preventDefault();
    if (!moving && !event.repeat) advance(target);
  });
  addEventListener('touchcancel', () => { swipe = false; });
  addEventListener('resize', stop);
  addEventListener('pointerdown', stop);
})();
