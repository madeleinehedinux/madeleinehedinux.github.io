/* Section navigation for the home page.
   The menu links are plain <a href="#work"> and work without JS; this module adds:
   1. a short scroll animation (400 ms, easeOutCubic, same time for every distance)
      that stops as soon as the visitor scrolls by themselves
   2. no animation at all when "reduce motion" is on (checked on every click)
   3. room for the sticky header: the heading lands just below it, 16 px gap
   4. #section in the URL with pushState, back/forward with popstate
   5. aria-current="true" on the menu link of the section you are in (IntersectionObserver)
   6. focus on the section heading when the scroll is done, so the next Tab goes into the section */
(() => {
  const header = document.querySelector('.site-header');
  const nav = header && header.querySelector('nav');
  if (!nav) return;

  const DURATION = 400;          // ms, the same for short and long jumps
  const GAP = 16;                // px between the header and the heading
  const root = document.documentElement;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // JS takes over in-page scrolling, so the CSS smooth scroll (the no-JS fallback) is switched off
  root.style.scrollBehavior = 'auto';

  /* ---------- the sections and their menu links ---------- */
  // "Home" (index.html) belongs to the hero at the very top; the rest are #id links
  // "/" and "/index.html" are the same page (GitHub Pages serves the site from "/")
  const samePage = (url) => url.pathname.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, '');
  const sections = [];
  nav.querySelectorAll('a[href]').forEach((link) => {
    const url = new URL(link.href, location.href);
    if (!samePage(url)) return;
    const el = url.hash ? document.getElementById(url.hash.slice(1)) : document.querySelector('.hero');
    if (el) sections.push({ link, el, hash: url.hash });
  });
  if (!sections.length) return;

  const byHash = (hash) => sections.find((s) => s.hash === (hash || ''));

  /* ---------- 3. header offset ---------- */
  // measured each time, because the header can change height between screen widths
  const headerOffset = () =>
    (parseFloat(getComputedStyle(header).top) || 0) + header.offsetHeight + GAP;
  // the same value in CSS, so a page that loads with #work lands right before this script runs
  const syncOffsetVar = () => root.style.setProperty('--nav-offset', headerOffset() + 'px');
  syncOffsetVar();

  const targetY = (section) => {
    if (!section.hash) return 0; // Home = very top
    const y = section.el.getBoundingClientRect().top + window.scrollY - headerOffset();
    return Math.max(0, Math.min(y, root.scrollHeight - window.innerHeight));
  };

  /* ---------- 1 + 2. scrolling ---------- */
  let frame = 0;
  const stop = () => { if (frame) { cancelAnimationFrame(frame); frame = 0; } };

  // any scrolling by the visitor stops the animation
  const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
  window.addEventListener('wheel', stop, { passive: true });
  window.addEventListener('touchstart', stop, { passive: true });
  window.addEventListener('mousedown', stop, { passive: true }); // dragging the scrollbar
  window.addEventListener('keydown', (e) => { if (scrollKeys.has(e.key)) stop(); });

  // scroll to a section, then call done() – but only if nobody interrupted
  const scrollToSection = (section, done) => {
    stop();
    const to = targetY(section);
    const from = window.scrollY;
    if (reduceMotion() || Math.abs(to - from) < 2) {
      window.scrollTo(0, to);
      done();
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / DURATION);
      // the target is measured again every frame: lazy images that load on the way
      // push the section down, and the scroll should still land on it
      window.scrollTo(0, from + (targetY(section) - from) * easeOutCubic(t));
      if (t < 1) {
        frame = requestAnimationFrame(step);
      } else {
        frame = 0;
        window.scrollTo(0, targetY(section)); // last check after the final frame
        done();
      }
    };
    frame = requestAnimationFrame(step);
  };

  /* ---------- 6. focus on the heading ---------- */
  const focusHeading = (section) => {
    const heading = section.el.querySelector('h1, h2');
    if (!heading) return;
    if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  };

  const go = (section) => scrollToSection(section, () => focusHeading(section));

  /* ---------- 4. URL ---------- */
  const urlFor = (section) => location.pathname + location.search + section.hash;

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href]');
    if (!link || link.target === '_blank') return;
    const url = new URL(link.href, location.href);
    if (!samePage(url)) return;
    const section = byHash(url.hash);
    if (!section) return; // e.g. the skip link: leave it to the browser
    e.preventDefault();
    // from now on the script decides where back/forward lands, not the browser's saved position
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (location.hash !== section.hash) history.pushState(null, '', urlFor(section));
    go(section);
  });

  window.addEventListener('popstate', () => {
    const section = byHash(location.hash);
    if (section) go(section);
  });

  // page opened with a hash (e.g. ../index.html#work from a case): CSS has already put it
  // in place; correct it without animation only if the measured header differs
  const initial = location.hash && byHash(location.hash);
  if (initial) {
    const y = targetY(initial);
    if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
  }

  /* ---------- 5. active section in the menu ---------- */
  const setActive = (section) => {
    sections.forEach((s) => {
      if (s === section) s.link.setAttribute('aria-current', 'true');
      else s.link.removeAttribute('aria-current');
    });
  };

  let atBottom = false;
  // the active section is the last one whose top has passed the line under the header
  const update = () => {
    if (atBottom) return setActive(sections[sections.length - 1]);
    const line = headerOffset() + 1;
    let active = sections[0]; // very top: the first section
    sections.forEach((s) => { if (s.el.getBoundingClientRect().top <= line) active = s; });
    setActive(active);
  };

  // a 1 px band right under the header: the observer fires when a section edge crosses it,
  // so this runs a few times per section, not for every pixel scrolled
  let bandObserver;
  const observeBand = () => {
    if (bandObserver) bandObserver.disconnect();
    const top = Math.round(headerOffset());
    const bottom = Math.max(0, window.innerHeight - top - 1);
    bandObserver = new IntersectionObserver(update, { rootMargin: `-${top}px 0px -${bottom}px 0px` });
    sections.forEach((s) => bandObserver.observe(s.el));
  };

  // the very end of the page: the last section is active even if it is too short to reach the line
  const end = document.createElement('div');
  end.setAttribute('aria-hidden', 'true');
  end.style.height = '1px';
  document.body.appendChild(end);
  new IntersectionObserver(([entry]) => { atBottom = entry.isIntersecting; update(); }).observe(end);

  observeBand();
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { syncOffsetVar(); observeBand(); }, 150);
  });
})();
