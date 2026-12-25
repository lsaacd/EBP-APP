/* Lightweight shared controller for Copies 04-07 (ES/EN, tabs, live Hymn #186, Android modal). */
(() => {
  'use strict';

  const STRINGS = {
    es: {
      nav_home: 'Inicio',
      nav_hymns: 'Himnos',
      nav_index: 'Índice',
      nav_favorites: 'Favoritos',
      nav_churches: 'Iglesias',
      nav_community: 'Comunidad',
      nav_support: 'Soporte',
      platforms_label: 'Disponible en iOS, iPadOS, Android y Web',
      qr_get_app: 'Descarga la app',
      nav_faq: 'Preguntas',
      nav_download: 'Descargar',
      nav_open: 'Abrir himnario',
      eyebrow_facts: '637 himnos · 124 estribillos · 683 grabaciones · Gratis',
      hero_title_plain: 'Lleva el himnario contigo.<br>Alaba a Dios donde estés.',
      hero_title_accent: 'Lleva el himnario contigo.<br><span>Alaba a Dios donde estés.</span>',
      hero_sub: 'Todas las letras guardadas sin conexión, grabaciones de la congregación, versículo diario y directorio de iglesias.',
      hero_sub_short: '637 himnos y 124 estribillos sin conexión para iPhone, iPad, Android y Web.',
      b1: '637 himnos y 124 estribillos sin internet',
      b2: '683 grabaciones con audio en segundo plano',
      b3: 'iPhone, iPad, Android y navegador web',
      b4: 'Versículo diario y directorio de iglesias',
      cta_app_store: 'Descargar en App Store',
      cta_download_free: 'Descargar gratis',
      cta_open_web: 'Abrir en la web',
      cta_open_web_arrow: 'O abrir el himnario en la web →',
      android_guide: 'Cómo instalar en Android',
      also_android: 'También en Android:',
      tab_reader: 'Lectura',
      tab_audio: 'Audio',
      tab_share: 'Compartir',
      tab_favorites: 'Favoritos',
      t_reader_h: 'Lectura clara, de día o de noche.',
      t_reader_p: 'Ajusta el tamaño del texto y cambia entre modo claro y oscuro según la luz del templo.',
      t_audio_h: 'Escucha cada melodía, incluso sin señal.',
      t_audio_p: 'Reproduce grabaciones en segundo plano o descárgalas para tenerlas siempre sin internet.',
      t_share_h: 'Comparte letras, PDF y códigos QR.',
      t_share_p: 'Envía cualquier alabanza por WhatsApp o prepara hojas imprimibles en PDF en un toque.',
      t_favorites_h: 'Favoritos, listas y soporte bilingüe.',
      t_favorites_p: 'Guarda tus alabanzas más cantadas, organiza listas para el culto y cambia entre español e inglés.',
      play_186: 'Escuchar Himno #186',
      pause_186: 'Pausar Himno #186',
      hymn_186_title: 'Himno #186 — La Señal Que Fue Desde El Principio',
      read_lyrics: 'Leer letra →',
      mode_light: 'Claro',
      mode_dark: 'Oscuro',
      ipad_title: 'También en iPad, con tus favoritos sincronizados.',
      ipad_desc: 'Lee en pantalla grande desde el púlpito o en casa. Inicia sesión con Apple o Google para mantener tus listas al día.',
      map_title: 'Directorio de iglesias y horarios.',
      map_desc: 'Encuentra congregaciones verificadas en el mapa, consulta horarios de culto, rutas y vista Mirar en iPhone.',
      map_cta: 'Ver iglesias →',
      verse_title: 'Versículo de cada día y comunidad.',
      verse_desc: 'Recibe un versículo diario en la pantalla de inicio con widgets de iOS y participa en Comunidad y Testimonios con la hermandad.',
      faq_title: 'Preguntas frecuentes',
      faq1_q: '¿Funciona sin conexión a internet?',
      faq1_a: 'Sí. Las 761 letras están dentro de la aplicación y puedes descargar grabaciones para escucharlas sin señal.',
      faq2_q: '¿Se pierden mis favoritos al cambiar de teléfono?',
      faq2_a: 'No. Si inicias sesión con Apple o Google en la versión 2.0, tus favoritos y listas quedan respaldados en tu cuenta.',
      faq3_q: '¿Cómo la instalo en Android?',
      faq3_a: 'Android está en prueba cerrada de Google Play. Únete al grupo oficial de evaluadores y descárgala desde la tienda.',
      faq4_q: '¿Tiene anuncios o algún costo?',
      faq4_a: 'Es completamente gratuita y sin anuncios. Tampoco hace falta crear cuenta para leer o escuchar.',
      closing_title: 'Gratis, sin anuncios y listo sin conexión.',
      closing_desc: 'Todas las letras se guardan en tu dispositivo. Descárgala en iPhone, iPad o Android, o úsala directo en la web.',
      footer_privacy: 'Privacidad',
      footer_terms: 'Términos',
      footer_identity: 'Identidad',
      footer_feedback: 'Comentarios',
      tester_eyebrow: 'GOOGLE PLAY · PRUEBA CERRADA',
      tester_title: 'Instalar en Android',
      tester_intro: 'Para instalar el Himnario en Android durante la prueba cerrada, únete primero al grupo oficial de evaluadores:',
      tester_s1_title: 'Unirse al grupo en Google Groups',
      tester_s1_desc: 'Entra con tu cuenta de Google y pulsa «Unirme al grupo».',
      tester_s1_btn: 'Paso 1: Unirse al grupo',
      tester_s2_title: 'Descargar en Google Play',
      tester_s2_desc: 'Abre Google Play, pulsa «Convertirse en tester» y descarga la app.',
      tester_s2_btn: 'Paso 2: Abrir Google Play',
      tester_note: '<strong>Importante:</strong> Usa la <em>misma cuenta de Google</em> en ambos pasos.'
    },
    en: {
      nav_home: 'Home',
      nav_hymns: 'Hymns',
      nav_index: 'Index',
      nav_favorites: 'Favorites',
      nav_churches: 'Churches',
      nav_community: 'Community',
      nav_support: 'Support',
      platforms_label: 'Available on iOS, iPadOS, Android & Web',
      qr_get_app: 'Get the App',
      nav_faq: 'FAQ',
      nav_download: 'Get App',
      nav_open: 'Open hymnal',
      eyebrow_facts: '637 hymns · 124 choruses · 683 recordings · Free',
      hero_title_plain: 'Carry the hymnal with you.<br>Praise God wherever you are.',
      hero_title_accent: 'Carry the hymnal with you.<br><span>Praise God wherever you are.</span>',
      hero_sub: 'Every lyric saved offline, congregation recordings, a daily Bible verse, and our verified church directory.',
      hero_sub_short: '637 hymns and 124 choruses offline for iPhone, iPad, Android, and Web.',
      b1: '637 hymns & 124 choruses offline',
      b2: '683 recordings with background playback',
      b3: 'iPhone, iPad, Android, and Web',
      b4: 'Daily verse & verified church directory',
      cta_app_store: 'Download on App Store',
      cta_download_free: 'Download for free',
      cta_open_web: 'Open on the web',
      cta_open_web_arrow: 'Or open the hymnal on the web →',
      android_guide: 'How to install on Android',
      also_android: 'Also on Android:',
      tab_reader: 'Reading',
      tab_audio: 'Audio',
      tab_share: 'Sharing',
      tab_favorites: 'Favorites',
      t_reader_h: 'Clear reading, day or night.',
      t_reader_p: 'Resize the text to your preference and switch between light parchment and dark mode.',
      t_audio_h: 'Listen to every melody, even offline.',
      t_audio_p: 'Play congregation recordings in the background or save tracks for offline listening.',
      t_share_h: 'Share lyrics, printable PDFs, and QR codes.',
      t_share_p: 'Send any hymn via Messages or WhatsApp, or export clean printable PDF sheets.',
      t_favorites_h: 'Favorites, playlists, and ES / EN.',
      t_favorites_p: 'Keep your favorite hymns close at hand, build worship lists, and switch languages anytime.',
      play_186: 'Listen to Hymn #186',
      pause_186: 'Pause Hymn #186',
      hymn_186_title: 'Hymn #186 — La Señal Que Fue Desde El Principio',
      read_lyrics: 'Read lyrics →',
      mode_light: 'Light',
      mode_dark: 'Dark',
      ipad_title: 'Native on iPad, with your favorites in sync.',
      ipad_desc: 'Read comfortably on a larger screen at church or home. Sign in with Apple or Google to keep lists synced.',
      map_title: 'Church directory and service times.',
      map_desc: 'Find verified congregations on the map, check weekly schedules, directions, and Look Around on iPhone.',
      map_cta: 'View churches →',
      verse_title: 'Daily verse and community.',
      verse_desc: 'Read a new Bible verse each morning on your iOS Home Screen widget and join Community & Testimonies with the church.',
      faq_title: 'Frequently asked questions',
      faq1_q: 'Does it work without internet?',
      faq1_a: 'Yes. All 761 hymns and choruses are built into the app, and recordings can be downloaded offline.',
      faq2_q: 'Will I lose my favorites if I switch phones?',
      faq2_a: 'No. Signing in with Apple or Google in version 2.0 keeps your favorites and playlists backed up.',
      faq3_q: 'How do I install it on Android?',
      faq3_a: 'Android is in Google Play closed testing. Join the official tester group and install from Google Play.',
      faq4_q: 'Are there ads or subscriptions?',
      faq4_a: 'It is completely free with zero ads. No account is required to read or listen.',
      closing_title: 'Free, ad-free, and ready offline.',
      closing_desc: 'Every hymn stays on your device. Download on iPhone, iPad, or Android, or open it right in your browser.',
      footer_privacy: 'Privacy',
      footer_terms: 'Terms',
      footer_identity: 'Identity',
      footer_feedback: 'Feedback',
      tester_eyebrow: 'GOOGLE PLAY · CLOSED TEST',
      tester_title: 'Install on Android',
      tester_intro: 'To install the Hymnal on Android during closed testing, join our official Google tester group first:',
      tester_s1_title: 'Join the Google Group',
      tester_s1_desc: 'Sign in with your Google account and tap “Join group”.',
      tester_s1_btn: 'Step 1: Join the group',
      tester_s2_title: 'Download on Google Play',
      tester_s2_desc: 'Open Google Play, tap “Become a tester”, and install the app.',
      tester_s2_btn: 'Step 2: Open Google Play',
      tester_note: '<strong>Important:</strong> Use the <em>same Google account</em> for both steps.'
    }
  };

  let lang = 'es';
  try {
    const saved = localStorage.getItem('ebp_web_lang') || localStorage.getItem('ebp-lang');
    if (saved === 'en' || saved === 'es') lang = saved;
  } catch {}

  let activeTab = 'reader';
  let readerMode = document.body.classList.contains('dark') ? 'dark' : 'light';

  const TAB_KEYS = {
    reader: ['t_reader_h', 't_reader_p'],
    audio: ['t_audio_h', 't_audio_p'],
    share: ['t_share_h', 't_share_p'],
    favorites: ['t_favorites_h', 't_favorites_p']
  };

  const dict = () => STRINGS[lang] || STRINGS.es;

  function updateTabCopy() {
    const [hk, pk] = TAB_KEYS[activeTab] || TAB_KEYS.reader;
    const h = document.getElementById('stage-detail-title');
    const p = document.getElementById('stage-detail-desc');
    if (h) h.textContent = dict()[hk] || '';
    if (p) p.textContent = dict()[pk] || '';
  }

  function updatePlayUI() {
    const btn = document.getElementById('stage-preview-play');
    const lbl = document.getElementById('stage-play-text');
    if (!btn) return;
    const playing = !!window.EBPApp?.isPlaying('186');
    btn.classList.toggle('is-playing', playing);
    btn.setAttribute('aria-pressed', String(playing));
    if (lbl) lbl.textContent = dict()[playing ? 'pause_186' : 'play_186'] || '';
  }

  function applyLang(next) {
    lang = next === 'en' ? 'en' : 'es';
    document.documentElement.lang = lang;
    const d = dict();
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      if (k && d[k] != null) el.textContent = d[k];
    });
    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      const k = el.getAttribute('data-i18n-html');
      if (k && d[k] != null) el.innerHTML = d[k];
    });
    const toggle = document.getElementById('lang-toggle');
    if (toggle) {
      const code = lang === 'en' ? 'EN' : 'ES';
      toggle.innerHTML = '<svg class="lang-toggle-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg><span>' + code + '</span><svg class="lang-toggle-caret" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
      toggle.setAttribute('aria-haspopup', 'menu');
      toggle.setAttribute('aria-label', lang === 'en' ? 'Language: English' : 'Idioma: Español');
      toggle.title = lang === 'en' ? 'Change language' : 'Cambiar idioma';
    }
    updateTabCopy();
    updatePlayUI();
  }

  function syncScreens() {
    const target = activeTab === 'reader'
      ? (readerMode === 'dark' ? 'reader-dark' : 'reader-light')
      : activeTab;
    document.querySelectorAll('.stage-screen').forEach(el => {
      el.classList.toggle('is-active', el.getAttribute('data-screen') === target);
    });
    document.querySelectorAll('[data-stage-tab]').forEach(btn => {
      const on = btn.getAttribute('data-stage-tab') === activeTab;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    document.querySelectorAll('[data-reader-mode]').forEach(btn => {
      const on = btn.getAttribute('data-reader-mode') === readerMode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    updateTabCopy();
  }

  function init() {
    const langBtn = document.getElementById('lang-toggle');
    if (langBtn && !langBtn.dataset.ebpLangBound) {
      langBtn.dataset.ebpLangBound = '1';
      langBtn.setAttribute('aria-expanded', 'false');
      langBtn.addEventListener('click', e => {
        if (window.EBPLang?.openMenu) { e.stopPropagation(); window.EBPLang.openMenu(langBtn); return; }
        const next = lang === 'en' ? 'es' : 'en';
        try { localStorage.setItem('ebp_web_lang', next); localStorage.setItem('ebp-lang', next); } catch {}
        applyLang(next);
      });
    }
    window.addEventListener('ebp:langchange', ev => {
      const next = ev?.detail?.lang === 'en' ? 'en' : 'es';
      if (next !== lang) applyLang(next);
    });

    document.querySelectorAll('[data-stage-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-stage-tab') || 'reader';
        syncScreens();
      });
    });

    document.querySelectorAll('[data-reader-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        readerMode = btn.getAttribute('data-reader-mode') === 'dark' ? 'dark' : 'light';
        syncScreens();
      });
    });

    new MutationObserver(() => {
      readerMode = document.body.classList.contains('dark') ? 'dark' : 'light';
      syncScreens();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    const playBtn = document.getElementById('stage-preview-play');
    const audioEl = document.getElementById('audio');
    if (playBtn) {
      playBtn.addEventListener('click', () => {
        if (document.querySelector('[data-stage-tab="audio"]')) {
          activeTab = 'audio';
          syncScreens();
        }
        window.EBPApp?.playHymn('186');
        setTimeout(updatePlayUI, 60);
      });
    }
    if (audioEl) {
      ['play', 'pause', 'ended', 'emptied'].forEach(ev => audioEl.addEventListener(ev, updatePlayUI));
    }

    const dialog = document.getElementById('android-tester-dialog');
    if (dialog) {
      document.addEventListener('click', e => {
        const t = e.target;
        if (!(t instanceof Element)) return;
        if (t.closest('.google-play-badge-link') || t.closest('.android-guide-link')) {
          e.preventDefault();
          dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', '');
        } else if (t.closest('.tester-dialog-close') || t === dialog) {
          e.preventDefault();
          dialog.close ? dialog.close() : dialog.removeAttribute('open');
        }
      });
    }

    syncScreens();
    applyLang(lang);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
