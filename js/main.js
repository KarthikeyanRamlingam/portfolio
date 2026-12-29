/* ==========================================================
   KARTHIKEYAN R — PORTFOLIO INTERACTIONS
   - Fixed nav: offset smooth scrolling, scrollspy + hash, shadow
   - Mobile full-screen menu (focus trap, Esc, scroll lock, inert)
   - Theme toggle (light by default, saved dark preference)
   - Hero looping typewriter (static without JS / reduced motion)
   - Once-only IntersectionObserver reveals with stagger delays
   - EmailJS contact form (success / error states)
   ========================================================== */

(function () {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopQuery = window.matchMedia('(min-width: 1024px)');

  const nav = document.getElementById('siteNav');
  const mainEl = doc.getElementById('main-content');
  const footerEl = doc.querySelector('.site-footer');

  function bindMediaQuery(query, handler) {
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', handler);
    } else if (typeof query.addListener === 'function') {
      query.addListener(handler);
    }
  }

  function prefersReducedMotion() {
    return reduceMotion.matches;
  }

  function scrollBehavior() {
    return prefersReducedMotion() ? 'auto' : 'smooth';
  }

  function navOffset() {
    return (nav ? nav.offsetHeight : 0) + 24;
  }

  function targetTop(target) {
    const top = target.getBoundingClientRect().top + window.scrollY;
    return Math.max(0, Math.round(top - navOffset()));
  }

  function scrollToTarget(target, behavior) {
    if (!target) return;
    window.scrollTo({
      top: targetTop(target),
      behavior: behavior || scrollBehavior()
    });
  }

  /* ----------------------------------------------------------
     1. Theme toggle
     Default is always light; only a saved dark preference
     (set before paint by the inline head script) enables dark.
     ---------------------------------------------------------- */

  const themeToggle = doc.getElementById('themeToggle');
  const themeColorMeta = doc.querySelector('meta[name="theme-color"]');

  function isDarkTheme() {
    return root.getAttribute('data-theme') === 'dark';
  }

  function syncThemeUI() {
    const dark = isDarkTheme();
    if (themeToggle) {
      const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
      themeToggle.setAttribute('aria-pressed', String(dark));
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
    }
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', dark ? '#0F0D0B' : '#FAF6EF');
    }
  }

  function applyTheme(theme, persist) {
    const next = theme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    if (persist) {
      try {
        localStorage.setItem('theme', next);
      } catch (e) { /* storage unavailable */ }
    }
    syncThemeUI();
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      applyTheme(isDarkTheme() ? 'light' : 'dark', true);
    });
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== 'theme') return;
    applyTheme(event.newValue === 'dark' ? 'dark' : 'light', false);
  });

  syncThemeUI();

  /* ----------------------------------------------------------
     2. Mobile menu overlay
     ---------------------------------------------------------- */

  const mobileMenu = doc.getElementById('mobileMenu');
  const navToggle = doc.getElementById('navToggle');
  const mobileClose = doc.getElementById('mobileClose');

  let menuOpen = false;
  let lastFocusedBeforeMenu = null;

  function menuFocusable() {
    if (!mobileMenu) return [];
    return Array.from(mobileMenu.querySelectorAll('a[href], button:not([disabled])'))
      .filter((el) => el.getClientRects().length > 0);
  }

  function setBackgroundInert(inert) {
    [mainEl, footerEl, nav].forEach((el) => {
      if (el) el.inert = inert;
    });
  }

  function openMenu() {
    if (!mobileMenu || menuOpen) return;
    lastFocusedBeforeMenu = doc.activeElement;
    menuOpen = true;
    mobileMenu.classList.add('is-open');
    mobileMenu.removeAttribute('inert');
    mobileMenu.setAttribute('aria-hidden', 'false');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'true');
    doc.body.classList.add('menu-open');
    setBackgroundInert(true);
    const focusable = menuFocusable();
    if (focusable.length) focusable[0].focus({ preventScroll: true });
  }

  function closeMenu(options) {
    if (!mobileMenu || !menuOpen) return;
    const opts = options || {};
    menuOpen = false;
    mobileMenu.classList.remove('is-open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    mobileMenu.setAttribute('inert', '');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
    doc.body.classList.remove('menu-open');
    setBackgroundInert(false);
    if (opts.restoreFocus !== false) {
      const returnTo = lastFocusedBeforeMenu || navToggle;
      if (returnTo && typeof returnTo.focus === 'function') {
        returnTo.focus({ preventScroll: true });
      }
    }
    lastFocusedBeforeMenu = null;
  }

  if (navToggle) {
    navToggle.addEventListener('click', openMenu);
  }
  if (mobileClose) {
    mobileClose.addEventListener('click', () => closeMenu());
  }

  doc.addEventListener('keydown', (event) => {
    if (!menuOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      return;
    }

    if (event.key !== 'Tab' || !mobileMenu) return;

    const focusable = menuFocusable();
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const activeInside = mobileMenu.contains(doc.activeElement);

    if (event.shiftKey) {
      if (!activeInside || doc.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
    } else if (!activeInside || doc.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  bindMediaQuery(desktopQuery, (event) => {
    if (event.matches) closeMenu({ restoreFocus: false });
  });

  /* ----------------------------------------------------------
     3. Hash navigation + scrollspy
     ---------------------------------------------------------- */

  const navLinks = Array.from(doc.querySelectorAll('[data-nav-link]'));
  const spyIds = ['about', 'skills', 'projects', 'contact'];
  const spySections = spyIds
    .map((id) => doc.getElementById(id))
    .filter(Boolean);

  const hashLinks = Array.from(doc.querySelectorAll('a[href^="#"]')).filter((link) => {
    const href = link.getAttribute('href') || '';
    return href.length > 1 && !link.classList.contains('skip-link');
  });

  function setActiveNav(id) {
    navLinks.forEach((link) => {
      const linkId = (link.getAttribute('href') || '').slice(1);
      if (linkId === id) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function updateHash(id, mode) {
    const targetHash = id ? `#${id}` : '';
    const currentHash = window.location.hash;
    const cleanUrl = window.location.pathname + window.location.search;

    if (mode === 'push') {
      if (targetHash) {
        if (currentHash !== targetHash) {
          history.pushState(null, '', targetHash);
        }
      } else if (currentHash) {
        history.pushState(null, '', cleanUrl);
      }
      return;
    }

    if (targetHash) {
      if (currentHash !== targetHash) {
        history.replaceState(null, '', targetHash);
      }
    } else if (currentHash) {
      history.replaceState(null, '', cleanUrl);
    }
  }

  function sectionForTarget(id) {
    if (spyIds.indexOf(id) !== -1) return id;
    const target = doc.getElementById(id);
    if (target && target.closest('#skills')) return 'skills';
    return null;
  }

  let hashReady = false;
  let userNavigated = false;
  let currentActive;

  function computeActiveSection() {
    if (!spySections.length) return null;
    const probe = window.scrollY + navOffset() + window.innerHeight * 0.28;
    let active = null;

    spySections.forEach((section) => {
      const top = section.getBoundingClientRect().top + window.scrollY;
      if (top <= probe) active = section.id;
    });

    if (spySections[spySections.length - 1].id === 'contact' &&
        window.innerHeight + window.scrollY >= doc.documentElement.scrollHeight - 2) {
      active = 'contact';
    }

    return active;
  }

  let spyTicking = false;

  function updateScrollspy() {
    spyTicking = false;
    const active = computeActiveSection();
    if (active === currentActive) return;
    currentActive = active;
    setActiveNav(active);
    if (hashReady) updateHash(active || '', 'replace');
  }

  function requestScrollspy() {
    if (spyTicking) return;
    spyTicking = true;
    window.requestAnimationFrame(updateScrollspy);
  }

  function updateNavShadow() {
    if (!nav) return;
    nav.classList.toggle('is-scrolled', window.scrollY > 8);
  }

  /* Reading-progress bar along the bottom edge of the fixed nav */

  const navProgress = doc.getElementById('navProgress');
  let progressTicking = false;

  function updateNavProgress() {
    progressTicking = false;
    if (!navProgress) return;
    const docEl = doc.documentElement;
    const scrollable = docEl.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    navProgress.style.width = (ratio * 100).toFixed(2) + '%';
  }

  function requestNavProgress() {
    if (progressTicking) return;
    progressTicking = true;
    window.requestAnimationFrame(updateNavProgress);
  }

  function jumpToInitialHash(hash) {
    const raw = (hash || window.location.hash || '').replace(/^#/, '');
    if (!raw || raw === 'home') {
      if (raw === 'home') window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    let id = raw;
    try {
      id = decodeURIComponent(raw);
    } catch (e) { /* keep raw */ }
    const target = doc.getElementById(id);
    if (!target) return;
    // `instant` bypasses CSS smooth scrolling so deep links land immediately
    // (and stay pinned after the web font swaps in).
    window.scrollTo({ top: targetTop(target), behavior: 'instant' });
  }

  hashLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const href = link.getAttribute('href') || '';
      if (href.charAt(0) !== '#' || href.length < 2) return;

      let id = href.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch (e) { /* keep raw */ }

      const target = doc.getElementById(id);
      if (!target) return;

      event.preventDefault();
      userNavigated = true;

      if (link.closest('#mobileMenu')) {
        closeMenu({ restoreFocus: false });
      }

      if (id === 'home') {
        window.scrollTo({ top: 0, behavior: scrollBehavior() });
        currentActive = null;
        setActiveNav(null);
        hashReady = true;
        updateHash('', 'push');
        return;
      }

      const sectionId = sectionForTarget(id);
      scrollToTarget(target, scrollBehavior());
      currentActive = sectionId || id;
      setActiveNav(sectionId);
      hashReady = true;
      updateHash(sectionId || id, 'push');
    });
  });

  window.addEventListener('popstate', () => {
    userNavigated = true;
    window.setTimeout(() => {
      const raw = (window.location.hash || '').replace(/^#/, '');
      if (!raw || raw === 'home') {
        window.scrollTo({ top: 0, behavior: 'instant' });
        currentActive = null;
        setActiveNav(null);
        return;
      }

      let id = raw;
      try {
        id = decodeURIComponent(raw);
      } catch (e) { /* keep raw */ }

      const target = doc.getElementById(id);
      if (!target) return;
      scrollToTarget(target, 'instant');
      const sectionId = sectionForTarget(id);
      currentActive = sectionId || id;
      setActiveNav(sectionId);
    }, 0);
  });

  window.addEventListener('scroll', () => {
    updateNavShadow();
    requestScrollspy();
    requestNavProgress();
  }, { passive: true });

  window.addEventListener('resize', () => {
    requestScrollspy();
    requestNavProgress();
  });
  window.addEventListener('orientationchange', () => {
    requestScrollspy();
    requestNavProgress();
  });

  /* Initial hash landing (after fonts settle too, if the visitor hasn't navigated yet) */

  if (window.location.hash) {
    jumpToInitialHash(window.location.hash);
  }

  window.addEventListener('load', () => {
    if (userNavigated) return;
    if (window.location.hash) jumpToInitialHash(window.location.hash);
    if (hashReady) updateScrollspy();
  });

  if (doc.fonts && doc.fonts.ready) {
    doc.fonts.ready.then(() => {
      if (userNavigated) return;
      if (window.location.hash) jumpToInitialHash(window.location.hash);
      if (hashReady) updateScrollspy();
    }).catch(() => {});
  }

  hashReady = true;
  updateNavShadow();
  updateScrollspy();
  updateNavProgress();

  /* ----------------------------------------------------------
     4. Hero typewriter
     Types "I am Karthikeyan R", holds, deletes and repeats.
     Reduced motion, no-JS and hidden tabs keep the static text.
     ---------------------------------------------------------- */

  const typewriter = doc.getElementById('heroTypewriter');

  if (typewriter) {
    const fullText = typewriter.dataset.text || typewriter.textContent || '';
    const TYPE_MS = 65;
    const DELETE_MS = 32;
    const HOLD_MS = 1700;
    const RESTART_MS = 420;
    const START_DELAY = 700;

    let typeTimer = 0;
    let charIndex = 0;
    let deleting = false;
    let started = false;

    function clearTypeTimer() {
      if (typeTimer) {
        window.clearTimeout(typeTimer);
        typeTimer = 0;
      }
    }

    function resetTypewriter() {
      clearTypeTimer();
      deleting = false;
      started = false;
      charIndex = fullText.length;
      typewriter.textContent = fullText;
    }

    function scheduleType(delay) {
      clearTypeTimer();
      typeTimer = window.setTimeout(typeStep, delay);
    }

    function typeStep() {
      typeTimer = 0;
      if (prefersReducedMotion() || doc.hidden) return;

      if (!deleting) {
        if (charIndex < fullText.length) {
          charIndex += 1;
          typewriter.textContent = fullText.slice(0, charIndex);
          scheduleType(TYPE_MS);
        } else {
          deleting = true;
          scheduleType(HOLD_MS);
        }
      } else if (charIndex > 0) {
        charIndex -= 1;
        typewriter.textContent = fullText.slice(0, charIndex);
        scheduleType(DELETE_MS);
      } else {
        deleting = false;
        scheduleType(RESTART_MS);
      }
    }

    function startTypewriter() {
      if (prefersReducedMotion()) {
        resetTypewriter();
        return;
      }
      if (started) return;
      started = true;
      charIndex = 0;
      deleting = false;
      typewriter.textContent = '';
      scheduleType(START_DELAY);
    }

    typewriter.textContent = '';
    startTypewriter();

    bindMediaQuery(reduceMotion, () => {
      if (prefersReducedMotion()) {
        resetTypewriter();
      } else {
        startTypewriter();
      }
    });

    doc.addEventListener('visibilitychange', () => {
      if (prefersReducedMotion()) return;
      if (doc.hidden) {
        clearTypeTimer();
      } else if (started && !typeTimer) {
        scheduleType(300);
      }
    });
  }

  /* ----------------------------------------------------------
     5. Scroll reveals
     ---------------------------------------------------------- */

  const revealEls = Array.from(doc.querySelectorAll('[data-reveal]'));

  if (revealEls.length && 'IntersectionObserver' in window && !prefersReducedMotion()) {
    root.classList.add('reveal-ready');

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    }, {
      root: null,
      rootMargin: '0px 0px -8% 0px',
      threshold: 0.08
    });

    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ----------------------------------------------------------
     6. Contact form (EmailJS)
     ---------------------------------------------------------- */

  const contactForm = doc.querySelector('.contact-form');

  if (contactForm) {
    const submitBtn = contactForm.querySelector('.submit-btn');
    const submitLabel = submitBtn ? submitBtn.querySelector('span') : null;
    const formStatus = doc.getElementById('formStatus');
    const originalLabel = submitLabel ? submitLabel.textContent.trim() : 'Get In Touch';
    let resetTimer = 0;

    if (window.emailjs && typeof window.emailjs.init === 'function') {
      try {
        window.emailjs.init('j0kc172rjC0NqACzp');
      } catch (error) {
        console.error('EmailJS init failed:', error);
      }
    }

    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!submitBtn || !submitLabel || !formStatus) return;
      if (submitBtn.disabled) return;

      window.clearTimeout(resetTimer);
      submitBtn.classList.remove('is-success', 'is-error');
      formStatus.classList.remove('is-success', 'is-error');
      submitBtn.disabled = true;
      contactForm.setAttribute('aria-busy', 'true');
      submitLabel.textContent = 'Sending…';
      formStatus.textContent = 'Sending your message…';

      const formData = new FormData(contactForm);
      const templateParams = {
        from_name: String(formData.get('name') || '').trim(),
        from_email: String(formData.get('email') || '').trim(),
        message: String(formData.get('message') || '').trim(),
        to_email: 'karthikeyanmrk2004@gmail.com'
      };

      try {
        if (!window.emailjs || typeof window.emailjs.send !== 'function') {
          throw new Error('Email service unavailable');
        }

        const response = await window.emailjs.send(
          'service_me2lpnh',
          'template_n8m109g',
          templateParams
        );

        if (!response || response.status !== 200) {
          throw new Error('Failed to send');
        }

        submitLabel.textContent = 'Message sent!';
        submitBtn.classList.add('is-success');
        formStatus.classList.add('is-success');
        formStatus.textContent = 'Your message was sent successfully. I will get back to you soon.';
        contactForm.reset();
      } catch (error) {
        console.error('EmailJS Error:', error);
        submitLabel.textContent = 'Try again';
        submitBtn.classList.add('is-error');
        formStatus.classList.add('is-error');
        formStatus.textContent = 'Your message could not be sent. Please try again or email me directly at karthikeyanmrk2004@gmail.com.';
      } finally {
        resetTimer = window.setTimeout(() => {
          submitLabel.textContent = originalLabel;
          submitBtn.classList.remove('is-success', 'is-error');
          submitBtn.disabled = false;
          contactForm.removeAttribute('aria-busy');
        }, 3200);
      }
    });
  }
})();
