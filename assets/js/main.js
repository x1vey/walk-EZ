/* ============================================================
   WALKEZ FLOORS — editorial interactions (zero dependencies)
   ============================================================ */
(function () {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));

  /* ---------- Year ---------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ============ LOADER ============ */
  const loader = $('#loader');
  const loaderFill = $('#loader-fill');
  const loaderCount = $('#loader-count');

  function runLoader() {
    if (!loader || reduced) {
      if (loader) loader.hidden = true;
      document.body.style.overflow = '';
      return;
    }
    // don't lock scroll — let headless renderers and slow connections still work
    document.body.style.overflow = '';
    loader.classList.add('is-play');
    let prog = 0;
    const dur = 1800;
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / dur);
      prog = Math.round(t * 100);
      if (loaderFill) loaderFill.style.width = prog + '%';
      if (loaderCount) loaderCount.textContent = prog;
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          loader.classList.add('is-done');
          document.body.style.overflow = '';
          setTimeout(() => { loader.hidden = true; }, 950);
        }, 360);
      }
    }
    requestAnimationFrame(tick);
  }

  if (document.readyState === 'complete') runLoader();
  else window.addEventListener('load', runLoader);

  /* ---------- Scroll progress bar ---------- */
  const scrollbar = $('#scrollbar');
  function onScroll() {
    document.body.classList.toggle('is-scrolled', window.scrollY > 50);
    if (scrollbar) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      scrollbar.style.width = h > 0 ? ((window.scrollY / h) * 100) + '%' : '0';
    }
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  const hamburger = $('#hamburger');
  const mobileMenu = $('#mobile-menu');
  let menuTimer;
  function openMenu() {
    clearTimeout(menuTimer);
    mobileMenu.hidden = false;
    requestAnimationFrame(() => {
      document.body.classList.add('menu-open');
      document.body.style.overflow = 'hidden';
      hamburger.setAttribute('aria-expanded', 'true');
    });
  }
  function closeMenu() {
    if (!document.body.classList.contains('menu-open')) return;
    document.body.classList.remove('menu-open');
    document.body.style.overflow = '';
    hamburger.setAttribute('aria-expanded', 'false');
    menuTimer = setTimeout(() => { mobileMenu.hidden = true; }, 360);
  }
  if (hamburger) {
    hamburger.addEventListener('click', () =>
      document.body.classList.contains('menu-open') ? closeMenu() : openMenu()
    );
  }

  /* ---------- Smooth anchors ---------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href || href === '#' || href.length < 2) return;
      const target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      closeMenu();
      const offset = window.matchMedia('(max-width: 720px)').matches ? 64 : 76;
      const y = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Reveal ---------- */
  const reveals = $$('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        let i = 0;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.style.transitionDelay = i * 65 + 'ms';
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
            i++;
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -6% 0px' }
    );
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------- Button entrance ---------- */
  const animBtns = $$('.btn-anim');
  if (reduced || !('IntersectionObserver' in window)) {
    animBtns.forEach((el) => el.classList.add('is-btn-visible'));
  } else {
    const bo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-btn-visible');
            bo.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35 }
    );
    animBtns.forEach((el) => bo.observe(el));
  }

  /* ============ BEFORE / AFTER SLIDERS ============ */
  function initBA(el) {
    const handle = $('.ba__handle', el);
    let dragging = false;
    const setPos = (p) => {
      p = Math.max(0, Math.min(100, p));
      el.style.setProperty('--pos', p);
      if (handle) handle.setAttribute('aria-valuenow', Math.round(p));
    };
    const posFromX = (clientX) => {
      const r = el.getBoundingClientRect();
      return ((clientX - r.left) / r.width) * 100;
    };
    el.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      dragging = true;
      el.classList.add('is-dragging');
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      setPos(posFromX(e.clientX));
      e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => { if (dragging) setPos(posFromX(e.clientX)); });
    const stop = (e) => { dragging = false; el.classList.remove('is-dragging'); try { el.releasePointerCapture(e.pointerId); } catch (_) {} };
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointercancel', stop);
    if (handle) {
      handle.addEventListener('keydown', (e) => {
        const cur = parseFloat(handle.getAttribute('aria-valuenow')) || 50;
        const big = e.shiftKey ? 10 : 4;
        if (e.key === 'ArrowLeft') { setPos(cur - big); e.preventDefault(); }
        else if (e.key === 'ArrowRight') { setPos(cur + big); e.preventDefault(); }
        else if (e.key === 'Home') { setPos(0); e.preventDefault(); }
        else if (e.key === 'End') { setPos(100); e.preventDefault(); }
      });
    }

    // nudge the featured slider once
    if (el.classList.contains('ba--feature') && !reduced && 'IntersectionObserver' in window) {
      const peek = new IntersectionObserver((ents) => {
        ents.forEach((en) => {
          if (en.isIntersecting) {
            peek.unobserve(el);
            const seq = [50, 65, 35, 50];
            let k = 0;
            el.classList.add('ba--anim');
            const run = () => {
              if (k >= seq.length) { el.classList.remove('ba--anim'); return; }
              el.style.setProperty('--pos', seq[k]); k++;
              setTimeout(run, 440);
            };
            setTimeout(run, 600);
          }
        });
      }, { threshold: 0.5 });
      peek.observe(el);
    }
  }
  $$('[data-ba]').forEach(initBA);

  /* ============ SERVICE LIST — cursor-follow image ============ */
  const srvMq = window.matchMedia('(hover:hover) and (min-width:861px)');
  $$('.srv').forEach((srv) => {
    srv.addEventListener('pointermove', (e) => {
      if (!srvMq.matches) return;
      const media = $('.srv__media', srv);
      if (media) {
        media.style.setProperty('--mx', e.clientX + 'px');
        media.style.setProperty('--my', e.clientY + 'px');
      }
    });
  });

  /* ============ STAT COUNTERS ============ */
  function animateCount(el) {
    const target = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    const fmt = (v) => v.toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + suffix;
    if (reduced) { el.textContent = fmt(target); return; }
    const dur = 1600;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = fmt(target * eased);
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = fmt(target);
    };
    requestAnimationFrame(tick);
  }
  const statNums = $$('.stat__num');
  if (statNums.length && 'IntersectionObserver' in window) {
    const so = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { animateCount(entry.target); so.unobserve(entry.target); } });
    }, { threshold: 0.6 });
    statNums.forEach((el) => so.observe(el));
  } else {
    statNums.forEach(animateCount);
  }

  /* ============ GALLERY FILTER ============ */
  const filters = $$('.filter');
  const tiles = $$('.tile');
  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      filters.forEach((b) => { b.classList.remove('is-active'); b.setAttribute('aria-selected', 'false'); });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      const f = btn.dataset.filter;
      tiles.forEach((t) => t.classList.toggle('is-hidden', !(f === 'all' || t.dataset.cat === f)));
    });
  });

  /* ============ LIGHTBOX ============ */
  const lightbox = $('#lightbox');
  const lightboxImg = $('#lightbox-img');
  const lightboxClose = $('#lightbox-close');
  let lastFocused = null;
  function openLightbox(src, alt) {
    lastFocused = document.activeElement;
    lightboxImg.src = src; lightboxImg.alt = alt || '';
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lightboxClose.focus();
  }
  function closeLightbox() {
    lightbox.hidden = true; lightboxImg.src = '';
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  }
  tiles.forEach((t) => {
    t.addEventListener('click', () => openLightbox(t.dataset.full, $('img', t) && $('img', t).alt));
  });
  if (lightbox) {
    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (lightbox && !lightbox.hidden) closeLightbox(); closeMenu(); }
  });

  /* ============ TESTIMONIAL CAROUSEL (full-width, single-at-a-time) ============ */
  const track = $('#carousel-track');
  const indexEl = $('#carousel-index');
  if (track) {
    const prev = $('#carousel-prev');
    const next = $('#carousel-next');
    const quotes = $$('.quote', track);
    const total = quotes.length;
    let cur = 0;

    function goTo(i) {
      cur = ((i % total) + total) % total;
      const target = cur * track.clientWidth;
      track.scrollTo({ left: target, behavior: reduced ? 'auto' : 'smooth' });
      if (indexEl) indexEl.textContent = String(cur + 1).padStart(2, '0');
    }

    next && next.addEventListener('click', () => goTo(cur + 1));
    prev && prev.addEventListener('click', () => goTo(cur - 1));

    // Auto-advance
    if (!reduced) {
      let timer = setInterval(() => goTo(cur + 1), 5500);
      const pause = () => { clearInterval(timer); timer = null; };
      const resume = () => { if (!timer) timer = setInterval(() => goTo(cur + 1), 5500); };
      ['mouseenter', 'focusin', 'pointerdown'].forEach((ev) => track.addEventListener(ev, pause));
      ['mouseleave', 'focusout'].forEach((ev) => track.addEventListener(ev, resume));
    }
  }

  /* ============ FORM ============ */
  const form = $('#quote-form');
  if (form) {
    const success = $('#quote-success');
    const showError = (field, on) => field.closest('.field').classList.toggle('is-invalid', on);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#qf-name'), phone = $('#qf-phone'), email = $('#qf-email');
      let ok = true;
      if (!name.value.trim()) { showError(name, true); ok = false; } else showError(name, false);
      if (!phone.value.trim()) { showError(phone, true); ok = false; } else showError(phone, false);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) { showError(email, true); ok = false; } else showError(email, false);
      if (!ok) { form.querySelector('.is-invalid input').focus(); return; }
      success.hidden = false;
      form.querySelector('button[type="submit"]').disabled = true;
      success.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    });
    ['qf-name', 'qf-phone', 'qf-email'].forEach((id) => {
      const el = document.getElementById(id);
      el && el.addEventListener('input', () => el.closest('.field').classList.remove('is-invalid'));
    });
  }
})();
