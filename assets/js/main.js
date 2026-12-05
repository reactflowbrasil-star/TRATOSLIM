(() => {
  'use strict';

  const doc = document.documentElement;
  const body = document.body;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- Split headings into animated words ---------- */
  $$('[data-split]').forEach((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let index = 0;

    nodes.forEach((node) => {
      if (!node.nodeValue.trim()) return;
      const frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part.trim()) {
          frag.appendChild(document.createTextNode(part));
          return;
        }
        const word = document.createElement('span');
        word.className = 'word';
        word.style.setProperty('--d', index++);
        const inner = document.createElement('span');
        inner.className = 'word__in';
        inner.textContent = part;
        word.appendChild(inner);
        frag.appendChild(word);
      });
      node.parentNode.replaceChild(frag, node);
    });
  });

  /* ---------- Preloader / hero entrance ---------- */
  let loaded = false;
  const revealHero = () => {
    $$('.hero [data-split]').forEach((el) => el.classList.add('is-in'));
    $$('.hero [data-count]').forEach((el) => animateCount(el));
  };
  const finishLoad = () => {
    if (loaded) return;
    loaded = true;
    doc.classList.add('is-loaded');
    window.setTimeout(revealHero, reduced ? 0 : 220);
  };

  if (document.readyState === 'complete') {
    window.setTimeout(finishLoad, 450);
  } else {
    window.addEventListener('load', () => window.setTimeout(finishLoad, 450));
  }
  window.setTimeout(finishLoad, 2800);

  /* ---------- Counters ---------- */
  const animateCount = (el) => {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || '';
    if (reduced) {
      el.textContent = target + suffix;
      return;
    }
    const duration = 1700;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  /* ---------- Scroll reveal ---------- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('is-in');
        if (el.matches('[data-count]')) animateCount(el);
        if (el.classList.contains('compare')) demoCompare(el);
        io.unobserve(el);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  );

  $$('[data-reveal], [data-split], [data-count], .steps, .compare').forEach((el) => {
    if (el.closest('.hero')) return;
    io.observe(el);
  });

  /* ---------- Header, progress, active nav ---------- */
  const header = $('.site-header');
  const progressBar = $('.scroll-progress span');
  const navLinks = $$('[data-nav]');
  const navTargets = navLinks
    .map((link) => ({ link, section: $(link.getAttribute('href')) }))
    .filter((item) => item.section);

  let lastY = window.scrollY;

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    if (y > 640 && y > lastY + 4 && !body.classList.contains('menu-open')) {
      header.classList.add('is-hidden');
    } else {
      header.classList.remove('is-hidden');
    }
    lastY = y;

    const max = doc.scrollHeight - window.innerHeight;
    if (progressBar) progressBar.style.width = `${max > 0 ? (y / max) * 100 : 0}%`;

    let active = null;
    navTargets.forEach(({ link, section }) => {
      if (section.getBoundingClientRect().top <= 200) active = link;
    });
    navLinks.forEach((link) => link.classList.toggle('is-active', link === active));

    updateParallax();
  };

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      onScroll();
      scrollTicking = false;
    });
  }, { passive: true });

  /* ---------- Parallax ---------- */
  const parallaxEls = $$('[data-parallax]');
  function updateParallax() {
    if (reduced || window.innerWidth < 900) {
      parallaxEls.forEach((el) => { el.style.transform = ''; });
      return;
    }
    const vh = window.innerHeight;
    parallaxEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const speed = parseFloat(el.dataset.parallax) || 0;
      const offset = ((rect.top + rect.height / 2 - vh / 2) / vh) * speed * 160;
      el.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
    });
  }

  onScroll();

  /* ---------- Floating WhatsApp visibility ---------- */
  const waFloat = $('.wa-float');
  const heroSection = $('.hero');
  if (waFloat && heroSection && 'IntersectionObserver' in window) {
    const waObserver = new IntersectionObserver(([entry]) => {
      waFloat.classList.toggle('is-hidden', entry.isIntersecting);
    }, { threshold: 0.08 });
    waObserver.observe(heroSection);
  }

  /* ---------- Cursor glow ---------- */
  const glow = $('.cursor-glow');
  if (glow && finePointer && !reduced) {
    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 2;
    let cx = tx;
    let cy = ty;
    let raf = null;

    const loop = () => {
      cx += (tx - cx) * 0.09;
      cy += (ty - cy) * 0.09;
      glow.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = null;
      }
    };

    window.addEventListener('mousemove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
  }

  /* ---------- Tilt ---------- */
  if (finePointer && !reduced) {
    $$('[data-tilt]').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const rect = el.getBoundingClientRect();
        const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -6;
        const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
        el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.012)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduced) {
    $$('.hero__cta .btn--primary, .cta__actions .btn--primary').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) * 0.12;
        const y = (e.clientY - rect.top - rect.height / 2) * 0.22;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });
  }

  /* ---------- Before / after slider ---------- */
  const compare = $('.compare');
  function demoCompare(el) {
    if (reduced || el.dataset.touched) return;
    const start = performance.now();
    const duration = 2600;
    const tick = (now) => {
      if (el.dataset.touched) return;
      const p = Math.min((now - start) / duration, 1);
      const pos = 50 + Math.sin(p * Math.PI * 2) * 14 * (1 - p * 0.55);
      el.style.setProperty('--pos', `${pos}%`);
      if (p < 1) requestAnimationFrame(tick);
      else el.style.setProperty('--pos', '50%');
    };
    requestAnimationFrame(tick);
  }

  if (compare) {
    const handle = $('.compare__handle', compare);
    let dragging = false;
    const setPos = (value) => {
      const pos = Math.max(2, Math.min(98, value));
      compare.style.setProperty('--pos', `${pos}%`);
      handle.setAttribute('aria-valuenow', String(Math.round(pos)));
    };
    const posFromEvent = (e) => {
      const rect = compare.getBoundingClientRect();
      return ((e.clientX - rect.left) / rect.width) * 100;
    };

    compare.addEventListener('pointerdown', (e) => {
      dragging = true;
      compare.dataset.touched = '1';
      compare.classList.add('is-dragging');
      compare.setPointerCapture(e.pointerId);
      setPos(posFromEvent(e));
    });
    compare.addEventListener('pointermove', (e) => {
      if (dragging) setPos(posFromEvent(e));
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => {
      compare.addEventListener(ev, () => {
        dragging = false;
        compare.classList.remove('is-dragging');
      });
    });
    handle.addEventListener('keydown', (e) => {
      const current = Number(handle.getAttribute('aria-valuenow')) || 50;
      if (e.key === 'ArrowLeft') { e.preventDefault(); compare.dataset.touched = '1'; setPos(current - 4); }
      if (e.key === 'ArrowRight') { e.preventDefault(); compare.dataset.touched = '1'; setPos(current + 4); }
    });
  }

  /* ---------- Tabs ---------- */
  const tabsRoot = $('[data-tabs]');
  if (tabsRoot) {
    const buttons = $$('.tabs__btn', tabsRoot);
    const panels = $$('.tab-panel', tabsRoot);
    const indicator = $('.tabs__indicator', tabsRoot);

    const moveIndicator = (btn) => {
      indicator.style.width = `${btn.offsetWidth}px`;
      indicator.style.transform = `translateX(${btn.offsetLeft}px)`;
    };

    const activate = (name) => {
      buttons.forEach((btn) => {
        const isActive = btn.dataset.tab === name;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
        btn.tabIndex = isActive ? 0 : -1;
        if (isActive) moveIndicator(btn);
      });
      panels.forEach((panel) => {
        const isActive = panel.id === `panel-${name}`;
        panel.hidden = !isActive;
        panel.classList.toggle('is-active', isActive);
      });
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => activate(btn.dataset.tab));
      btn.addEventListener('keydown', (e) => {
        const i = buttons.indexOf(btn);
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = buttons[(i + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length];
          next.focus();
          activate(next.dataset.tab);
        }
      });
    });

    requestAnimationFrame(() => moveIndicator($('.tabs__btn.is-active', tabsRoot) || buttons[0]));
    window.addEventListener('resize', () => {
      const active = $('.tabs__btn.is-active', tabsRoot);
      if (active) moveIndicator(active);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        const active = $('.tabs__btn.is-active', tabsRoot);
        if (active) moveIndicator(active);
      });
    }
  }

  /* ---------- Accordion ---------- */
  $$('.acc-item').forEach((item) => {
    const btn = $('.acc-item__btn', item);
    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      $$('.acc-item').forEach((other) => {
        other.classList.remove('is-open');
        $('.acc-item__btn', other).setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---------- Mobile menu ---------- */
  const burger = $('.burger');
  const menu = $('#menuMobile');
  const setMenu = (open) => {
    body.classList.toggle('menu-open', open);
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    body.style.overflow = open ? 'hidden' : '';
  };
  if (burger && menu) {
    burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  }

  /* ---------- Lightbox ---------- */
  const lightbox = $('#lightbox');
  const lightboxImg = $('#lightboxImg');
  const lightboxCap = $('#lightboxCap');
  const lightboxClose = $('.lightbox__close');
  let lastFocus = null;

  const closeLightbox = () => {
    if (!lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  };

  $$('[data-lightbox]').forEach((item) => {
    item.addEventListener('click', () => {
      lastFocus = item;
      lightboxImg.src = item.dataset.src;
      lightboxImg.alt = $('img', item)?.alt || '';
      lightboxCap.textContent = item.dataset.caption || '';
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      body.style.overflow = 'hidden';
      lightboxClose.focus();
    });
  });
  if (lightbox) {
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
    lightboxClose.addEventListener('click', closeLightbox);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox();
      if (body.classList.contains('menu-open')) setMenu(false);
    }
  });

  /* ---------- Footer year ---------- */
  const year = $('#ano');
  if (year) year.textContent = new Date().getFullYear();
})();
