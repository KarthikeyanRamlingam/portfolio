/* ==========================================================
   PROJECTS — MONOCHROME ILLUSTRATION SHOWCASE + SITE CURSOR
   - Spring scroll reveals (stiffness 80 / damping 10, staggered)
   - Blend-mode cursor follower, global across the whole page
     (stiffness 200 / damping 20)
   ========================================================== */

(function () {
  'use strict';

  const section = document.getElementById('projects');
  const band = section ? section.querySelector('.projects-band') : null;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ----------------------------------------------------------
     1. Spring scroll reveals
     Matches framer-motion `whileInView` (once) per row, with
     transition `{ type: 'spring', stiffness: 80, damping: 10,
     delay: index * 0.2 }`. The spring curve itself lives in CSS
     (--proj-spring), so timing stays buttery on the compositor.
     ---------------------------------------------------------- */

  if (band) {
    const revealItems = Array.from(band.querySelectorAll('[data-projects-reveal]'));
    const rows = Array.from(band.querySelectorAll('.project-row'));

    rows.forEach((row, index) => {
      row.style.setProperty('--reveal-delay', `${index * 200}ms`);
    });

    if (revealItems.length && 'IntersectionObserver' in window && !reduceMotion.matches) {
      band.classList.add('projects-anim');

      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        });
      }, {
        root: null,
        threshold: 0.05
      });

      revealItems.forEach((item) => observer.observe(item));
    }
  }

  /* ----------------------------------------------------------
     2. Cursor follower
     White circle with mix-blend-mode: difference, 32px by default,
     grows to 80px over typography (like the reference) and to 92px
     with a "View" label over project artwork. Follows the pointer
     with a spring (stiffness 200, damping 20, mass 1) driven by rAF.
     ---------------------------------------------------------- */

  const STIFFNESS = 200;
  const DAMPING = 20;
  const MASS = 1;
  const CURSOR_BOX = 100; // .projects-cursor is 100px square
  const HALF = CURSOR_BOX / 2;

  let cursor = null;
  let cursorActive = false;
  let cursorMode = '';
  let rafId = 0;
  let lastTime = 0;
  let placed = false;
  let scrollRaf = 0;
  let lastClientX = 0;
  let lastClientY = 0;

  const pos = { x: -200, y: -200, vx: 0, vy: 0, tx: -200, ty: -200 };

  function buildCursor() {
    cursor = document.createElement('div');
    cursor.className = 'projects-cursor';
    cursor.setAttribute('aria-hidden', 'true');

    const dot = document.createElement('div');
    dot.className = 'projects-cursor-dot';

    const label = document.createElement('span');
    label.className = 'projects-cursor-label';
    label.innerHTML =
      'View <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';

    dot.appendChild(label);
    cursor.appendChild(dot);
    document.body.appendChild(cursor);
  }

  function applyCursorTransform() {
    cursor.style.transform = `translate3d(${pos.x - HALF}px, ${pos.y - HALF}px, 0)`;
  }

  function resolveMode(el) {
    if (el.closest('.project-media')) return 'media';
    if (el.closest('p, h1, h2, h3, h4, h5, h6')) return 'text';
    return '';
  }

  function setCursorMode(mode) {
    if (mode === cursorMode) return;
    cursorMode = mode;
    if (mode) {
      cursor.setAttribute('data-mode', mode);
    } else {
      cursor.removeAttribute('data-mode');
    }
  }

  function setCursorActive(active) {
    if (active === cursorActive) return;
    cursorActive = active;
    cursor.classList.toggle('is-active', active);
    if (!active) {
      setCursorMode('');
      placed = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }
  }

  function updateCursorAt(clientX, clientY) {
    if (!cursor) return;
    // `elementFromPoint` gives the real topmost element under the pointer,
    // so the cursor reacts correctly even when the page scrolls under it.
    const el = document.elementFromPoint(clientX, clientY);

    if (el) {
      setCursorActive(true);
      setCursorMode(resolveMode(el));
    } else {
      setCursorActive(false);
    }
  }

  function tick(now) {
    rafId = 0;
    if (!cursor || !cursorActive) return;

    if (!lastTime) lastTime = now;
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    if (dt <= 0) dt = 1 / 60;
    if (dt > 1 / 30) dt = 1 / 30;

    const ax = (-STIFFNESS * (pos.x - pos.tx) - DAMPING * pos.vx) / MASS;
    const ay = (-STIFFNESS * (pos.y - pos.ty) - DAMPING * pos.vy) / MASS;

    pos.vx += ax * dt;
    pos.vy += ay * dt;
    pos.x += pos.vx * dt;
    pos.y += pos.vy * dt;

    const settled =
      Math.abs(pos.x - pos.tx) < 0.1 &&
      Math.abs(pos.y - pos.ty) < 0.1 &&
      Math.abs(pos.vx) < 0.1 &&
      Math.abs(pos.vy) < 0.1;

    if (settled) {
      pos.x = pos.tx;
      pos.y = pos.ty;
      pos.vx = 0;
      pos.vy = 0;
      applyCursorTransform();
      lastTime = 0;
      return;
    }

    applyCursorTransform();
    rafId = requestAnimationFrame(tick);
  }

  function startSpring() {
    if (!rafId) {
      lastTime = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function onPointerMove(e) {
    if (!cursor || e.pointerType === 'touch') return;

    lastClientX = e.clientX;
    lastClientY = e.clientY;

    updateCursorAt(e.clientX, e.clientY);
    if (!cursorActive) return;

    if (!placed) {
      placed = true;
      pos.x = pos.tx = e.clientX;
      pos.y = pos.ty = e.clientY;
      pos.vx = 0;
      pos.vy = 0;
      applyCursorTransform();
      return;
    }

    pos.tx = e.clientX;
    pos.ty = e.clientY;
    startSpring();
  }

  function hideCursor() {
    if (cursor) setCursorActive(false);
  }

  function onScroll() {
    if (!cursor || !placed || scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      updateCursorAt(lastClientX, lastClientY);
    });
  }

  function initCursor() {
    if (cursor) return;
    buildCursor();
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', hideCursor);
    window.addEventListener('blur', hideCursor);
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function destroyCursor() {
    if (!cursor) return;
    document.removeEventListener('pointermove', onPointerMove);
    document.documentElement.removeEventListener('pointerleave', hideCursor);
    window.removeEventListener('blur', hideCursor);
    window.removeEventListener('scroll', onScroll);
    if (rafId) cancelAnimationFrame(rafId);
    if (scrollRaf) cancelAnimationFrame(scrollRaf);
    rafId = 0;
    scrollRaf = 0;
    cursor.remove();
    cursor = null;
    cursorActive = false;
    cursorMode = '';
    placed = false;
  }

  function syncCursor() {
    if (finePointer.matches && !reduceMotion.matches) {
      initCursor();
    } else {
      destroyCursor();
    }
  }

  function bindMediaQuery(query, handler) {
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', handler);
    } else if (typeof query.addListener === 'function') {
      query.addListener(handler);
    }
  }

  syncCursor();
  bindMediaQuery(finePointer, syncCursor);
  bindMediaQuery(reduceMotion, syncCursor);
})();
