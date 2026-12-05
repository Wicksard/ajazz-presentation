/* =========================================================
   AJAZZ AJ139 V2 MC — презентация
   навигация, плавные появления, счётчики, лёгкий 3D-наклон
   ========================================================= */
(() => {
  'use strict';

  const deck      = document.getElementById('deck');
  const slides    = [...document.querySelectorAll('.slide')];
  const progress  = document.getElementById('progressBar');
  const curEl     = document.getElementById('cur');
  const totalEl   = document.getElementById('total');
  const prevBtn   = document.getElementById('prev');
  const nextBtn   = document.getElementById('next');
  const restart   = document.getElementById('restart');
  const reduce    = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!slides.length) return;

  const pad = (n) => String(n).padStart(2, '0');
  let index = 0;

  totalEl.textContent = pad(slides.length);

  /* ---------- появление ---------- */
  function prepareReveals(slide) {
    slide.querySelectorAll('.reveal').forEach((el, i) => {
      el.style.setProperty('--d', reduce ? '0ms' : (70 + i * 65) + 'ms');
    });
  }

  /* ---------- счётчики ---------- */
  const rafs = new WeakMap();

  function countUp(slide) {
    slide.querySelectorAll('[data-count]').forEach((el) => {
      const target = Number(el.dataset.count) || 0;
      const old = rafs.get(el);
      if (old) cancelAnimationFrame(old);

      if (reduce) {
        el.textContent = target.toLocaleString('ru-RU');
        return;
      }

      // сбрасываем, чтобы число «набегало» при каждом возврате
      el.textContent = '0';
      const dur = 1100;
      const t0 = performance.now();

      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        const v = Math.round(target * eased);
        el.textContent = v.toLocaleString('ru-RU');
        if (p < 1) rafs.set(el, requestAnimationFrame(tick));
        else {
          el.textContent = target.toLocaleString('ru-RU');
          rafs.delete(el);
        }
      };
      rafs.set(el, requestAnimationFrame(tick));
    });
  }

  /* ---------- переключение ---------- */
  function show(n, opts = {}) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    if (n === index && !opts.force) return;

    const prev = slides[index];
    const dirBack = n < index;

    if (prev && prev !== slides[n]) {
      prev.classList.remove('is-active');
      prev.setAttribute('aria-hidden', 'true');
      prev.querySelectorAll('.reveal').forEach(el => el.style.setProperty('--d', '0ms'));
      prev.scrollTop = 0;
    }

    index = n;
    deck.classList.toggle('is-back', dirBack);

    const el = slides[index];
    el.classList.add('is-active');
    el.setAttribute('aria-hidden', 'false');
    el.scrollTop = 0;

    prepareReveals(el);
    countUp(el);

    curEl.textContent = pad(index + 1);
    progress.style.width = ((index + 1) / slides.length * 100) + '%';
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === slides.length - 1;

    document.title = (el.dataset.title || 'Презентация') + ' — AJAZZ AJ139 V2 MC';

    try {
      history.replaceState(null, '', '#' + (index + 1));
    } catch (e) { /* локальный файл может запрещать — не критично */ }
  }

  const next = () => show(index + 1);
  const back = () => show(index - 1);

  /* ---------- клавиатура ---------- */
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (inField) return;

    // пробел на кнопке не должен листать дважды
    if (e.code === 'Space' && e.target && e.target.closest && e.target.closest('button')) return;

    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
      case 'PageDown':
      case ' ':
        e.preventDefault();
        next();
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
      case 'PageUp':
        e.preventDefault();
        back();
        break;
      case 'Home':
        e.preventDefault();
        show(0);
        break;
      case 'End':
        e.preventDefault();
        show(slides.length - 1);
        break;
      case 'f':
      case 'F':
        e.preventDefault();
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.();
        }
        break;
      default:
        break;
    }
  });

  /* ---------- кнопки ---------- */
  prevBtn.addEventListener('click', back);
  nextBtn.addEventListener('click', next);
  restart.addEventListener('click', () => show(0, { force: true }));

  /* ---------- колесо ---------- */
  let wheelLock = false;
  window.addEventListener('wheel', (e) => {
    if (wheelLock) return;

    const el = slides[index];
    const scrollable = el.scrollHeight - el.clientHeight > 4;
    if (scrollable) {
      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
      if ((e.deltaY > 0 && !atBottom) || (e.deltaY < 0 && !atTop)) return;
    }

    if (Math.abs(e.deltaY) < 24) return;
    wheelLock = true;
    if (e.deltaY > 0) next(); else back();
    setTimeout(() => { wheelLock = false; }, 720);
  }, { passive: true });

  /* ---------- свайпы ---------- */
  let tX = 0, tY = 0, tMoved = false;
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    tX = t.clientX; tY = t.clientY; tMoved = true;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if (!tMoved) return;
    tMoved = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - tX;
    const dy = t.clientY - tY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) next(); else back();
    }
  }, { passive: true });

  /* ---------- 3D-наклон обложки ---------- */
  const tiltEl = document.querySelector('.hero-img');
  const finePointer = window.matchMedia('(pointer:fine)').matches;

  if (tiltEl && finePointer && !reduce) {
    const art = tiltEl.closest('.cover-art') || tiltEl;

    const move = (e) => {
      const r = art.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      tiltEl.style.transform =
        `perspective(1000px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateZ(0)`;
    };
    const reset = () => { tiltEl.style.transform = ''; };

    art.addEventListener('pointermove', move);
    art.addEventListener('pointerleave', reset);
  }

  /* ---------- старт ---------- */
  const fromHash = parseInt((location.hash || '').replace('#', ''), 10);
  const start = Number.isFinite(fromHash) ? Math.max(0, Math.min(slides.length - 1, fromHash - 1)) : 0;

  slides.forEach((s, i) => s.setAttribute('aria-hidden', i === start ? 'false' : 'true'));
  show(start, { force: true });
})();
