/* Unified Production Controller: Scroll Pill Morph, Sliding Magnetic Nav Pill, 3-Way Theme, Dual Carousels, Unified Himnos/Índice Tab */
(() => {
  'use strict';

  const THEME_KEY = 'ebp_theme_pref_v2';
  const mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  const SHARED_NAV_I18N = {
    es: {
      nav_home: 'Inicio',
      nav_hymns: 'Himnos',
      nav_favorites: 'Favoritos',
      nav_churches: 'Iglesias',
      nav_community: 'Comunidad',
      nav_support: 'Soporte',
      nav_download: 'Descargar',
      cta_app_store: 'Descargar la aplicación',
      footer_privacy: 'Privacidad',
      footer_terms: 'Términos',
      footer_identity: 'Identidad',
      footer_feedback: 'Comentarios',
      subnav: {
        '/support': 'Soporte',
        '/identidad': 'Identidad',
        '/feedback': 'Comentarios',
        '/privacy': 'Privacidad',
        '/terms': 'Términos',
      },
    },
    en: {
      nav_home: 'Home',
      nav_hymns: 'Hymns',
      nav_favorites: 'Favorites',
      nav_churches: 'Churches',
      nav_community: 'Community',
      nav_support: 'Support',
      nav_download: 'Get App',
      cta_app_store: 'Download the app',
      footer_privacy: 'Privacy',
      footer_terms: 'Terms',
      footer_identity: 'Identity',
      footer_feedback: 'Feedback',
      subnav: {
        '/support': 'Support',
        '/identidad': 'Identity',
        '/feedback': 'Feedback',
        '/privacy': 'Privacy',
        '/terms': 'Terms',
      },
    },
  };

  function readSavedLang() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'en' || q === 'es') return q;
      const saved = localStorage.getItem('ebp_web_lang') || localStorage.getItem('ebp-lang');
      if (saved === 'en' || saved === 'es') return saved;
    } catch {}
    return 'es';
  }

  let currentSharedLang = readSavedLang();

  function applySharedLang(next, emit = true) {
    currentSharedLang = next === 'en' ? 'en' : 'es';
    document.documentElement.lang = currentSharedLang;
    try {
      localStorage.setItem('ebp_web_lang', currentSharedLang);
      localStorage.setItem('ebp-lang', currentSharedLang);
    } catch {}

    const dict = SHARED_NAV_I18N[currentSharedLang];
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (k && typeof dict[k] === 'string') {
        el.textContent = dict[k];
      }
    });
    document.querySelectorAll('.doc-subnav-links a').forEach(a => {
      const href = (a.getAttribute('href') || '').replace(/\/+$/, '') || '/';
      if (dict.subnav[href]) a.textContent = dict.subnav[href];
    });
    const LANG_ICON_SVG = '<svg class="lang-toggle-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>';
    const LANG_CARET_SVG = '<svg class="lang-toggle-caret" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
    const toggle = document.getElementById('lang-toggle');
    if (toggle) {
      const code = currentSharedLang === 'en' ? 'EN' : 'ES';
      toggle.innerHTML = `${LANG_ICON_SVG}<span>${code}</span>${LANG_CARET_SVG}`;
      toggle.setAttribute('aria-haspopup', 'menu');
      toggle.setAttribute('aria-label', currentSharedLang === 'en' ? 'Language: English' : 'Idioma: Español');
      toggle.title = currentSharedLang === 'en' ? 'Change language' : 'Cambiar idioma';
    }
    const drawerLang = document.getElementById('cwb-drawer-lang');
    if (drawerLang) {
      const lbl = currentSharedLang === 'en' ? 'English' : 'Español';
      drawerLang.innerHTML = `${LANG_ICON_SVG}<span>${lbl}</span>${LANG_CARET_SVG}`;
      drawerLang.setAttribute('aria-haspopup', 'menu');
      drawerLang.setAttribute('aria-label', currentSharedLang === 'en' ? 'Language: English' : 'Idioma: Español');
    }
    syncLangPopoverSelection();
    syncSearchBarLabels();
    syncThemePillLabels();
    try {
      if (window.mapkit && 'language' in window.mapkit) {
        window.mapkit.language = currentSharedLang === 'en' ? 'en-US' : 'es-MX';
      }
    } catch {}
    if (emit) {
      window.dispatchEvent(new CustomEvent('ebp:langchange', { detail: { lang: currentSharedLang } }));
    }
  }

  let langPopoverEl = null;
  let langPopoverAnchor = null;

  function ensureLangPopover() {
    if (langPopoverEl) return langPopoverEl;
    const pop = document.createElement('div');
    pop.id = 'ebp-lang-popover';
    pop.className = 'ebp-lang-popover';
    pop.setAttribute('role', 'menu');
    pop.setAttribute('aria-label', 'Idioma / Language');
    pop.hidden = true;
    pop.innerHTML = `
      <div class="ebp-lang-pop-head" data-lang-pop-head>Idioma</div>
      <button type="button" class="ebp-lang-option" role="menuitemradio" data-pick-lang="es" aria-checked="true">
        <span class="ebp-lang-option-text"><strong>Español</strong><small>Spanish · ES</small></span>
        <svg class="ebp-lang-option-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
      </button>
      <button type="button" class="ebp-lang-option" role="menuitemradio" data-pick-lang="en" aria-checked="false">
        <span class="ebp-lang-option-text"><strong>English</strong><small>Inglés · EN</small></span>
        <svg class="ebp-lang-option-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
      </button>
    `;
    pop.querySelectorAll('[data-pick-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        const picked = btn.getAttribute('data-pick-lang');
        closeLangPopover();
        if (picked) applySharedLang(picked, true);
      });
    });
    document.body.appendChild(pop);
    langPopoverEl = pop;
    syncLangPopoverSelection();
    return pop;
  }

  function syncLangPopoverSelection() {
    if (!langPopoverEl) return;
    const head = langPopoverEl.querySelector('[data-lang-pop-head]');
    if (head) head.textContent = currentSharedLang === 'en' ? 'Language' : 'Idioma';
    langPopoverEl.querySelectorAll('[data-pick-lang]').forEach(btn => {
      const on = btn.getAttribute('data-pick-lang') === currentSharedLang;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-checked', String(on));
    });
  }

  function positionLangPopover(anchor) {
    if (!langPopoverEl || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const popW = 214;
    const popH = 148;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openAbove = spaceBelow < popH + 16 && rect.top > popH + 16;
    langPopoverEl.classList.toggle('is-above', openAbove);
    const left = Math.max(12, Math.min(window.innerWidth - popW - 12, rect.right - popW));
    const top = openAbove ? Math.max(12, rect.top - popH - 8) : Math.min(window.innerHeight - popH - 12, rect.bottom + 8);
    langPopoverEl.style.left = `${Math.round(left)}px`;
    langPopoverEl.style.top = `${Math.round(top)}px`;
  }

  function closeLangPopover(returnFocus = false) {
    if (!langPopoverEl || langPopoverEl.hidden) return;
    langPopoverEl.hidden = true;
    const prev = langPopoverAnchor;
    if (prev) prev.setAttribute('aria-expanded', 'false');
    langPopoverAnchor = null;
    if (returnFocus && prev?.isConnected) prev.focus({ preventScroll: true });
  }

  function toggleLangPopover(anchor) {
    const pop = ensureLangPopover();
    if (!pop.hidden && langPopoverAnchor === anchor) {
      closeLangPopover(false);
      return;
    }
    if (langPopoverAnchor && langPopoverAnchor !== anchor) {
      langPopoverAnchor.setAttribute('aria-expanded', 'false');
    }
    langPopoverAnchor = anchor;
    syncLangPopoverSelection();
    pop.hidden = false;
    positionLangPopover(anchor);
    anchor?.setAttribute('aria-expanded', 'true');
  }

  window.EBPLang = {
    get: () => currentSharedLang,
    set: next => applySharedLang(next, true),
    toggle: () => applySharedLang(currentSharedLang === 'en' ? 'es' : 'en', true),
    openMenu: anchor => toggleLangPopover(anchor || document.getElementById('lang-toggle')),
    closeMenu: () => closeLangPopover(false),
  };

  function isApplePlatform() {
    const plat = String(navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '');
    return /Mac|iPhone|iPad|iPod/i.test(plat);
  }

  function syncSearchBarLabels() {
    const isEn = currentSharedLang === 'en';
    const isChurches = Boolean(document.getElementById('ch-search'));
    const text = isChurches
      ? (isEn ? 'Search churches…' : 'Buscar iglesias…')
      : (isEn ? 'Search hymns…' : 'Buscar himnos…');
    document.querySelectorAll('.cwb-desktop-actions .cwb-search-btn').forEach(btn => {
      let lbl = btn.querySelector('.cwb-search-label');
      if (!lbl) {
        lbl = document.createElement('span');
        lbl.className = 'cwb-search-label';
        const kbds = btn.querySelector('.cwb-kbds');
        if (kbds) btn.insertBefore(lbl, kbds);
        else btn.appendChild(lbl);
      }
      lbl.textContent = text;
    });
  }

  function applyOsSearchKeycaps() {
    const modKey = isApplePlatform() ? '⌘' : 'Ctrl';
    document.querySelectorAll('.cwb-kbds').forEach(wrap => {
      wrap.innerHTML = `<kbd>${modKey}</kbd><kbd>K</kbd>`;
    });
    syncSearchBarLabels();
  }

  let themeSwitchTimer = 0;
  function syncThemePillLabels() {
    const isEn = currentSharedLang === 'en';
    const tips = isEn
      ? { dark: 'Dark', system: 'System', light: 'Light' }
      : { dark: 'Oscuro', system: 'Sistema', light: 'Claro' };
    document.querySelectorAll('.theme-seg-btn').forEach(btn => {
      const v = btn.getAttribute('data-theme-value') || 'light';
      const label = tips[v] || tips.light;
      btn.setAttribute('data-tip', label);
      btn.setAttribute('title', label);
    });
  }

  function syncThemeThumbs(animate = true) {
    document.querySelectorAll('.theme-seg-pill').forEach(pill => {
      const thumb = pill.querySelector('.theme-seg-thumb');
      const active = pill.querySelector('.theme-seg-btn[data-state="active"]');
      if (!thumb || !active || !active.offsetWidth) return;
      if (!animate) thumb.classList.add('is-no-anim');
      thumb.style.width = `${active.offsetWidth}px`;
      thumb.style.transform = `translate3d(${active.offsetLeft}px, 0, 0)`;
      if (!animate) {
        void thumb.offsetWidth;
        thumb.classList.remove('is-no-anim');
      }
    });
  }

  function applyThemePref(pref, animateSwitch = false) {
    const mode = (pref === 'dark' || pref === 'system' || pref === 'light') ? pref : 'light';
    try { localStorage.setItem(THEME_KEY, mode); } catch {}
    const isDark = mode === 'dark' || (mode === 'system' && !!mqDark?.matches);
    if (animateSwitch) {
      document.documentElement.classList.add('is-theme-switching');
      clearTimeout(themeSwitchTimer);
      themeSwitchTimer = setTimeout(() => document.documentElement.classList.remove('is-theme-switching'), 260);
    }
    document.documentElement.classList.toggle('dark', isDark);
    document.body.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    try {
      localStorage.setItem('ebp-theme', isDark ? 'dark' : 'light');
      localStorage.setItem('ebp-dark', JSON.stringify(isDark));
    } catch {}
    document.querySelectorAll('.theme-seg-btn').forEach(btn => {
      const on = btn.getAttribute('data-theme-value') === mode;
      btn.setAttribute('data-state', on ? 'active' : 'inactive');
      btn.setAttribute('aria-pressed', String(on));
    });
    syncThemeThumbs(animateSwitch);
  }

  function initMagneticNavPill() {
    const nav = document.querySelector('.cwb-nav');
    if (!nav) return;
    const pill = nav.querySelector('.cwb-nav-pill-bg');
    const links = [...nav.querySelectorAll('a')];
    if (!pill || !links.length) return;

    let isShown = false;
    let hideTimer = 0;

    const positionOnly = el => {
      const navRect = nav.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      if (!r.width) return false;
      pill.style.width = `${Math.round(r.width)}px`;
      pill.style.setProperty('--pill-x', `${Math.round(r.left - navRect.left)}px`);
      return true;
    };

    const showOn = el => {
      clearTimeout(hideTimer);
      // Do not double-stack hover pill over the active tab (active tab elevates softly on its own),
      // but quietly track its position so gliding out to a sibling starts smoothly from here!
      if (el.classList.contains('active')) {
        if (!isShown) {
          pill.classList.add('no-slide');
          positionOnly(el);
          void pill.offsetWidth;
          pill.classList.remove('no-slide');
        } else {
          positionOnly(el);
        }
        pill.classList.remove('is-visible');
        return;
      }

      if (!isShown) {
        // First hover: snap quietly behind target with NO flying from x=0, then slowly fade shadow in
        pill.classList.add('no-slide');
        if (!positionOnly(el)) return;
        void pill.offsetWidth;
        pill.classList.remove('no-slide');
        isShown = true;
        pill.classList.add('is-visible');
      } else {
        positionOnly(el);
        pill.classList.add('is-visible');
      }
    };

    const fadeOutCalmly = () => {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        pill.classList.remove('is-visible');
        isShown = false;
      }, 110);
    };

    const hideImmediately = () => {
      clearTimeout(hideTimer);
      pill.classList.remove('is-visible');
      isShown = false;
    };

    links.forEach(a => {
      a.addEventListener('mouseenter', () => showOn(a));
      a.addEventListener('focus', () => {
        if (a.matches(':focus-visible')) showOn(a);
      });
      a.addEventListener('click', hideImmediately);
    });
    nav.addEventListener('mouseleave', fadeOutCalmly);
    nav.addEventListener('focusout', e => {
      if (!nav.contains(e.relatedTarget)) fadeOutCalmly();
    });
    window.addEventListener('ebp:routechange', hideImmediately);
    window.addEventListener('popstate', hideImmediately);
  }

  function initInteractiveBento() {
    // 1. Interactive Dual-Theme Apple-Maps Sanctuary Pins & Zoom
    document.querySelectorAll('[data-ebp-map]').forEach(stage => {
      const pins = [...stage.querySelectorAll('.map-pin-btn')];
      const nameEl = stage.querySelector('[data-map-name]');
      const subEl = stage.querySelector('[data-map-sub]');
      const goEl = stage.querySelector('[data-map-go]');
      const zoomIn = stage.querySelector('[data-map-zoom="in"]');
      const zoomOut = stage.querySelector('[data-map-zoom="out"]');

      const selectPin = pin => {
        pins.forEach(p => {
          const on = p === pin;
          p.classList.toggle('is-active', on);
          p.setAttribute('aria-pressed', String(on));
        });
        if (nameEl) nameEl.textContent = pin.dataset.city || 'Riverbank';
        if (subEl) subEl.textContent = pin.dataset.meta || '';
        if (goEl && pin.dataset.href) goEl.href = pin.dataset.href;
      };
      pins.forEach(p => {
        p.addEventListener('click', () => selectPin(p));
        p.addEventListener('mouseenter', () => selectPin(p));
      });
      if (zoomIn) zoomIn.addEventListener('click', () => stage.classList.add('is-zoomed'));
      if (zoomOut) zoomOut.addEventListener('click', () => stage.classList.remove('is-zoomed'));
    });

    // 2. Interactive Dark-Mode-Native Verse of the Day Widget
    const verseBox = document.getElementById('ebp-verse-widget');
    if (verseBox) {
      const verses = [
        { ref: 'Isaías 40:31', ver: 'RVR09', text: 'Mas los que esperan á Jehová tendrán nuevas fuerzas; levantarán las alas como águilas, correrán, y no se cansarán; caminarán, y no se fatigarán.' },
        { ref: 'Salmos 23:1–2', ver: 'RVR09', text: 'Jehová es mi pastor; nada me faltará. En lugares de delicados pastos me hará yacer: junto á aguas de reposo me pastoreará.' },
        { ref: 'Salmos 133:1', ver: 'RVR09', text: '¡Mirad cuán bueno y cuán delicioso es habitar los hermanos igualmente en uno!' },
      ];
      let idx = 0;
      let liked = false;
      let likeCount = 24;
      const refEl = verseBox.querySelector('[data-verse-ref]');
      const txtEl = verseBox.querySelector('[data-verse-text]');
      const likeBtn = verseBox.querySelector('[data-verse-like]');
      const likeNum = verseBox.querySelector('[data-verse-likes]');
      const copyBtn = verseBox.querySelector('[data-verse-copy]');

      const renderVerse = () => {
        const v = verses[idx];
        if (refEl) refEl.textContent = `${v.ref} · ${v.ver}`;
        if (txtEl) txtEl.textContent = `“${v.text}”`;
      };
      verseBox.querySelector('[data-verse-prev]')?.addEventListener('click', () => {
        idx = (idx - 1 + verses.length) % verses.length;
        renderVerse();
      });
      verseBox.querySelector('[data-verse-next]')?.addEventListener('click', () => {
        idx = (idx + 1) % verses.length;
        renderVerse();
      });
      likeBtn?.addEventListener('click', () => {
        liked = !liked;
        likeCount += liked ? 1 : -1;
        likeBtn.classList.toggle('is-liked', liked);
        likeBtn.setAttribute('aria-pressed', String(liked));
        if (likeNum) likeNum.textContent = String(likeCount);
      });
      copyBtn?.addEventListener('click', () => {
        const v = verses[idx];
        const str = `${v.ref} (${v.ver}) — “${v.text}”`;
        navigator.clipboard?.writeText(str).catch(() => {});
        const lbl = copyBtn.querySelector('span');
        if (lbl) {
          lbl.textContent = '¡Copiado!';
          setTimeout(() => { lbl.textContent = 'Copiar'; }, 1500);
        }
      });
      renderVerse();
    }
  }

  function initCarousel(vpId, prevId, nextId, dotsId) {
    const vp = document.getElementById(vpId);
    if (!vp) return;
    const prev = document.getElementById(prevId);
    const next = document.getElementById(nextId);
    const dotsWrap = document.getElementById(dotsId);
    const slides = [...vp.querySelectorAll('.car-slide')];
    const dots = dotsWrap ? [...dotsWrap.querySelectorAll('.car-dot')] : [];

    const activeIdx = () => {
      const c = vp.scrollLeft + vp.clientWidth / 2;
      let best = 0, dist = Infinity;
      slides.forEach((s, i) => {
        const d = Math.abs((s.offsetLeft + s.offsetWidth / 2) - c);
        if (d < dist) { dist = d; best = i; }
      });
      return best;
    };

    const sync = () => {
      const idx = activeIdx();
      dots.forEach((d, i) => {
        const on = i === idx;
        d.classList.toggle('is-active', on);
        d.setAttribute('aria-current', on ? 'true' : 'false');
      });
      if (prev) prev.disabled = vp.scrollLeft <= 12;
      if (next) next.disabled = vp.scrollLeft + vp.clientWidth >= vp.scrollWidth - 12;
    };

    const goTo = i => {
      const clamped = Math.max(0, Math.min(slides.length - 1, i));
      const slide = slides[clamped];
      if (!slide) return;
      const target = slide.offsetLeft - (vp.clientWidth - slide.offsetWidth) / 2;
      vp.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
    };

    if (prev) prev.addEventListener('click', () => goTo(activeIdx() - 1));
    if (next) next.addEventListener('click', () => goTo(activeIdx() + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => goTo(i)));
    let raf = 0;
    vp.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); }, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    sync();
  }

  function initUnifiedHimnosIndex() {
    // Wire unified 'Índice (A-Z)' tab inside .catalog-tabs cleanly with History API routing
    const idxTab = document.getElementById('tab-indice-unified');
    const himnosNav = document.querySelector('.cwb-nav a[data-page="himnos"]');
    if (!idxTab) return;

    const isIndexRoute = () =>
      (location.pathname || '').replace(/\/+$/, '').toLowerCase() === '/indice' ||
      location.hash.toLowerCase().startsWith('#indice');

    const syncIndexTab = () => {
      const inIndex = isIndexRoute();
      idxTab.setAttribute('aria-pressed', String(inIndex));
      if (inIndex) {
        document.querySelectorAll('.catalog-tabs [data-collection]').forEach(b => b.setAttribute('aria-pressed', 'false'));
        if (himnosNav) himnosNav.classList.add('active');
      }
    };

    idxTab.addEventListener('click', () => {
      if (!isIndexRoute()) {
        if (window.EBPNav?.go) window.EBPNav.go('/indice');
        else location.href = '/indice';
      }
      syncIndexTab();
    });
    document.querySelectorAll('.catalog-tabs [data-collection]').forEach(b => {
      b.addEventListener('click', () => {
        if (isIndexRoute()) {
          if (window.EBPNav?.go) window.EBPNav.go('/himnos');
          else location.href = '/himnos';
          setTimeout(() => b.click(), 20);
        }
      });
    });
    window.addEventListener('ebp:routechange', () => setTimeout(syncIndexTab, 15));
    window.addEventListener('popstate', () => setTimeout(syncIndexTab, 25));
    window.addEventListener('hashchange', () => setTimeout(syncIndexTab, 25));
    syncIndexTab();
  }

  function init() {
    // 0. Brand wordmark hover tint overlay (Light: #171211 -> #6E1619 burgundy; Dark: #FCF9F2 -> #C8BFB2 warm stone grey)
    document.querySelectorAll('.cwb-brand, .reader-brand').forEach(brand => {
      if (brand.querySelector('.cwb-brand-hover')) return;
      [
        ['logo-light', '/images/branding/ebp-wordmark-hover-light.svg?v=20261204-v20'],
        ['logo-dark', '/images/branding/ebp-wordmark-hover-dark.svg?v=20261204-v20'],
      ].forEach(([cls, src]) => {
        const im = document.createElement('img');
        im.className = `cwb-brand-svg cwb-brand-hover ${cls}`;
        im.src = src;
        im.alt = '';
        im.setAttribute('aria-hidden', 'true');
        brand.appendChild(im);
      });
    });

    // 1. Transparent -> Frosted Pill Scroll Morph (instant & reliable on EVERY page, ES & EN)
    const pill = document.querySelector('.website-header.cwb-pill');
    const libraryEl = document.getElementById('library');
    if (pill) {
      const updatePill = () => {
        const inLibrary = libraryEl && !libraryEl.hidden;
        if (inLibrary) { pill.classList.add('is-scrolled'); return; }
        pill.classList.toggle('is-scrolled', window.scrollY > 16);
      };
      updatePill();
      window.addEventListener('scroll', updatePill, { passive: true });
      window.addEventListener('resize', updatePill, { passive: true });
      window.addEventListener('ebp:routechange', () => setTimeout(updatePill, 15));
      window.addEventListener('popstate', () => setTimeout(updatePill, 25));
      window.addEventListener('hashchange', () => setTimeout(updatePill, 25));
    }

    // 2. Interactive 3-Way Theme Pill (Sliding spring thumb + hover tooltips + drag scrub + keyboard nav)
    const themePills = [...document.querySelectorAll('.theme-seg-pill')];
    themePills.forEach(pillEl => {
      if (!pillEl.querySelector('.theme-seg-thumb')) {
        const thumb = document.createElement('span');
        thumb.className = 'theme-seg-thumb is-no-anim';
        thumb.setAttribute('aria-hidden', 'true');
        pillEl.prepend(thumb);
      }
      pillEl.classList.add('has-thumb');
      if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => syncThemeThumbs(false)).observe(pillEl);
      }
      const btns = [...pillEl.querySelectorAll('.theme-seg-btn')];
      let dragStart = null;
      const pickAtX = clientX => {
        let best = btns[0], bestDist = Infinity;
        for (const b of btns) {
          const r = b.getBoundingClientRect();
          const d = Math.abs((r.left + r.width / 2) - clientX);
          if (d < bestDist) { bestDist = d; best = b; }
        }
        const val = best?.getAttribute('data-theme-value');
        if (val && best.getAttribute('data-state') !== 'active') applyThemePref(val, true);
      };
      pillEl.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        dragStart = { id: e.pointerId, x: e.clientX, moved: false };
      });
      pillEl.addEventListener('pointermove', e => {
        if (!dragStart || e.pointerId !== dragStart.id) return;
        if (!dragStart.moved && Math.abs(e.clientX - dragStart.x) > 4) {
          dragStart.moved = true;
          try { pillEl.setPointerCapture(e.pointerId); } catch {}
        }
        if (dragStart.moved) pickAtX(e.clientX);
      });
      const stopScrub = () => { dragStart = null; };
      pillEl.addEventListener('pointerup', stopScrub);
      pillEl.addEventListener('pointercancel', stopScrub);
      pillEl.addEventListener('lostpointercapture', stopScrub);
      pillEl.addEventListener('keydown', e => {
        const idx = btns.indexOf(document.activeElement);
        if (idx < 0) return;
        let nextIdx = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % btns.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + btns.length) % btns.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = btns.length - 1;
        if (nextIdx >= 0) {
          e.preventDefault();
          const target = btns[nextIdx];
          target.focus();
          applyThemePref(target.getAttribute('data-theme-value') || 'light', true);
        }
      });
    });

    let saved = 'light';
    try {
      const raw = localStorage.getItem(THEME_KEY);
      if (raw === 'dark' || raw === 'system' || raw === 'light') saved = raw;
    } catch {}
    syncThemePillLabels();
    applyThemePref(saved, false);
    requestAnimationFrame(() => syncThemeThumbs(false));
    window.addEventListener('resize', () => syncThemeThumbs(false), { passive: true });
    document.querySelectorAll('.theme-seg-btn').forEach(btn => {
      btn.addEventListener('click', () => applyThemePref(btn.getAttribute('data-theme-value') || 'light', true));
    });
    if (mqDark) {
      mqDark.addEventListener('change', () => {
        let cur = 'light';
        try { cur = localStorage.getItem(THEME_KEY) || 'light'; } catch {}
        if (cur === 'system') applyThemePref('system', true);
      });
    }

    // Keep 3-way theme pill & html.dark synced if library.js toggles dark mode from inside #reader
    new MutationObserver(() => {
      const darkNow = document.body.classList.contains('dark');
      document.documentElement.classList.toggle('dark', darkNow);
      let cur = 'light';
      try { cur = localStorage.getItem(THEME_KEY) || 'light'; } catch {}
      const expected = cur === 'dark' || (cur === 'system' && !!mqDark?.matches);
      if (darkNow !== expected) {
        const nextMode = darkNow ? 'dark' : 'light';
        try { localStorage.setItem(THEME_KEY, nextMode); } catch {}
        document.documentElement.style.colorScheme = nextMode;
        document.querySelectorAll('.theme-seg-btn').forEach(btn => {
          const on = btn.getAttribute('data-theme-value') === nextMode;
          btn.setAttribute('data-state', on ? 'active' : 'inactive');
          btn.setAttribute('aria-pressed', String(on));
        });
        syncThemeThumbs(true);
      }
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    // 3. Sliding Magnetic Pill Hover
    initMagneticNavPill();

    // 4. Mobile Vaul Bottom-Sheet Drawer
    const openBtn = document.getElementById('cwb-menu-open');
    const closeBtn = document.getElementById('cwb-menu-close');
    const backdrop = document.getElementById('cwb-backdrop');
    const drawer = document.getElementById('cwb-drawer');
    const setDrawer = open => {
      if (!drawer || !backdrop) return;
      drawer.classList.toggle('is-open', open);
      backdrop.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      drawer.inert = !open;
      if (openBtn) openBtn.setAttribute('aria-expanded', String(open));
      if (!open) closeLangPopover(false);
      document.body.style.overflow = open ? 'hidden' : '';
    };
    if (drawer && !drawer.classList.contains('is-open')) drawer.inert = true;
    if (openBtn) openBtn.addEventListener('click', () => setDrawer(true));
    if (closeBtn) closeBtn.addEventListener('click', () => setDrawer(false));
    if (backdrop) backdrop.addEventListener('click', () => setDrawer(false));
    if (drawer) {
      drawer.addEventListener('click', e => {
        if (e.target instanceof Element && e.target.closest('a, [data-drawer-close]')) setDrawer(false);
      });
    }
    // 4b. Global Top-Navbar Language Picker Popover + OS-Aware Search Keycaps (Ctrl K / ⌘ K)
    applyOsSearchKeycaps();
    const bindLangTrigger = btn => {
      if (!btn || btn.dataset.ebpLangBound) return;
      btn.dataset.ebpLangBound = '1';
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', e => {
        e.stopPropagation();
        toggleLangPopover(btn);
      });
    };
    bindLangTrigger(document.getElementById('lang-toggle'));
    bindLangTrigger(document.getElementById('cwb-drawer-lang'));
    document.addEventListener('pointerdown', e => {
      if (!langPopoverEl || langPopoverEl.hidden) return;
      if (e.target instanceof Element && (langPopoverEl.contains(e.target) || langPopoverAnchor?.contains(e.target))) return;
      closeLangPopover(false);
    });
    window.addEventListener('resize', () => {
      if (langPopoverEl && !langPopoverEl.hidden && langPopoverAnchor) positionLangPopover(langPopoverAnchor);
    }, { passive: true });
    applySharedLang(currentSharedLang, true);

    // Smart top-nav search click on /churches/: focus church directory search directly
    document.querySelectorAll('.cwb-search-btn').forEach(btn => {
      if (btn.id === 'mobile-search-btn') return;
      btn.addEventListener('click', e => {
        if (document.getElementById('ch-search')) {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('ebp:churches-focus-search'));
        }
      });
    });

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && langPopoverEl && !langPopoverEl.hidden) { closeLangPopover(true); return; }
      if (e.key === 'Escape' && drawer?.classList.contains('is-open')) setDrawer(false);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (document.getElementById('ch-search')) {
          window.dispatchEvent(new CustomEvent('ebp:churches-focus-search'));
          return;
        }
        const searchBtn = document.getElementById('mobile-search-btn');
        if (searchBtn) searchBtn.click();
        else location.href = '/himnos';
      }
    });

    // 5. Dual Carousels, Unified Himnos+Índice tab & Interactive Bento (Map + Daily Verse)
    initCarousel('iphone-carousel', 'iphone-prev', 'iphone-next', 'iphone-dots');
    initCarousel('ipad-carousel', 'ipad-prev', 'ipad-next', 'ipad-dots');
    initUnifiedHimnosIndex();
    initInteractiveBento();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();


