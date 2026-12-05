/* Simple interactive app walkthrough, Hymn #186 preview, bilingual ES/EN toggle, and Android dialog. */
(() => {
  'use strict';

  const STRINGS = {
    es: {
      skip_content: 'Ir al contenido',
      brand_sub: 'HIMNARIO DIGITAL',
      nav_home: 'Inicio',
      nav_hymns: 'Himnos',
      nav_index: 'Índice',
      nav_favorites: 'Favoritos',
      nav_churches: 'Iglesias',
      search_label: 'Buscar en el himnario',
      search_placeholder: 'Buscar una alabanza…',
      hero_kicker: 'IGLESIA EL BUEN PASTOR · VERSIÓN 2.0',
      hero_title: 'Lleva el himnario contigo.<br><em>Alaba a Dios donde estés.</em>',
      hero_desc: '637 himnos y 124 estribillos con grabaciones sin conexión, el versículo de cada día y el directorio de nuestras iglesias.',
      android_guide: 'Cómo instalar en Android',
      hero_web_cta: 'O abrir el himnario en la web',
      fact_hymns: '637 himnos',
      fact_choruses: '124 estribillos',
      fact_audio: '655 grabaciones offline',
      fact_free: 'Gratis y sin anuncios',
      motto_quote: '“Verdad, honestidad, justicia, santidad y caridad.”',
      motto_label: 'LEMA DE NUESTRA IGLESIA',
      motto_link: 'Conoce nuestra identidad',
      stage_eyebrow: 'LA APLICACIÓN',
      stage_title: 'Así se usa la aplicación.',
      tab_reader: 'Lectura',
      tab_audio: 'Audio',
      tab_share: 'Compartir',
      tab_favorites: 'Favoritos',
      stage_reader_h3: 'Lectura clara, de día o de noche.',
      stage_reader_p: 'Ajusta el tamaño del texto a tu gusto y cambia entre modo claro y oscuro según la luz del templo.',
      stage_audio_h3: 'Escucha cada melodía, incluso sin señal.',
      stage_audio_p: 'Reproduce grabaciones de la congregación en segundo plano, cambia la velocidad o descárgalas para tenerlas sin internet.',
      stage_share_h3: 'Comparte letras, PDF y códigos QR.',
      stage_share_p: 'Envía una alabanza por Mensajes o WhatsApp, prepara hojas imprimibles en PDF o compártela con un código QR.',
      stage_favorites_h3: 'Tus favoritos, listas y soporte bilingüe.',
      stage_favorites_p: 'Guarda los himnos que más cantas, arma listas para el culto y cambia la aplicación entre español e inglés cuando quieras.',
      preview_play_label: 'Escuchar Himno #186',
      preview_playing_label: 'Pausar Himno #186',
      preview_read_link: 'Leer letra →',
      mode_light: 'Claro',
      mode_dark: 'Oscuro',
      feat_eyebrow: 'NOVEDADES EN 2.0',
      feat_title: 'Pensada para cada momento y dispositivo.',
      feat1_title: 'También en iPad, con tus favoritos sincronizados.',
      feat1_desc: 'Lee en pantalla grande desde el púlpito, el coro o en casa. Si inicias sesión con Apple o Google, tus favoritos, listas y ajustes se mantienen al día en todos tus dispositivos, y puedes abrir cualquier himno con Siri o Spotlight.',
      feat2_title: 'Directorio de iglesias y horarios.',
      feat2_desc: 'Encuentra congregaciones verificadas en el mapa, consulta horarios de culto, rutas y vista Mirar en iPhone.',
      feat2_cta: 'Ver iglesias',
      feat3_title: 'Versículo de cada día y comunidad.',
      feat3_desc: 'Recibe un versículo diario en la pantalla de inicio con widgets de iOS, comparte tus reflexiones y guarda listas junto a tus amistades.',
      ql1_title: 'El himnario',
      ql1_desc: 'Explora los 637 himnos y 124 estribillos en tu navegador.',
      ql1_cta: 'Explorar ↗',
      ql2_title: 'Índice alfabético',
      ql2_desc: 'Busca cualquier alabanza por la primera letra de su título.',
      ql2_cta: 'Abrir índice ↗',
      ql3_title: 'Tus favoritos',
      ql3_desc: 'Guarda alabanzas para proyectar o imprimir en PDF.',
      ql3_cta: 'Ver favoritos ↗',
      ql4_title: 'Iglesias',
      ql4_desc: 'Congregaciones verificadas, horarios de culto y rutas.',
      ql4_cta: 'Ver iglesias ↗',
      faq_title: 'Preguntas frecuentes',
      faq1_q: '¿Funciona sin conexión a internet?',
      faq1_a: 'Sí. Las 761 letras están guardadas dentro de la aplicación y siempre están disponibles sin señal. También puedes descargar las grabaciones que quieras para escucharlas sin datos ni Wi-Fi.',
      faq2_q: '¿Se pierden mis favoritos al actualizar o cambiar de teléfono?',
      faq2_a: 'Si actualizas desde el App Store sin borrar la app, tus favoritos siguen ahí. Si además inicias sesión con Apple o Google en la versión 2.0, quedan guardados en tu cuenta para que nunca los pierdas aunque cambies de teléfono.',
      faq3_q: '¿Cómo la instalo en Android?',
      faq3_a: 'La versión para Android está disponible en prueba cerrada de Google Play. Solo únete al grupo de evaluadores con tu cuenta de Google y descárgala desde la tienda.',
      faq3_btn: 'Ver pasos →',
      faq4_q: '¿Cómo puedo reportar un error en una letra o enviar una grabación?',
      faq4_a: 'Desde nuestra página de comentarios puedes avisarnos sobre cualquier corrección de letra o compartir grabaciones de tu congregación.',
      faq4_link: 'Enviar comentarios →',
      closing_title: 'Gratis, sin anuncios y listo sin conexión.',
      closing_desc: 'Todas las letras se guardan en tu dispositivo y puedes descargar el audio que necesites. No hace falta crear cuenta para usar el himnario.',
      closing_privacy: 'Política de privacidad',
      closing_audio: 'Colaborar con audio',
      cta_qr_caption: 'Escanea con iPhone o Android',
      cta_qr_download: 'Descargar QR',
      footer_tagline: 'Unidos en una misma alabanza.',
      footer_col1: 'Himnario',
      footer_hymns: 'Himnos y estribillos',
      footer_index: 'Índice alfabético',
      footer_fav: 'Favoritos',
      footer_churches: 'Iglesias',
      footer_col2: 'Aplicación',
      footer_download: 'Descargar app',
      footer_faq: 'Preguntas frecuentes',
      footer_col3: 'Iglesia y legal',
      footer_identity: 'Nuestra identidad',
      footer_feedback: 'Enviar comentarios',
      footer_privacy: 'Privacidad',
      footer_terms: 'Términos',
      tester_eyebrow: 'GOOGLE PLAY · PRUEBA CERRADA',
      tester_title: 'Instalar en Android',
      tester_intro: 'Para instalar el Himnario en Android durante la prueba cerrada, Google pide unirse primero al grupo oficial de evaluadores antes de descargar la aplicación:',
      tester_s1_title: 'Unirse al grupo en Google Groups',
      tester_s1_desc: 'Entra con tu cuenta de Google y pulsa «Unirme al grupo». Así queda autorizada tu cuenta para descargar la app.',
      tester_s1_btn: 'Paso 1: Unirse al grupo',
      tester_s2_title: 'Descargar en Google Play',
      tester_s2_desc: 'Abre el enlace de Google Play, pulsa «Convertirse en tester» y descarga la aplicación en tu teléfono.',
      tester_s2_btn: 'Paso 2: Abrir Google Play',
      tester_note: '<strong>Importante:</strong> Usa la <em>misma cuenta de Google</em> en ambos pasos.'
    },
    en: {
      skip_content: 'Skip to content',
      brand_sub: 'DIGITAL HYMNAL',
      nav_home: 'Home',
      nav_hymns: 'Hymns',
      nav_index: 'Index',
      nav_favorites: 'Favorites',
      nav_churches: 'Churches',
      search_label: 'Search the hymnal',
      search_placeholder: 'Search a hymn…',
      hero_kicker: 'EL BUEN PASTOR CHURCH · VERSION 2.0',
      hero_title: 'Carry the hymnal with you.<br><em>Praise God wherever you are.</em>',
      hero_desc: '637 hymns and 124 choruses with offline recordings, a daily Bible verse, and our verified church directory.',
      android_guide: 'How to install on Android',
      hero_web_cta: 'Or open the hymnal on the web',
      fact_hymns: '637 hymns',
      fact_choruses: '124 choruses',
      fact_audio: '655 offline recordings',
      fact_free: 'Free and ad-free',
      motto_quote: '“Truth, honesty, justice, holiness, and charity.”',
      motto_label: 'OUR CHURCH MOTTO',
      motto_link: 'Learn about our identity',
      stage_eyebrow: 'THE APP',
      stage_title: 'Inside the app.',
      tab_reader: 'Reading',
      tab_audio: 'Audio',
      tab_share: 'Sharing',
      tab_favorites: 'Favorites',
      stage_reader_h3: 'Clear reading, day or night.',
      stage_reader_p: 'Resize the text to your preference and switch between light parchment and dark mode for low-light services.',
      stage_audio_h3: 'Listen to every melody, even offline.',
      stage_audio_p: 'Play congregation recordings in the background, adjust playback speed, or save tracks to listen without internet.',
      stage_share_h3: 'Share lyrics, printable PDFs, and QR codes.',
      stage_share_p: 'Send any hymn through Messages or WhatsApp, create printable PDF sheets, or share a scannable QR code.',
      stage_favorites_h3: 'Favorites, playlists, and bilingual ES / EN.',
      stage_favorites_p: 'Keep the hymns you sing most close at hand, organize worship playlists, and switch the interface between Spanish and English.',
      preview_play_label: 'Listen to Hymn #186',
      preview_playing_label: 'Pause Hymn #186',
      preview_read_link: 'Read lyrics →',
      mode_light: 'Light',
      mode_dark: 'Dark',
      feat_eyebrow: 'NEW IN 2.0',
      feat_title: 'Built for every screen and service.',
      feat1_title: 'Native on iPad, with your favorites in sync.',
      feat1_desc: 'Read comfortably on a larger screen from the pulpit, choir, or home. Sign in with Apple or Google to keep your favorites and playlists synced across devices, and open hymns with Siri or Spotlight.',
      feat2_title: 'Church directory and service times.',
      feat2_desc: 'Find verified congregations on the map, check weekly service schedules, get directions, and preview locations with Look Around.',
      feat2_cta: 'View churches',
      feat3_title: 'Daily verse and community.',
      feat3_desc: 'Read a new Bible verse each morning in the app or on your iOS Home Screen widget, reflect together, and organize lists with friends.',
      ql1_title: 'The hymnal',
      ql1_desc: 'Browse all 637 hymns and 124 choruses in your browser.',
      ql1_cta: 'Browse ↗',
      ql2_title: 'Alphabetical index',
      ql2_desc: 'Find any hymn by the first letter of its title.',
      ql2_cta: 'Open index ↗',
      ql3_title: 'Your favorites',
      ql3_desc: 'Save hymns to project or print as PDF.',
      ql3_cta: 'Open favorites ↗',
      ql4_title: 'Churches',
      ql4_desc: 'Verified congregations, service times, and directions.',
      ql4_cta: 'View churches ↗',
      faq_title: 'Frequently asked questions',
      faq1_q: 'Does it work without internet?',
      faq1_a: 'Yes. All 761 hymns and choruses are stored right inside the app for offline reading. You can also download recordings whenever you want to listen without cellular data or Wi-Fi.',
      faq2_q: 'Will I lose my favorites if I update or switch phones?',
      faq2_a: 'Updating from the App Store keeps your saved favorites intact. Signing in with Apple or Google in version 2.0 also backs them up to your account so they stay safe if you reinstall or change devices.',
      faq3_q: 'How do I install it on Android?',
      faq3_a: 'The Android release is currently in Google Play closed testing. Join our official tester group with your Google account and then install from Google Play.',
      faq3_btn: 'View steps →',
      faq4_q: 'How can I report a lyric typo or contribute a recording?',
      faq4_a: 'Use our feedback page to send lyric corrections or share choir recordings from your congregation.',
      faq4_link: 'Send feedback →',
      closing_title: 'Free, ad-free, and ready offline.',
      closing_desc: 'Every hymn stays on your phone and you can download any recording you need. No account is required to use the hymnal.',
      closing_privacy: 'Privacy Policy',
      closing_audio: 'Contribute audio',
      cta_qr_caption: 'Scan with iPhone or Android',
      cta_qr_download: 'Download QR',
      footer_tagline: 'United in one praise.',
      footer_col1: 'Hymnal',
      footer_hymns: 'Hymns & choruses',
      footer_index: 'Alphabetical index',
      footer_fav: 'Favorites',
      footer_churches: 'Churches',
      footer_col2: 'App',
      footer_download: 'Download app',
      footer_faq: 'FAQ',
      footer_col3: 'Church & legal',
      footer_identity: 'Our identity',
      footer_feedback: 'Send feedback',
      footer_privacy: 'Privacy',
      footer_terms: 'Terms',
      tester_eyebrow: 'GOOGLE PLAY · CLOSED TEST',
      tester_title: 'Install on Android',
      tester_intro: 'To install the Hymnal on Android during closed testing, Google requires joining our official tester group first before downloading from the Play Store:',
      tester_s1_title: 'Join the Google Group',
      tester_s1_desc: 'Open the group with your Google account and tap “Join group”. That authorizes your account to download the app.',
      tester_s1_btn: 'Step 1: Join the group',
      tester_s2_title: 'Download on Google Play',
      tester_s2_desc: 'Open the Google Play link, tap “Become a tester”, and install the app on your phone.',
      tester_s2_btn: 'Step 2: Open Google Play',
      tester_note: '<strong>Important:</strong> Use the <em>same Google account</em> for both steps.'
    }
  };

  let currentLang = 'es';
  try {
    const saved = localStorage.getItem('ebp_web_lang') || localStorage.getItem('ebp-lang');
    if (saved === 'en' || saved === 'es') currentLang = saved;
  } catch {}

  let activeTab = 'reader';
  let readerMode = document.body.classList.contains('dark') ? 'dark' : 'light';

  const STAGE_COPY_KEYS = {
    reader: ['stage_reader_h3', 'stage_reader_p'],
    audio: ['stage_audio_h3', 'stage_audio_p'],
    share: ['stage_share_h3', 'stage_share_p'],
    favorites: ['stage_favorites_h3', 'stage_favorites_p']
  };

  function dict() {
    return STRINGS[currentLang] || STRINGS.es;
  }

  function updateStageCopy() {
    const [h3Key, pKey] = STAGE_COPY_KEYS[activeTab] || STAGE_COPY_KEYS.reader;
    const h3 = document.getElementById('stage-detail-title');
    const p = document.getElementById('stage-detail-desc');
    const d = dict();
    if (h3) {
      h3.setAttribute('data-i18n', h3Key);
      h3.textContent = d[h3Key] || '';
    }
    if (p) {
      p.setAttribute('data-i18n', pKey);
      p.textContent = d[pKey] || '';
    }
  }

  function updatePlayButtonUI() {
    const btn = document.getElementById('stage-preview-play');
    const label = document.getElementById('stage-play-text');
    if (!btn) return;
    const playing = !!window.EBPApp?.isPlaying('186');
    btn.classList.toggle('is-playing', playing);
    btn.setAttribute('aria-pressed', String(playing));
    if (label) {
      const key = playing ? 'preview_playing_label' : 'preview_play_label';
      label.setAttribute('data-i18n', key);
      label.textContent = dict()[key] || '';
    }
  }

  function applyLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'es';
    const d = dict();
    document.documentElement.lang = currentLang;

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key && d[key] != null) el.textContent = d[key];
    });
    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      const key = el.getAttribute('data-i18n-html');
      if (key && d[key] != null) el.innerHTML = d[key];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key && d[key] != null) el.placeholder = d[key];
    });

    const toggle = document.getElementById('lang-toggle');
    if (toggle) {
      toggle.textContent = currentLang === 'en' ? 'ES' : 'EN';
      toggle.setAttribute('aria-label', currentLang === 'en' ? 'Cambiar idioma a español' : 'Switch language to English');
    }
    updateStageCopy();
    updatePlayButtonUI();
  }

  function setupLanguageToggle() {
    const toggle = document.getElementById('lang-toggle');
    if (toggle) {
      toggle.addEventListener('click', () => {
        const next = currentLang === 'en' ? 'es' : 'en';
        try {
          localStorage.setItem('ebp_web_lang', next);
          localStorage.setItem('ebp-lang', next);
        } catch {}
        applyLanguage(next);
      });
    }
    applyLanguage(currentLang);
  }

  function syncStageScreens() {
    const targetScreen = activeTab === 'reader'
      ? (readerMode === 'dark' ? 'reader-dark' : 'reader-light')
      : activeTab;

    document.querySelectorAll('.stage-screen').forEach(node => {
      node.classList.toggle('is-active', node.getAttribute('data-screen') === targetScreen);
    });

    document.querySelectorAll('.stage-pill').forEach(btn => {
      const selected = btn.getAttribute('data-stage-tab') === activeTab;
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-selected', String(selected));
    });

    const modeBox = document.getElementById('stage-reader-mode');
    if (modeBox) {
      modeBox.hidden = activeTab !== 'reader';
      modeBox.querySelectorAll('[data-reader-mode]').forEach(btn => {
        const on = btn.getAttribute('data-reader-mode') === readerMode;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    }
    updateStageCopy();
  }

  function setupStage() {
    const tabs = [...document.querySelectorAll('.stage-pill')];
    if (!tabs.length) return;

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => {
        activeTab = tab.getAttribute('data-stage-tab') || 'reader';
        syncStageScreens();
      });
      tab.addEventListener('keydown', e => {
        if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
        e.preventDefault();
        const dir = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : -1;
        const next = tabs[(idx + dir + tabs.length) % tabs.length];
        next.focus();
        activeTab = next.getAttribute('data-stage-tab') || 'reader';
        syncStageScreens();
      });
    });

    document.querySelectorAll('[data-reader-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        readerMode = btn.getAttribute('data-reader-mode') === 'dark' ? 'dark' : 'light';
        syncStageScreens();
      });
    });

    new MutationObserver(() => {
      readerMode = document.body.classList.contains('dark') ? 'dark' : 'light';
      syncStageScreens();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    syncStageScreens();
  }

  function setupAudioPreview() {
    const btn = document.getElementById('stage-preview-play');
    const audioEl = document.getElementById('audio');
    if (!btn) return;

    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-hymn-id') || '186';
      activeTab = 'audio';
      syncStageScreens();
      window.EBPApp?.playHymn(id);
      setTimeout(updatePlayButtonUI, 60);
    });

    if (audioEl) {
      ['play', 'pause', 'ended', 'emptied'].forEach(ev => {
        audioEl.addEventListener(ev, updatePlayButtonUI);
      });
    }
    updatePlayButtonUI();
  }

  function setupTesterModal() {
    const dialog = document.getElementById('android-tester-dialog');
    if (!dialog) return;
    const openModal = e => {
      if (e) e.preventDefault();
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    };
    document.addEventListener('click', e => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest('.google-play-badge-link') || target.closest('.android-guide-link') || target.closest('.tester-badge-caption')) {
        openModal(e);
      } else if (target.closest('.tester-dialog-close')) {
        e.preventDefault();
        dialog.close ? dialog.close() : dialog.removeAttribute('open');
      } else if (target === dialog) {
        dialog.close ? dialog.close() : dialog.removeAttribute('open');
      }
    });
  }

  function init() {
    setupStage();
    setupLanguageToggle();
    setupAudioPreview();
    setupTesterModal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
