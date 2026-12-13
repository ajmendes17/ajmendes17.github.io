// Keep the gallery document and its scroll position alive beneath the case study.
(() => {
  const links = [...document.querySelectorAll('article[id^="project-"] a')];
  const galleryURL = new URL(location.href);
  const homeURL = new URL(links[0].href);
  homeURL.pathname = homeURL.pathname.replace(/[^/]+$/, 'index.html');
  homeURL.search = '';
  const galleryTitle = document.title;
  let frame, opener;
  const regularClick = e => e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;

  function close() {
    frame?.remove();
    frame = null;
    document.documentElement.classList.remove('case-open','morph-open');
    for (const sibling of document.querySelectorAll('[data-viewer-inert]')) {
      sibling.inert = false;
      sibling.removeAttribute('data-viewer-inert');
    }
    document.title = galleryTitle;
    opener?.focus({preventScroll:true});
    requestAnimationFrame(()=>{if(!frame && document.activeElement===document.body)opener?.focus({preventScroll:true})});
    window.dispatchEvent(new Event('scroll'));
  }

  async function returnToGallery() {
    const panel=frame;
    if(!panel || !panel.classList.contains('ready')) {close();return;}
    if(panel.classList.contains('leaving')) return;
    const pose={angle:0};
    panel.contentWindow.dispatchEvent(new CustomEvent('sculpture-return',{detail:pose}));
    if (!pose.delay && !pose.reassembled) document.documentElement.classList.remove('case-open');
    window.dispatchEvent(new CustomEvent('sculpture-return',{detail:pose}));
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){close();return;}
    panel.classList.add('leaving');
    if (pose.reassembled) {
      // Keep the original gallery frame frozen until its exact pose is restored.
      await pose.reassembled;
      if (frame !== panel) return;
      document.documentElement.classList.remove('morph-open');
    }
    const animation=panel.animate([{opacity:1,offset:0},{opacity:1,offset:.36},{opacity:0}],
      {duration:pose.reassembled ? 380 : 590,delay:pose.delay || 0,easing:'ease-in-out',fill:'forwards'});
    animation.finished.then(()=>{if(frame===panel)close()},()=>{});
  }

  function open(link, push) {
    close();
    opener = link;
    const url = new URL(link.href, galleryURL);
    const panel = document.createElement('iframe');
    frame = panel;
    panel.className = 'project-viewer';
    panel.title = link.closest('article').querySelector('h1,h2').textContent;
    panel.src = url.href;
    panel.onload = () => {
      if (frame !== panel) return;
      const doc = panel.contentDocument;
      if (!doc?.querySelector('.case-particle-hero')) {
        location.assign(url.href);
        return;
      }
      if (push) {
        // The gallery can advance several chapters without changing #projects.
        // Back must target the chapter that opened the viewer.
        const chapter = link.closest('article').id;
        history.replaceState(history.state, '', '#' + chapter);
        history.pushState({casePath:url.pathname}, '', url.href);
      }
      document.title = doc.title;
      for (const sibling of document.body.children) {
        if (sibling === panel || sibling.inert || sibling.tagName === 'SCRIPT') continue;
        sibling.inert = true;
        sibling.dataset.viewerInert = '';
      }
      document.documentElement.classList.add('case-open');
      if (doc.querySelector('[data-particle-book], .cover-art')) {
        document.documentElement.classList.add('morph-open');
        const detail = {};
        window.dispatchEvent(new CustomEvent('sculpture-snapshot', {detail}));
        panel.contentWindow.dispatchEvent(new CustomEvent('sculpture-entry', {detail}));
      }
      doc.addEventListener('click', event => {
        const anchor = event.target.closest('a[href]');
        if (!anchor || !regularClick(event) || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
        const dest = new URL(anchor.href);
        if (dest.pathname === url.pathname && dest.origin === url.origin) {
          const section = doc.getElementById(decodeURIComponent(dest.hash.slice(1)));
          if (section) {
            event.preventDefault();
            section.scrollIntoView();
          }
          return;
        }
        event.preventDefault();
        if (dest.origin===homeURL.origin && dest.pathname===homeURL.pathname &&
          (dest.hash==='#projects' || dest.hash==='#'+opener.closest('article').id)) history.back();
        else location.assign(dest.href);
      });
      // Reveal only after the child has had a frame to paint its hero.
      panel.contentWindow.requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if (frame !== panel) return;
        panel.classList.add('ready');
        panel.focus({preventScroll:true});
      }));
    };
    document.body.append(panel);
  }

  for (const link of links) {
    // Resolve once, before pushState can change the base URL of the document.
    link.href = link.href;
    link.addEventListener('click',event=>{
      if (!regularClick(event)) return;
      event.preventDefault();
      open(link,true);
    });
  }
  addEventListener('popstate',event=>{
    const link = links.find(item => new URL(item.href).pathname === event.state?.casePath);
    if (link) open(link,false);
    else returnToGallery();
  });
})();