(() => {
  'use strict';

  const API_BASE = 'https://ebp-himnario-sync.himnario.workers.dev';
  const QR_KEY = 'ebp_qr_dismissed_v1';

  const churchDisplayName = (name, city) => {
    const clean = String(name || '').trim();
    const stripped = clean
      .replace(/^(?:IDDV|I\.D\.D\.V\.?|Iglesia del Dios Vivo(?:,? Columna y Apoyo de la Verdad)?)\s*(?:El Buen Pastor)?\s*[-–—·:,]?\s*/i, '')
      .replace(/^El Buen Pastor\s*[-–—·:,]?\s*/i, '')
      .trim();
    return stripped || String(city || '').trim() || clean;
  };

  const servantDisplayName = raw => {
    const clean = String(raw || '').trim();
    if (!clean) return '';
    const bare = clean.replace(/^(?:S\.?D\.?D\.?\s*)?(?:Hno\.?|Hermano|Pastor)\s+/i, '').trim();
    return bare ? 'SDD Hno ' + bare : clean;
  };

  const parseSchedule = text => {
    const raw = String(text || '').trim();
    if (!raw) return [];
    return raw.split(/\s*[·•\n;]\s*/).map(seg => {
      const s = seg.trim();
      if (!s) return null;
      const noteM = s.match(/\(([^)]+)\)\s*$/);
      const note = noteM ? noteM[1].trim() : '';
      const main = noteM ? s.slice(0, noteM.index).trim() : s;
      const idx = main.search(/\d/);
      return idx <= 0 ? { day: main, time: '', note } : { day: main.slice(0, idx).trim(), time: main.slice(idx).trim(), note };
    }).filter(Boolean);
  };

  const directionsUrl = c => {
    const isApple = /iPad|iPhone|iPod|Macintosh/i.test(navigator.userAgent || '');
    const q = encodeURIComponent([c.address, c.city, c.state, c.country].filter(Boolean).join(', '));
    return isApple
      ? `https://maps.apple.com/?daddr=${encodeURIComponent(c.lat + ',' + c.lng)}&q=${q}`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.lat + ',' + c.lng)}`;
  };

  const SATELLITE_STYLE = {
    version: 8,
    sources: {
      'esri-imagery': {
        type: 'raster',
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
        tileSize: 256,
        attribution: 'Imagery &copy; Esri',
        maxzoom: 18,
      },
      'esri-labels': {
        type: 'raster',
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'],
        tileSize: 256,
        maxzoom: 18,
      },
    },
    layers: [
      { id: 'esri-imagery', type: 'raster', source: 'esri-imagery' },
      { id: 'esri-labels', type: 'raster', source: 'esri-labels', paint: { 'raster-opacity': 0.92 } },
    ],
  };

  // 100% Free Open-Source OpenFreeMap Vector Styles (No API Key, No Watermark, Crisp Radar/Apple Maps Look!)
  const MAP_STYLES = {
    standard: { style: 'https://tiles.openfreemap.org/styles/liberty', pitch: 0, darkChrome: false },
    night3d:  { style: 'https://tiles.openfreemap.org/styles/fiord',   pitch: 42, darkChrome: true },
    satellite:{ style: SATELLITE_STYLE,                                pitch: 18, darkChrome: true },
  };

  function initFloatingQr() {
    const card = document.getElementById('ebp-qr-float');
    const closeBtn = document.getElementById('ebp-qr-close');
    if (!card) return;
    let dismissed = false;
    try { dismissed = localStorage.getItem(QR_KEY) === '1'; } catch {}
    if (dismissed) card.classList.add('is-dismissed');
    closeBtn?.addEventListener('click', () => {
      card.classList.add('is-dismissed');
      try { localStorage.setItem(QR_KEY, '1'); } catch {}
    });
  }

  function createMapController(box, opts) {
    const canvas = box.querySelector('.ios-map-canvas');
    if (!canvas || typeof window.maplibregl === 'undefined') return null;

    let currentLayerKey = document.body.classList.contains('dark') ? 'night3d' : 'standard';
    let userPickedSatellite = false;
    const initialCfg = MAP_STYLES[currentLayerKey];

    const map = new window.maplibregl.Map({
      container: canvas,
      style: initialCfg.style,
      center: opts.center || [-120.95, 37.72], // [lng, lat]
      zoom: opts.zoom || 9.2,
      pitch: initialCfg.pitch,
      bearing: 0,
      scrollZoom: !!opts.scrollZoom,
      attributionControl: { compact: false },
    });

    const markersById = new Map();
    const pop = box.querySelector('.ios-layers-popover');
    const toggleBtn = box.querySelector('[data-layers-toggle]');
    const closeBtn = box.querySelector('[data-layers-close]');
    const tilesBtns = [...box.querySelectorAll('[data-layer-pick]')];

    const syncChrome = key => {
      const cfg = MAP_STYLES[key] || MAP_STYLES.standard;
      box.classList.toggle('is-dark-chrome', !!cfg.darkChrome);
      tilesBtns.forEach(b => b.classList.toggle('is-selected', b.dataset.layerPick === key));
    };
    syncChrome(currentLayerKey);

    const setLayer = (key, explicit) => {
      const cfg = MAP_STYLES[key] || MAP_STYLES.standard;
      if (explicit) userPickedSatellite = key === 'satellite';
      if (key === currentLayerKey && !explicit) return;
      currentLayerKey = key;
      map.setStyle(cfg.style);
      map.easeTo({ pitch: cfg.pitch, duration: 550 });
      syncChrome(key);
    };

    // Sync Light <-> Estándar (liberty) and Dark <-> Noche 3D (fiord) automatically unless Satélite was chosen
    new MutationObserver(() => {
      if (userPickedSatellite) return;
      const want = document.body.classList.contains('dark') ? 'night3d' : 'standard';
      if (want !== currentLayerKey) setLayer(want, false);
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    toggleBtn?.addEventListener('click', () => { if (pop) pop.hidden = !pop.hidden; });
    closeBtn?.addEventListener('click', () => { if (pop) pop.hidden = true; });
    tilesBtns.forEach(b => b.addEventListener('click', () => setLayer(b.dataset.layerPick, true)));
    box.querySelector('[data-map-zoom="in"]')?.addEventListener('click', () => map.zoomIn({ duration: 260 }));
    box.querySelector('[data-map-zoom="out"]')?.addEventListener('click', () => map.zoomOut({ duration: 260 }));
    box.querySelector('[data-map-locate]')?.addEventListener('click', () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(pos => {
        map.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 11.5, duration: 900 });
      }, () => {}, { enableHighAccuracy: false, timeout: 6000 });
    });

    const makePinEl = (c, selected) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ebp-pin-marker' + (selected ? ' is-selected' : '');
      btn.setAttribute('aria-label', churchDisplayName(c.name, c.city));
      const img = document.createElement('img');
      img.src = `/images/map/${selected ? 'church-pin-selected@3x.png' : 'church-pin@3x.png'}`;
      img.alt = '';
      btn.appendChild(img);
      return btn;
    };

    const renderChurches = (list, selectedId, onSelect) => {
      markersById.forEach(entry => entry.marker.remove());
      markersById.clear();
      const valid = list.filter(c => Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng)));
      valid.forEach(c => {
        const isSel = c.id === selectedId;
        const elBtn = makePinEl(c, isSel);
        elBtn.addEventListener('click', e => { e.stopPropagation(); onSelect?.(c); });
        const marker = new window.maplibregl.Marker({ element: elBtn, anchor: 'bottom' })
          .setLngLat([Number(c.lng), Number(c.lat)])
          .addTo(map);
        markersById.set(c.id, { marker, el: elBtn });
      });
      if (valid.length && !selectedId && !opts.keepCenter) {
        const bounds = new window.maplibregl.LngLatBounds();
        valid.forEach(c => bounds.extend([Number(c.lng), Number(c.lat)]));
        map.fitBounds(bounds, { padding: 64, maxZoom: 12.5, duration: 600 });
      }
    };

    const focusChurch = c => {
      if (!c) return;
      markersById.forEach(({ el }, id) => {
        const sel = id === c.id;
        el.classList.toggle('is-selected', sel);
        const im = el.querySelector('img');
        if (im) im.src = `/images/map/${sel ? 'church-pin-selected@3x.png' : 'church-pin@3x.png'}`;
      });
      if (Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))) {
        map.flyTo({ center: [Number(c.lng), Number(c.lat)], zoom: 13.5, duration: 750 });
      }
    };

    return { map, renderChurches, focusChurch, setLayer };
  }

  // Native Apple MapKit JS v5 Token Resolver & Script Readiness Loader
  // Fetches short-lived ES256 JWT from Cloudflare Worker (or local preview endpoint on 127.0.0.1);
  // falls back seamlessly to MapLibre GL JS + OpenFreeMap if no token is available.
  let mapKitReadyResolve = null;
  const mapKitReadyPromise = new Promise(resolve => {
    mapKitReadyResolve = resolve;
    if (typeof window !== 'undefined' && typeof window.mapkit !== 'undefined') resolve(window.mapkit);
  });
  if (typeof window !== 'undefined') {
    window.ebpOnMapKitReady = () => { if (mapKitReadyResolve) mapKitReadyResolve(window.mapkit); };
  }

  function ensureMapKitScriptLoaded() {
    if (typeof window === 'undefined' || typeof window.mapkit !== 'undefined') return;
    if (document.querySelector('script[src*="mapkit.core.js"]')) return;
    const s = document.createElement('script');
    s.src = 'https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.core.js';
    s.crossOrigin = 'anonymous';
    s.async = true;
    s.dataset.callback = 'ebpOnMapKitReady';
    s.dataset.libraries = 'full-map,annotations,services';
    document.head.appendChild(s);
  }

  let mapLibreLoadPromise = null;
  function ensureMapLibreLoaded() {
    if (typeof window !== 'undefined' && typeof window.maplibregl !== 'undefined') {
      return Promise.resolve(window.maplibregl);
    }
    if (mapLibreLoadPromise) return mapLibreLoadPromise;
    mapLibreLoadPromise = new Promise(resolve => {
      if (!document.querySelector('link[href*="maplibre-gl.css"]')) {
        const l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = 'https://unpkg.com/maplibre-gl@5.1.0/dist/maplibre-gl.css';
        document.head.appendChild(l);
      }
      const existing = document.querySelector('script[src*="maplibre-gl.js"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.maplibregl || null), { once: true });
        existing.addEventListener('error', () => resolve(null), { once: true });
        setTimeout(() => resolve(window.maplibregl || null), 4500);
        return;
      }
      const s = document.createElement('script');
      s.src = 'https://unpkg.com/maplibre-gl@5.1.0/dist/maplibre-gl.js';
      s.async = true;
      s.onload = () => resolve(window.maplibregl || null);
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
    });
    return mapLibreLoadPromise;
  }

  function waitForMapKit(timeoutMs = 5000) {
    if (typeof window !== 'undefined' && typeof window.mapkit !== 'undefined') return Promise.resolve(window.mapkit);
    ensureMapKitScriptLoaded();
    return Promise.race([
      mapKitReadyPromise,
      new Promise(resolve => setTimeout(() => resolve(typeof window !== 'undefined' ? window.mapkit : null), timeoutMs)),
    ]);
  }

  async function fetchFreshMapKitToken() {
    try {
      const localTok = localStorage.getItem('ebp_mapkit_preview_token');
      if (localTok && localTok.split('.').length === 3) return localTok;
    } catch {}
    try {
      const res = await fetch(API_BASE + '/mapkit/token', { mode: 'cors' });
      if (!res.ok) return null;
      const data = await res.json();
      return (data && typeof data.token === 'string' && data.token.split('.').length === 3) ? data.token : null;
    } catch {
      return null;
    }
  }

  let mapKitTokenPromise = null;
  function resolveMapKitToken() {
    if (!mapKitTokenPromise) mapKitTokenPromise = fetchFreshMapKitToken();
    return mapKitTokenPromise;
  }

  let mapKitInitPromise = null;
  function ensureMapKitInitialized(mk, initialToken) {
    if (mapKitInitPromise) return mapKitInitPromise;
    mapKitInitPromise = (async () => {
      let consumedInitial = false;
      mk.init({
        authorizationCallback: async done => {
          if (!consumedInitial && initialToken) {
            consumedInitial = true;
            done(initialToken);
            return;
          }
          const fresh = await fetchFreshMapKitToken();
          if (fresh) done(fresh);
        },
        language: document.documentElement.lang === 'en' ? 'en-US' : 'es-MX',
      });
      if (typeof mk.importLibrary === 'function') {
        await Promise.all([
          mk.importLibrary('map').catch(() => {}),
          mk.importLibrary('annotations').catch(() => {}),
        ]);
      }
      return mk;
    })();
    return mapKitInitPromise;
  }

  async function createAppleMapKitController(box, opts, token) {
    const canvas = box.querySelector('.ios-map-canvas');
    const mk = await waitForMapKit(5000);
    if (!canvas || !mk || !token) return null;
    try {
      await ensureMapKitInitialized(mk, token);
      if (typeof mk.Map !== 'function') return null;
    } catch {
      return null;
    }

    const MAP_TYPES = mk.Map.MapTypes || mk.MapType || { Standard: 'standard', Hybrid: 'hybrid' };
    const COLOR_SCHEMES = mk.Map.ColorSchemes || mk.ColorScheme || { Light: 'light', Dark: 'dark' };
    const VIS = mk.FeatureVisibility || { Hidden: 'hidden', Adaptive: 'adaptive' };

    let currentLayerKey = document.body.classList.contains('dark') ? 'night3d' : 'standard';
    let userPickedSatellite = false;
    const [lng0, lat0] = opts.center || [-120.95, 37.72];

    const calcPadding = () => {
      if (opts.sidebarInset && window.innerWidth > 960) return new mk.Padding(16, 16, 16, 416);
      if (opts.bottomInset) return new mk.Padding(12, 12, opts.bottomInset, 12);
      return new mk.Padding(12, 12, 12, 12);
    };

    const map = new mk.Map(canvas, {
      center: new mk.Coordinate(lat0, lng0),
      region: new mk.CoordinateRegion(new mk.Coordinate(lat0, lng0), new mk.CoordinateSpan(0.45, 0.45)),
      padding: calcPadding(),
      mapType: MAP_TYPES.Standard,
      colorScheme: currentLayerKey === 'night3d' ? COLOR_SCHEMES.Dark : COLOR_SCHEMES.Light,
      showsCompass: VIS.Hidden,
      showsMapTypeControl: false,
      showsZoomControl: false,
      showsScale: VIS.Hidden,
      showsPointsOfInterest: true,
      isScrollEnabled: true,
      isZoomEnabled: !!opts.scrollZoom,
    });
    if (opts.sidebarInset) window.addEventListener('resize', () => { map.padding = calcPadding(); }, { passive: true });
    box.dataset.mapEngine = 'apple-mapkit';

    const pop = box.querySelector('.ios-layers-popover');
    const toggleBtn = box.querySelector('[data-layers-toggle]');
    const closeBtn = box.querySelector('[data-layers-close]');
    const tilesBtns = [...box.querySelectorAll('[data-layer-pick]')];
    const annotationsById = new Map();

    const applyLayer = (key, explicit) => {
      if (explicit) userPickedSatellite = key === 'satellite';
      currentLayerKey = key;
      if (key === 'satellite') {
        map.mapType = MAP_TYPES.Hybrid;
      } else {
        map.mapType = MAP_TYPES.Standard;
        map.colorScheme = key === 'night3d' ? COLOR_SCHEMES.Dark : COLOR_SCHEMES.Light;
      }
      box.classList.toggle('is-dark-chrome', key !== 'standard');
      tilesBtns.forEach(b => b.classList.toggle('is-selected', b.dataset.layerPick === key));
    };
    applyLayer(currentLayerKey, false);

    new MutationObserver(() => {
      if (userPickedSatellite) return;
      const want = document.body.classList.contains('dark') ? 'night3d' : 'standard';
      if (want !== currentLayerKey) applyLayer(want, false);
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    toggleBtn?.addEventListener('click', () => { if (pop) pop.hidden = !pop.hidden; });
    closeBtn?.addEventListener('click', () => { if (pop) pop.hidden = true; });
    tilesBtns.forEach(b => b.addEventListener('click', () => applyLayer(b.dataset.layerPick, true)));
    box.querySelector('[data-map-zoom="in"]')?.addEventListener('click', () => {
      const r = map.region;
      map.setRegionAnimated(new mk.CoordinateRegion(r.center, new mk.CoordinateSpan(r.span.latitudeDelta * 0.55, r.span.longitudeDelta * 0.55)), true);
    });
    box.querySelector('[data-map-zoom="out"]')?.addEventListener('click', () => {
      const r = map.region;
      map.setRegionAnimated(new mk.CoordinateRegion(r.center, new mk.CoordinateSpan(Math.min(120, r.span.latitudeDelta * 1.8), Math.min(180, r.span.longitudeDelta * 1.8))), true);
    });
    box.querySelector('[data-map-locate]')?.addEventListener('click', () => {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(pos => {
        map.setRegionAnimated(new mk.CoordinateRegion(new mk.Coordinate(pos.coords.latitude, pos.coords.longitude), new mk.CoordinateSpan(0.18, 0.18)), true);
      }, () => {}, { enableHighAccuracy: false, timeout: 6000 });
    });

    const renderChurches = (list, selectedId, onSelect) => {
      map.removeAnnotations([...annotationsById.values()].map(x => x.ann));
      annotationsById.clear();
      const valid = list.filter(c => Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng)));
      const anns = valid.map(c => {
        const isSel = c.id === selectedId;
        const ann = new mk.Annotation(new mk.Coordinate(Number(c.lat), Number(c.lng)), () => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ebp-pin-marker' + (isSel ? ' is-selected' : '');
          btn.setAttribute('aria-label', churchDisplayName(c.name, c.city));
          const im = document.createElement('img');
          im.src = `/images/map/${isSel ? 'church-pin-selected@3x.png' : 'church-pin@3x.png'}`;
          im.alt = '';
          btn.appendChild(im);
          btn.addEventListener('click', e => { e.stopPropagation(); onSelect?.(c); });
          return btn;
        }, { anchorOffset: new DOMPoint(0, -17) });
        annotationsById.set(c.id, { ann, church: c });
        return ann;
      });
      if (anns.length) {
        map.addAnnotations(anns);
        if (!selectedId && !opts.keepCenter) {
          const pad = opts.sidebarInset && window.innerWidth > 960
            ? new mk.Padding(64, 64, 64, 444)
            : new mk.Padding(48, 48, opts.bottomInset ? opts.bottomInset + 24 : 48, 48);
          map.showItems(anns, { animate: true, padding: pad });
        }
      }
    };

    const focusChurch = c => {
      if (!c) return;
      if (Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))) {
        map.setRegionAnimated(new mk.CoordinateRegion(new mk.Coordinate(Number(c.lat), Number(c.lng)), new mk.CoordinateSpan(0.018, 0.018)), true);
      }
    };

    return {
      map: { jumpTo: ({ center }) => map.setCenterAnimated(new mk.Coordinate(center[1], center[0]), false) },
      renderChurches,
      focusChurch,
      setLayer: applyLayer,
    };
  }

  async function createBestMapController(box, opts) {
    const [token, mk] = await Promise.all([resolveMapKitToken(), waitForMapKit(4500)]);
    if (token && mk) {
      const mkCtrl = await createAppleMapKitController(box, opts, token);
      if (mkCtrl) return mkCtrl;
    }
    await ensureMapLibreLoaded();
    return createMapController(box, opts);
  }

  async function initHomeMapCard() {
    const box = document.getElementById('home-ios-map');
    if (!box) return;
    const ctrl = await createBestMapController(box, { center: [-120.94, 37.73], zoom: 9.5, scrollZoom: false, bottomInset: 78 });
    if (!ctrl) return;
    const titleEl = box.querySelector('[data-home-map-title]');
    const subEl = box.querySelector('[data-home-map-sub]');
    const linkEl = box.querySelector('[data-home-map-link]');

    fetch(API_BASE + '/churches', { mode: 'cors' })
      .then(r => { if (!r.ok) throw new Error('err'); return r.json(); })
      .then(d => {
        const list = Array.isArray(d?.churches) ? d.churches : [];
        if (!list.length) return;
        const select = c => {
          ctrl.focusChurch(c);
          if (titleEl) titleEl.textContent = churchDisplayName(c.name, c.city);
          if (subEl) subEl.textContent = [c.city, c.state, c.country].filter(Boolean).join(', ');
          if (linkEl) linkEl.href = `/churches/?id=${encodeURIComponent(c.id)}`;
        };
        ctrl.renderChurches(list, list[0].id, select);
        if (titleEl) titleEl.textContent = `${list.length} iglesias verificadas`;
        if (subEl) subEl.textContent = 'Toca un pin para ver dirección y horarios';
      })
      .catch(() => {
        if (titleEl) titleEl.textContent = 'Mapa verificado · EBP';
        if (subEl) subEl.textContent = 'Congregaciones sincronizadas en vivo en himnarioebp.com';
      });
  }

  async function initChurchesDirectoryPage() {
    const box = document.getElementById('ch-ios-map');
    if (!box || box.dataset.churchesPro === '1') return;
    const ctrl = await createBestMapController(box, { center: [-120.94, 37.73], zoom: 9.2, scrollZoom: true, sidebarInset: true });
    let churches = [];
    const _chPathMatch = (location.pathname || '').match(/^\/churches\/([^\/]+)\/?$/i);
    let selectedId = (new URLSearchParams(location.search).get('id') || (_chPathMatch ? decodeURIComponent(_chPathMatch[1]) : '')).trim();
    if (selectedId) {
      const _sb = document.getElementById('smart-banner-meta');
      if (_sb) _sb.setAttribute('content', 'app-id=6794435414, app-argument=el-buen-pastor-himnario://churches?id=' + encodeURIComponent(selectedId));
    }
    let selectedCountry = 'ALL';
    let query = '';
    let loaded = false;
    let loadErr = false;

    const sheetHead = document.querySelector('.ch-sheet-head');
    const listWrap = document.getElementById('ch-list-pane');
    const detailWrap = document.getElementById('ch-detail-pane');
    const chipsEl = document.getElementById('ch-chips');
    const searchEl = document.getElementById('ch-search');
    const countEl = document.getElementById('ch-count');

    const el = (tag, cls, txt) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (txt !== undefined && txt !== null) n.textContent = String(txt);
      return n;
    };

    function renderDetail(c) {
      if (!detailWrap || !listWrap) return;
      if (sheetHead) sheetHead.hidden = true;
      listWrap.hidden = true;
      detailWrap.hidden = false;
      detailWrap.scrollTop = 0;
      detailWrap.innerHTML = '';

      const back = el('button', 'ch-detail-back', '← Todas las iglesias');
      back.type = 'button';
      back.addEventListener('click', () => {
        selectedId = '';
        detailWrap.hidden = true;
        listWrap.hidden = false;
        if (sheetHead) sheetHead.hidden = false;
        renderList();
      });
      detailWrap.appendChild(back);

      const photos = Array.isArray(c.photoUrls) ? c.photoUrls.filter(Boolean) : [];
      if (photos.length) {
        const strip = el('div', 'ch-detail-photos');
        photos.forEach(src => {
          const im = document.createElement('img');
          im.src = src; im.alt = churchDisplayName(c.name, c.city); im.loading = 'lazy';
          strip.appendChild(im);
        });
        detailWrap.appendChild(strip);
      }

      detailWrap.appendChild(el('span', 'map-sheet-pill', 'Congregación verificada'));
      const title = churchDisplayName(c.name, c.city);
      detailWrap.appendChild(el('h2', 'ch-detail-title', title));
      const addr = [c.address, c.city, c.state, c.postalCode, c.country].filter(Boolean).join(', ');
      if (addr) detailWrap.appendChild(el('p', 'ch-addr', addr));
      if (c.pastorName) detailWrap.appendChild(el('p', 'ch-pastor', servantDisplayName(c.pastorName)));

      // Exact ChurchDetailActionBar parity: 1 full-width primary pill + 3 compact glass tiles
      const dir = el('a', 'ch-action-primary-full', 'Cómo llegar ↗');
      dir.href = directionsUrl(c); dir.target = '_blank'; dir.rel = 'noopener noreferrer';
      detailWrap.appendChild(dir);

      const tiles = el('div', 'ch-action-tiles');
      const appLink = el('a', 'ch-action-tile');
      appLink.href = `el-buen-pastor-himnario://churches?id=${encodeURIComponent(c.id)}`;
      appLink.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/></svg><span>Abrir en App</span>';
      tiles.appendChild(appLink);

      const copyBtn = el('button', 'ch-action-tile');
      copyBtn.type = 'button';
      copyBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copiar</span>';
      copyBtn.addEventListener('click', () => {
        navigator.clipboard?.writeText(addr).catch(() => {});
        const s = copyBtn.querySelector('span');
        if (s) { s.textContent = '¡Copiada!'; setTimeout(() => { s.textContent = 'Copiar'; }, 1500); }
      });
      tiles.appendChild(copyBtn);

      const shareBtn = el('button', 'ch-action-tile');
      shareBtn.type = 'button';
      shareBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg><span>Compartir</span>';
      shareBtn.addEventListener('click', () => {
        const shareUrl = `https://himnarioebp.com/churches/?id=${encodeURIComponent(c.id)}`;
        if (navigator.share) navigator.share({ title, text: addr, url: shareUrl }).catch(() => {});
        else navigator.clipboard?.writeText(shareUrl).catch(() => {});
      });
      tiles.appendChild(shareBtn);
      detailWrap.appendChild(tiles);

      const rows = parseSchedule(c.serviceTimes);
      if (rows.length) {
        const sc = el('div', 'ch-sched');
        sc.appendChild(el('span', 'doc-toc-title', 'Horarios de culto'));
        rows.forEach(r => {
          const row = el('div', 'ch-sched-row');
          row.appendChild(el('strong', '', r.day + (r.note ? ` (${r.note})` : '')));
          row.appendChild(el('span', '', r.time));
          sc.appendChild(row);
        });
        detailWrap.appendChild(sc);
      }
    }

    function selectChurch(c) {
      selectedId = c.id;
      ctrl?.focusChurch(c);
      renderDetail(c);
    }

    function renderList() {
      if (!listWrap) return;
      if (chipsEl) {
        chipsEl.innerHTML = '';
        const countries = [...new Set(churches.map(c => String(c.country || '').trim()).filter(Boolean))];
        if (countries.length > 1) {
          ['ALL', ...countries].forEach(co => {
            const b = el('button', 'ch-chip' + (selectedCountry === co ? ' is-active' : ''), co === 'ALL' ? 'Todos' : co);
            b.type = 'button';
            b.addEventListener('click', () => { selectedCountry = co; renderList(); });
            chipsEl.appendChild(b);
          });
        }
      }

      listWrap.innerHTML = '';
      if (!loaded) {
        listWrap.appendChild(el('div', 'ch-empty-live', 'Cargando iglesias verificadas…'));
        return;
      }
      if (loadErr) {
        const boxEmpty = el('div', 'ch-empty-live');
        boxEmpty.appendChild(el('strong', '', 'Directorio en vivo de Cloudflare'));
        const isLocal = location.protocol === 'file:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost';
        boxEmpty.appendChild(el('p', '', isLocal
          ? 'Las congregaciones verificadas se sincronizan en vivo directamente desde himnarioebp.com (no se muestran direcciones de relleno).'
          : 'No se pudo cargar el directorio en este momento. Intenta de nuevo en unos segundos o ábrelo en la app oficial.'));
        const openLive = el('a', 'ch-btn-primary', 'Abrir en la App');
        openLive.href = 'el-buen-pastor-himnario://churches';
        boxEmpty.appendChild(openLive);
        listWrap.appendChild(boxEmpty);
        if (countEl) countEl.textContent = 'Sincronización en vivo';
        return;
      }

      const q = query.trim().toLowerCase();
      const filtered = churches.filter(c => {
        if (selectedCountry !== 'ALL' && String(c.country || '').trim() !== selectedCountry) return false;
        if (!q) return true;
        return [c.name, c.city, c.state, c.country, c.address, c.pastorName].filter(Boolean).join(' ').toLowerCase().includes(q);
      });
      if (countEl) countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'congregación verificada' : 'congregaciones verificadas'}`;

      ctrl?.renderChurches(filtered, selectedId, selectChurch);

      if (!filtered.length) {
        listWrap.appendChild(el('div', 'ch-empty-live', 'No se encontraron congregaciones con esa búsqueda.'));
        return;
      }
      filtered.forEach(c => {
        const card = el('button', 'ch-sheet-card' + (c.id === selectedId ? ' is-selected' : ''));
        card.type = 'button';
        card.appendChild(el('strong', '', churchDisplayName(c.name, c.city)));
        card.appendChild(el('span', '', [c.address, c.city, c.state, c.country].filter(Boolean).join(', ')));
        if (c.pastorName) card.appendChild(el('span', '', servantDisplayName(c.pastorName)));
        card.addEventListener('click', () => selectChurch(c));
        listWrap.appendChild(card);
      });

      if (selectedId) {
        const hit = churches.find(c => c.id === selectedId);
        if (hit) selectChurch(hit);
      }
    }

    searchEl?.addEventListener('input', e => { query = e.target.value || ''; renderList(); });
    renderList();

    fetch(API_BASE + '/churches', { mode: 'cors' })
      .then(r => { if (!r.ok) throw new Error('err'); return r.json(); })
      .then(d => {
        churches = Array.isArray(d?.churches) ? d.churches : [];
        loaded = true;
        if (d?.viewerCoords && ctrl && !selectedId && !churches.length) {
          ctrl.map.jumpTo({ center: [d.viewerCoords.lng, d.viewerCoords.lat], zoom: 9 });
        }
        renderList();
      })
      .catch(() => { loaded = true; loadErr = true; renderList(); });
  }

  function boot() {
    initFloatingQr();
    const startMaps = () => {
      const homeBox = document.getElementById('home-ios-map');
      if (homeBox) {
        if (typeof IntersectionObserver === 'function') {
          let fired = false;
          const obs = new IntersectionObserver(entries => {
            if (fired) return;
            if (entries.some(e => e.isIntersecting)) {
              fired = true;
              obs.disconnect();
              void initHomeMapCard();
            }
          }, { rootMargin: '450px 0px' });
          obs.observe(homeBox);
        } else {
          void initHomeMapCard();
        }
      }
      void initChurchesDirectoryPage();
    };
    if (document.readyState === 'complete') startMaps();
    else window.addEventListener('load', startMaps, { once: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
