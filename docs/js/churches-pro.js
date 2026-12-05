/* =========================================================================
   EBP Churches Pro — Apple MapKit JS v5 Interactive Church Directory
   Real Cloudflare D1 verified congregations · Zero crosses · Zero fake data
   ========================================================================= */
(() => {
  'use strict';

  const API_BASE = 'https://ebp-himnario-sync.himnario.workers.dev';
  const PIN_BASE = document.body?.dataset?.pinBase || '../images/map/';

  const I18N = {
    es: {
      eyebrow: 'DIRECTORIO VERIFICADO · EBP',
      title: 'Iglesias',
      searchPlaceholder: 'Buscar ciudad, estado o código postal…',
      nearMe: 'Cerca de mí',
      locating: 'Ubicando…',
      fitAll: 'Ver todas',
      layers: 'Capas',
      expand: 'Pantalla completa',
      exitExpand: 'Salir',
      showNav: 'Menú',
      showList: 'Iglesias',
      hideSidebar: 'Ocultar lista',
      sortName: 'A–Z',
      sortNear: 'Cercanas',
      allCountries: 'Todos',
      verifiedSingular: 'congregación verificada',
      verifiedPlural: 'congregaciones verificadas',
      verifiedBadge: 'Congregación verificada',
      backAll: '← Todas las iglesias',
      directions: 'Ver ruta y cómo llegar',
      directionsHide: 'Ocultar ruta',
      driving: 'Auto',
      walking: 'A pie',
      routeTitle: 'Ruta estimada',
      routeSteps: 'Indicaciones paso a paso',
      routeError: 'No se pudo trazar la ruta en este momento. Abre en Apple Maps o Google Maps.',
      openInApp: 'Abrir en App',
      copy: 'Copiar',
      copied: '¡Copiada!',
      share: 'Compartir',
      qrPrint: 'QR / Imprimir',
      serviceTimes: 'Horarios de culto',
      today: 'Hoy',
      happeningNow: 'En curso ahora',
      nextLabel: 'Próximo:',
      exploreStreet: 'Explorar calle (360°)',
      lookAroundTitle: 'Vista de calle · Apple Look Around',
      done: 'Listo',
      approxNote: '(aprox.)',
      loading: 'Cargando iglesias verificadas…',
      noMatch: 'No se encontraron congregaciones con esa búsqueda.',
      liveFallbackTitle: 'Directorio en vivo de Cloudflare',
      liveFallbackBody: 'No se pudo cargar el directorio en este momento. Intenta de nuevo en unos segundos o ábrelo en la app oficial.',
      qrTitle: 'Código QR de la congregación',
      qrSub: 'Escanéalo con la cámara o desde la app Himnario El Buen Pastor.',
      printSheet: 'Imprimir ficha',
      copyLink: 'Copiar enlace',
      linkCopied: '¡Enlace copiado!',
      tabMap: 'Mapa',
      tabList: 'Lista',
      layerStandard: 'Estándar',
      layerNight: 'Noche',
      layerMuted: 'Silenciado',
      layerHybrid: 'Híbrido',
      layerSatellite: 'Satélite',
      togglePoi: 'Puntos de interés',
      toggleScale: 'Escala de distancia',
      toggleCompass: 'Brújula',
      closestFound: 'Iglesia más cercana:',
      gpsDenied: 'Sin permiso de GPS — usando ubicación aproximada.',
      expandList: 'Expandir lista',
      contractList: 'Contraer lista',
      expandPanel: 'Expandir',
      addChurch: 'Agregar iglesia',
      addEyebrow: 'DIRECTORIO OFICIAL · VERIFICACIÓN',
      addTitle: 'Sugerir una iglesia',
      addVerifyNote: 'Toda iglesia enviada queda en revisión y se verifica manualmente antes de aparecer en el mapa público.',
      addLocateLabel: '1. Buscar dirección o tocar el mapa *',
      addLocateBtn: 'Ubicar',
      addPinHint: 'Busca la dirección o haz clic en el mapa para colocar el pin exacto de la iglesia.',
      addPinSet: 'Ubicación marcada:',
      addNameLabel: 'Nombre / ciudad de la iglesia *',
      addPastorLabel: 'Encargado / Siervo de Dios',
      addAddressLabel: 'Dirección exacta *',
      addCityLabel: 'Ciudad *',
      addStateLabel: 'Estado / Provincia',
      addPostalLabel: 'Código postal',
      addCountryLabel: 'País *',
      addSchedLabel: 'Horarios de culto',
      addSchedRow: '+ Agregar horario',
      addSubNameLabel: 'Tu nombre',
      addSubEmailLabel: 'Tu correo (por si hay dudas)',
      cancel: 'Cancelar',
      addSubmit: 'Enviar para verificación',
      addSubmitting: 'Enviando…',
      addSuccessTitle: 'Solicitud recibida',
      addSuccessBody: 'Gracias por colaborar. Revisaremos la dirección, el encargado, las fotos y los horarios de culto antes de publicarla en el mapa oficial.',
      errMissingPin: 'Busca la dirección o haz clic en el mapa para fijar la ubicación exacta de la iglesia.',
      errRequired: 'Completa nombre, dirección, ciudad y país.',
      errTurnstile: 'Completa la verificación de seguridad antes de enviar.',
      errRateLimit: 'Has alcanzado el límite de envíos por hoy. Intenta mañana.',
      errGeneric: 'No pudimos enviar la solicitud en este momento. Intenta de nuevo en unos segundos.',
      footerPrompt: '¿Eres encargado o cambiaron los datos?',
      footerUpdateBtn: 'Actualizar iglesia',
      suggestUpdatePrompt: '¿Cambió el horario de culto, el encargado, la dirección o deseas compartir fotos nuevas?',
      suggestUpdateBtn: 'Sugerir actualización',
      photosLabel: 'Fotografías del templo (opcional)',
      photosDrop: 'Haz clic o arrastra hasta 3 fotos (JPG, PNG o WebP)',
      photosLimitNote: 'Se optimizan automáticamente (máx. 1.5 MB por foto · exterior o fachada)',
      photoTooLarge: 'Una de las fotos supera el límite de 1.5 MB incluso tras comprimirla.',
      photoInvalid: 'Solo se permiten imágenes JPG, PNG o WebP válidas.',
      photoMaxReached: 'Puedes adjuntar hasta 3 fotos por envío.',
      updEyebrow: 'ACTUALIZAR CONGREGACIÓN · VERIFICACIÓN',
      updTitle: 'Sugerir actualización',
      updVerifyNote: 'Los datos actuales están precargados. Modifica solo lo que cambió; ningún dato público cambiará hasta ser verificado.',
      updSelectChurch: 'Congregación a actualizar *',
      updWhatChanged: '¿Qué información cambió?',
      updTypeHours: 'Horarios',
      updTypePastor: 'Encargado / Siervo',
      updTypeAddress: 'Dirección / Mapa',
      updTypePhotos: 'Fotos',
      updTypeOther: 'Otro',
      updRelocateBtn: 'Reubicar pin',
      updPhotosHeading: 'Fotos de la iglesia',
      updPhotosKeep: 'Mantener actuales',
      updPhotosAdd: 'Agregar fotos',
      updPhotosReplace: 'Reemplazar fotos',
      updReasonLabel: 'Nota o motivo del cambio',
      updContactLabel: 'Tu correo o teléfono (opcional)',
      updSubmit: 'Enviar propuesta de cambio',
      updSubmitting: 'Enviando propuesta…',
      updSuccessTitle: 'Propuesta enviada',
      updSuccessBody: 'Gracias por ayudarnos a mantener el directorio al día. Verificaremos los cambios antes de actualizar la ficha pública.',
      errNoChanges: 'Realiza al menos un cambio, adjunta una foto o escribe una nota explicando qué actualizar.',
      errPhotosRequired: 'Adjunta al menos una foto o selecciona «Mantener actuales».',
    },
    en: {
      eyebrow: 'VERIFIED DIRECTORY · EBP',
      title: 'Churches',
      searchPlaceholder: 'Search city, state, or ZIP…',
      nearMe: 'Near Me',
      locating: 'Locating…',
      fitAll: 'Show All',
      layers: 'Layers',
      expand: 'Fullscreen',
      exitExpand: 'Exit',
      showNav: 'Menu',
      showList: 'Churches',
      hideSidebar: 'Hide list',
      sortName: 'A–Z',
      sortNear: 'Nearest',
      allCountries: 'All',
      verifiedSingular: 'verified congregation',
      verifiedPlural: 'verified congregations',
      verifiedBadge: 'Verified congregation',
      backAll: '← All churches',
      directions: 'Route & Directions',
      directionsHide: 'Hide route',
      driving: 'Driving',
      walking: 'Walking',
      routeTitle: 'Estimated route',
      routeSteps: 'Turn-by-turn directions',
      routeError: 'Could not calculate route right now. Open in Apple Maps or Google Maps.',
      openInApp: 'Open in App',
      copy: 'Copy',
      copied: 'Copied!',
      share: 'Share',
      qrPrint: 'QR / Print',
      serviceTimes: 'Service Times',
      today: 'Today',
      happeningNow: 'Happening now',
      nextLabel: 'Next:',
      exploreStreet: 'Explore street (360°)',
      lookAroundTitle: 'Street View · Apple Look Around',
      done: 'Done',
      approxNote: '(approx.)',
      loading: 'Loading verified churches…',
      noMatch: 'No congregations matched your search.',
      liveFallbackTitle: 'Live Cloudflare Directory',
      liveFallbackBody: 'Could not load the directory right now. Try again in a moment or open it in the official app.',
      qrTitle: 'Congregation QR Code',
      qrSub: 'Scan with your camera or inside the Himnario El Buen Pastor app.',
      printSheet: 'Print info sheet',
      copyLink: 'Copy link',
      linkCopied: 'Link copied!',
      tabMap: 'Map',
      tabList: 'List',
      layerStandard: 'Standard',
      layerNight: 'Night',
      layerMuted: 'Muted',
      layerHybrid: 'Hybrid',
      layerSatellite: 'Satellite',
      togglePoi: 'Points of interest',
      toggleScale: 'Distance scale',
      toggleCompass: 'Compass',
      closestFound: 'Closest church:',
      gpsDenied: 'GPS unavailable — using approximate location.',
      expandList: 'Expand list',
      contractList: 'Collapse list',
      expandPanel: 'Expand',
      addChurch: 'Add church',
      addEyebrow: 'OFFICIAL DIRECTORY · VERIFICATION',
      addTitle: 'Suggest a church',
      addVerifyNote: 'Every submitted church is manually reviewed and verified before appearing on the public map.',
      addLocateLabel: '1. Search address or tap map *',
      addLocateBtn: 'Locate',
      addPinHint: 'Search an address or click on the map to place the exact church pin.',
      addPinSet: 'Location pinned:',
      addNameLabel: 'Church / city name *',
      addPastorLabel: 'Pastor / Servant',
      addAddressLabel: 'Street address *',
      addCityLabel: 'City *',
      addStateLabel: 'State / Province',
      addPostalLabel: 'Postal code',
      addCountryLabel: 'Country *',
      addSchedLabel: 'Service times',
      addSchedRow: '+ Add service',
      addSubNameLabel: 'Your name',
      addSubEmailLabel: 'Your email (for follow-up)',
      cancel: 'Cancel',
      addSubmit: 'Submit for verification',
      addSubmitting: 'Submitting…',
      addSuccessTitle: 'Submission received',
      addSuccessBody: 'Thank you for helping! We will review the address, leader, photos, and service times before publishing it to the official map.',
      errMissingPin: 'Search an address or click the map to pin the exact church location.',
      errRequired: 'Please enter church name, address, city, and country.',
      errTurnstile: 'Please complete the security check before submitting.',
      errRateLimit: 'You have reached today’s submission limit. Please try again tomorrow.',
      errGeneric: 'Could not submit right now. Please try again in a moment.',
      footerPrompt: 'Leader or updated church details?',
      footerUpdateBtn: 'Update a church',
      suggestUpdatePrompt: 'Did service hours, the pastor, address, or exterior photos change?',
      suggestUpdateBtn: 'Suggest an update',
      photosLabel: 'Church photos (optional)',
      photosDrop: 'Click or drag up to 3 photos (JPG, PNG, or WebP)',
      photosLimitNote: 'Auto-optimized before upload (max 1.5 MB/photo · exterior or front view)',
      photoTooLarge: 'One of the photos exceeds the 1.5 MB limit even after compression.',
      photoInvalid: 'Only valid JPG, PNG, or WebP images are supported.',
      photoMaxReached: 'You can attach up to 3 photos per submission.',
      updEyebrow: 'UPDATE CONGREGATION · VERIFICATION',
      updTitle: 'Suggest an update',
      updVerifyNote: 'Current details are pre-filled below. Edit only what changed; nothing goes live until manually verified.',
      updSelectChurch: 'Congregation to update *',
      updWhatChanged: 'What changed?',
      updTypeHours: 'Service hours',
      updTypePastor: 'Pastor / Servant',
      updTypeAddress: 'Address / Pin',
      updTypePhotos: 'Photos',
      updTypeOther: 'Other',
      updRelocateBtn: 'Re-locate pin',
      updPhotosHeading: 'Church photos',
      updPhotosKeep: 'Keep current',
      updPhotosAdd: 'Add photos',
      updPhotosReplace: 'Replace photos',
      updReasonLabel: 'Note or reason for update',
      updContactLabel: 'Your email or phone (optional)',
      updSubmit: 'Send update request',
      updSubmitting: 'Sending update…',
      updSuccessTitle: 'Update request sent',
      updSuccessBody: 'Thank you for keeping our directory accurate! We will review your proposed changes before updating the public listing.',
      errNoChanges: 'Please edit at least one field, attach a photo, or add a note describing what changed.',
      errPhotosRequired: 'Please attach at least one photo or choose “Keep current”.',
    },
  };

  let lang = 'es';
  try {
    const saved = localStorage.getItem('ebp_web_lang') || localStorage.getItem('ebp-lang');
    if (saved === 'en' || saved === 'es') lang = saved;
  } catch {}
  const tr = key => (I18N[lang] || I18N.es)[key] || I18N.es[key] || key;

  // ── Formatting & Domain Helpers (matching himnario/utils/*) ────────────
  function churchDisplayName(name, city) {
    const raw = String(name || city || '').trim();
    const cleaned = raw
      .replace(/^(?:IDDV|I\.D\.D\.V\.?|Iglesia\s+de\s+Dios\s+del\s+Dios\s+Vivo(?:,?\s*Columna\s+y\s+Apoyo\s+de\s+la\s+Verdad)?|Iglesia\s+del\s+Dios\s+Vivo(?:,?\s*Columna\s+y\s+Apoyo\s+de\s+la\s+Verdad)?)\s*(?:El\s+Buen\s+Pastor)?\s*[-–—·:,]?\s*/i, '')
      .replace(/^El\s+Buen\s+Pastor\s*[-–—·:,]?\s*/i, '')
      .trim();
    return cleaned || String(city || raw);
  }

  function servantDisplayName(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const cleaned = s.replace(/^(?:(?:Co-?)?Pastor(?:a)?|SDD|S\.D\.D\.|Hno\.?|Hna\.?)\s+/i, '').trim();
    if (/^Hna\.?\s+/i.test(s)) return s;
    return `SDD Hno ${cleaned || s}`;
  }

  function getChurchPhotos(c) {
    const out = [];
    const seen = new Set();
    const add = u => {
      if (typeof u !== 'string') return;
      const trimmed = u.trim();
      if (!/^https?:\/\//i.test(trimmed) || seen.has(trimmed)) return;
      seen.add(trimmed);
      out.push(trimmed);
    };
    if (Array.isArray(c?.photos)) c.photos.forEach(add);
    if (Array.isArray(c?.photoUrls)) c.photoUrls.forEach(add);
    if (c?.photoUrl) add(c.photoUrl);
    return out;
  }

  // Exact port of himnario/utils/churchSchedule.ts
  const DAY_INDEX = {
    domingo: 0, domingos: 0, sunday: 0, sundays: 0,
    lunes: 1, monday: 1, mondays: 1,
    martes: 2, tuesday: 2, tuesdays: 2,
    miercoles: 3, wednesday: 3, wednesdays: 3,
    jueves: 4, thursday: 4, thursdays: 4,
    viernes: 5, friday: 5, fridays: 5,
    sabado: 6, sabados: 6, saturday: 6, saturdays: 6,
  };
  const DAY_SHORT_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const DAY_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const fold = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const TIME_RE = '(\\d{1,2})(?::(\\d{2}))?\\s*([AaPp])\\.?\\s*[Mm]\\.?';
  const SEG_RE = new RegExp(`^(\\S+)\\s+${TIME_RE}(?:\\s*[–—-]\\s*${TIME_RE})?\\s*(?:\\((.+)\\))?$`);

  function clockFmt(h, m) { return `${Number(h)}:${m || '00'}`; }
  function toMins(h, m, p) { return ((Number(h) % 12) + (p.toLowerCase() === 'p' ? 12 : 0)) * 60 + Number(m || 0); }
  function meridiem(p) { return p.toLowerCase() === 'a' ? 'AM' : 'PM'; }

  function parseServiceTimes(text) {
    if (!text) return [];
    const segs = String(text).split(/\s*[·•;\n|]\s*/).map(s => s.trim()).filter(Boolean);
    const rows = [];
    for (const seg of segs) {
      const m = SEG_RE.exec(seg);
      if (!m) {
        const idx = seg.indexOf(' ');
        rows.push({
          day: idx > 0 ? seg.slice(0, idx) : seg,
          dayIndex: -1,
          time: idx > 0 ? seg.slice(idx + 1) : '',
          note: null,
          start: -1,
          end: null,
          startClock: '',
        });
        continue;
      }
      const [, day, h1, m1, p1, h2, m2, p2, note] = m;
      const cleanDay = day.replace(/[:,]$/, '');
      const dayIndex = DAY_INDEX[fold(cleanDay)] ?? -1;
      const startClock = `${clockFmt(h1, m1)} ${meridiem(p1)}`;
      let time = startClock;
      if (h2 && p2) {
        time = meridiem(p1) === meridiem(p2)
          ? `${clockFmt(h1, m1)} – ${clockFmt(h2, m2)} ${meridiem(p2)}`
          : `${clockFmt(h1, m1)} ${meridiem(p1)} – ${clockFmt(h2, m2)} ${meridiem(p2)}`;
      }
      rows.push({
        day: cleanDay,
        dayIndex,
        time,
        note: note ? note.trim() : null,
        start: toMins(h1, m1, p1),
        end: h2 && p2 ? toMins(h2, m2, p2) : null,
        startClock,
      });
    }
    return rows;
  }

  function getNextServiceSummary(rows, now = new Date()) {
    const valid = (rows || []).filter(r => r.dayIndex >= 0 && r.start >= 0);
    if (!valid.length) return null;
    const nowDay = now.getDay();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const weekMin = 7 * 1440;
    const nowTotal = nowDay * 1440 + nowMin;

    let best = null;
    for (const row of valid) {
      const isSameDay = row.dayIndex === nowDay;
      const endMin = row.end != null ? row.end : row.start + 90;
      if (isSameDay && nowMin >= row.start && nowMin <= endMin) {
        return { row, isToday: true, isNow: true, dayShortEs: DAY_SHORT_ES[row.dayIndex], dayShortEn: DAY_SHORT_EN[row.dayIndex], startClock: row.startClock };
      }
      const startTotal = row.dayIndex * 1440 + row.start;
      let delta = startTotal - nowTotal;
      if (delta < 0) delta += weekMin;
      if (!best || delta < best.delta) {
        best = { row, delta, isToday: isSameDay && nowMin < row.start, isNow: false };
      }
    }
    if (!best) return null;
    return {
      row: best.row,
      isToday: best.isToday,
      isNow: false,
      dayShortEs: DAY_SHORT_ES[best.row.dayIndex],
      dayShortEn: DAY_SHORT_EN[best.row.dayIndex],
      startClock: best.row.startClock,
    };
  }

  // Exact port of himnario/utils/churchMapUtils.ts
  function haversineMiles(a, b) {
    if (!a || !b) return Infinity;
    const R = 3958.7613;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const s1 = Math.sin(dLat / 2);
    const s2 = Math.sin(dLng / 2);
    const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function formatDistance(miles) {
    if (!Number.isFinite(miles)) return '';
    const km = miles * 1.60934;
    if (miles < 0.2) return '< 0.2 mi (< 0.3 km)';
    const one = v => (v < 10 ? v.toFixed(1) : String(Math.round(v)));
    return `${one(miles)} mi (${one(km)} km)`;
  }

  function formatDriveTime(seconds) {
    const totalMins = Math.max(1, Math.round(seconds / 60));
    if (totalMins < 60) return `${totalMins} min`;
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return mins === 0 ? `${hours} hr` : `${hours} hr ${mins} min`;
  }

  function formatDrivingEstimate(distanceMeters, travelSeconds) {
    const miles = distanceMeters / 1609.344;
    return `${formatDistance(miles)} · ${formatDriveTime(travelSeconds)}`;
  }

  function nearestIndex(from, list) {
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < list.length; i++) {
      const lat = Number(list[i].lat);
      const lng = Number(list[i].lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      const d = haversineMiles(from, { lat, lng });
      if (d < bestDist) { bestDist = d; best = i; }
    }
    return best;
  }

  function mapHandoffUrls(c) {
    const q = encodeURIComponent([c.address, c.city, c.state, c.postalCode, c.country].filter(Boolean).join(', ') || c.name);
    const hasLL = Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng));
    const ll = hasLL ? `${Number(c.lat)},${Number(c.lng)}` : '';
    return {
      apple: hasLL ? `https://maps.apple.com/?daddr=${ll}&q=${q}` : `https://maps.apple.com/?q=${q}`,
      google: hasLL ? `https://www.google.com/maps/dir/?api=1&destination=${ll}` : `https://www.google.com/maps/search/?api=1&query=${q}`,
      waze: hasLL ? `https://waze.com/ul?ll=${ll}&navigate=yes` : `https://waze.com/ul?q=${q}`,
    };
  }

  // ── MapKit JS v5 Token + Readiness ─────────────────────────────────────
  let mkReadyResolve = null;
  const mkReadyPromise = new Promise(resolve => {
    mkReadyResolve = resolve;
    if (typeof window.mapkit !== 'undefined') resolve(window.mapkit);
  });
  const prevCb = window.ebpOnMapKitReady;
  window.ebpOnMapKitReady = () => {
    if (typeof prevCb === 'function') try { prevCb(); } catch {}
    if (mkReadyResolve) mkReadyResolve(window.mapkit);
  };

  function waitForMapKit(timeoutMs = 5500) {
    if (typeof window.mapkit !== 'undefined') return Promise.resolve(window.mapkit);
    return Promise.race([
      mkReadyPromise,
      new Promise(r => setTimeout(() => r(window.mapkit || null), timeoutMs)),
    ]);
  }

  async function fetchMapKitToken() {
    try {
      const localTok = localStorage.getItem('ebp_mapkit_preview_token');
      if (localTok && localTok.split('.').length === 3) return localTok;
    } catch {}
    if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
      try {
        const r = await fetch('/__local_mapkit_token');
        if (r.ok) {
          const d = await r.json();
          if (d?.token && d.token.split('.').length === 3) return d.token;
        }
      } catch {}
    }
    try {
      const r = await fetch(API_BASE + '/mapkit/token', { mode: 'cors' });
      if (!r.ok) return null;
      const d = await r.json();
      return (d?.token && d.token.split('.').length === 3) ? d.token : null;
    } catch {
      return null;
    }
  }

  let mkInitPromise = null;
  function ensureMapKit(mk, initialToken) {
    if (mkInitPromise) return mkInitPromise;
    mkInitPromise = (async () => {
      let usedInitial = false;
      mk.init({
        authorizationCallback: async done => {
          if (!usedInitial && initialToken) { usedInitial = true; done(initialToken); return; }
          const fresh = await fetchMapKitToken();
          if (fresh) done(fresh);
        },
        language: lang === 'en' ? 'en-US' : 'es-MX',
      });
      if (typeof mk.importLibrary === 'function') {
        await Promise.all([
          mk.importLibrary('map').catch(() => {}),
          mk.importLibrary('annotations').catch(() => {}),
          mk.importLibrary('services').catch(() => {}),
          mk.importLibrary('look-around').catch(() => {}),
        ]);
      }
      return mk;
    })();
    return mkInitPromise;
  }

  // ── Auto-Hide Top Navbar on Scroll Down + Top-Edge Hover (Option A) ───
  function initChurchesAutoHideNav() {
    let lastY = window.scrollY || 0;
    let ticking = false;

    const setHidden = hide => {
      document.body.classList.toggle('is-nav-hidden', hide);
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        if (document.body.classList.contains('is-map-expanded')) {
          setHidden(true);
          return;
        }
        const y = window.scrollY || 0;
        if (y <= 14) {
          setHidden(false);
        } else if (y > 24 && y > lastY + 2) {
          setHidden(true);
        } else if (y < lastY - 12) {
          setHidden(false);
        }
        lastY = y;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('mousemove', e => {
      if (e.clientY <= 16 && document.body.classList.contains('is-nav-hidden') && !document.body.classList.contains('is-map-expanded')) {
        setHidden(false);
      }
    }, { passive: true });

    return { setHidden };
  }

  // ── Main Churches Pro Controller ───────────────────────────────────────
  async function initChurchesPro() {
    const box = document.getElementById('ch-ios-map');
    const shell = document.querySelector('.ch-split-shell');
    if (!box || !shell) return;

    const navCtrl = initChurchesAutoHideNav();

    // State
    let churches = [];
    let loaded = false;
    let loadErr = false;
    const urlParams = new URLSearchParams(location.search);
    const pathMatch = (location.pathname || '').match(/^\/churches\/([^\/]+)\/?$/i);
    let selectedId = (urlParams.get('id') || (pathMatch ? decodeURIComponent(pathMatch[1]) : '')).trim();
    const wantsInitialUpdate = urlParams.get('update') === '1';
    let openUpdateModalFn = null;
    let selectedCountry = 'ALL';
    let sortMode = 'default'; // 'default' | 'nearest'
    let query = '';
    let userCoords = null; // { lat, lng, exact: boolean }
    let viewerCoords = null; // Cloudflare edge fallback { lat, lng }
    let routeOverlay = null;
    let activeRouteData = null; // { churchId, mode, distanceMeters, travelSeconds, steps, polylineCoords }
    let routeMode = 'driving'; // 'driving' | 'walking'
    let routeVisible = false;
    let activeLookAroundPreview = null;
    let activeLookAroundFull = null;
    let lightboxPhotos = [];
    let lightboxIdx = 0;
    let qrChurch = null;
    let sidebarCollapsed = false;
    let sidebarMinimized = false;
    let sidebarWide = false;
    let customSheetWidth = 408;
    let currentLayer = document.body.classList.contains('dark') ? 'night3d' : 'standard';
    let userExplicitLayer = false;

    const directionsCache = new Map();

    // DOM handles
    const floatSheet = document.getElementById('ch-float-sheet');
    const sheetHead = document.querySelector('.ch-sheet-head');
    const sheetMiniBar = document.getElementById('ch-sheet-mini-bar');
    const miniCountEl = document.getElementById('ch-mini-count');
    const sheetResizer = document.getElementById('ch-sheet-resizer');
    const sheetMinBtn = document.getElementById('ch-sheet-min');
    const sheetRestoreBtn = document.getElementById('ch-sheet-restore');
    const sheetWideBtn = document.getElementById('ch-sheet-wide');
    const mobileSheetToggleBtn = document.getElementById('ch-mobile-sheet-toggle');
    const listWrap = document.getElementById('ch-list-pane');
    const detailWrap = document.getElementById('ch-detail-pane');
    const chipsEl = document.getElementById('ch-chips');
    const searchEl = document.getElementById('ch-search');
    const countEl = document.getElementById('ch-count');
    const nearBtn = document.querySelector('[data-map-locate]');
    const fitBtn = document.querySelector('[data-map-fit]');
    const expandBtn = document.querySelector('[data-map-expand]');
    const collapseBtn = null;
    const reopenBtn = null;
    const sheetFooter = document.getElementById('ch-sheet-footer');
    const pop = box.querySelector('.ch-layers-popover');
    const toggleLayersBtn = box.querySelector('[data-layers-toggle]');
    const closeLayersBtn = box.querySelector('[data-layers-close]');
    const layerBtns = [...box.querySelectorAll('[data-layer-pick]')];
    const poiToggle = document.getElementById('ch-toggle-poi');
    const scaleToggle = document.getElementById('ch-toggle-scale');
    const compassToggle = document.getElementById('ch-toggle-compass');
    const statusToast = document.getElementById('ch-map-toast');

    const el = (tag, cls, txt) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (txt !== undefined && txt !== null) n.textContent = String(txt);
      return n;
    };

    let toastTimer = null;
    function showToast(msg) {
      if (!statusToast || !msg) return;
      statusToast.textContent = msg;
      statusToast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { statusToast.hidden = true; }, 3400);
    }

    // ── Initialize Map Engine (Apple MapKit JS v5 primary, MapLibre fallback) ──
    const canvas = box.querySelector('.ios-map-canvas');
    let mk = null;
    let map = null;
    let mlMap = null;
    let annotationsById = new Map();
    let userAnnotation = null;
    let mlMarkers = [];

    const [token, loadedMk] = await Promise.all([fetchMapKitToken(), waitForMapKit(5500)]);
    if (token && loadedMk) {
      try {
        mk = await ensureMapKit(loadedMk, token);
      } catch {
        mk = null;
      }
    }

    const calcApplePadding = () => {
      if (window.innerWidth > 960 && !sidebarCollapsed && !sidebarMinimized) {
        const w = floatSheet ? Math.round(floatSheet.getBoundingClientRect().width) : customSheetWidth;
        return new mk.Padding(18, 18, 18, Math.max(340, Math.min(720, (w || customSheetWidth) + 26)));
      }
      return new mk.Padding(16, 16, 16, 16);
    };

    const MAP_TYPES = mk ? (mk.Map?.MapTypes || mk.MapType || { Standard: 'standard', MutedStandard: 'mutedStandard', Hybrid: 'hybrid', Satellite: 'satellite' }) : null;
    const COLOR_SCHEMES = mk ? (mk.Map?.ColorSchemes || mk.ColorScheme || { Light: 'light', Dark: 'dark' }) : null;
    const VIS = mk ? (mk.FeatureVisibility || { Hidden: 'hidden', Adaptive: 'adaptive', Visible: 'visible' }) : null;

    if (mk && typeof mk.Map === 'function') {
      map = new mk.Map(canvas, {
        center: new mk.Coordinate(36.7, -119.5),
        region: new mk.CoordinateRegion(new mk.Coordinate(36.7, -119.5), new mk.CoordinateSpan(6.5, 6.5)),
        padding: calcApplePadding(),
        mapType: MAP_TYPES.Standard,
        colorScheme: currentLayer === 'night3d' ? COLOR_SCHEMES.Dark : COLOR_SCHEMES.Light,
        showsCompass: VIS.Visible,
        showsMapTypeControl: false,
        showsZoomControl: false,
        showsScale: VIS.Visible,
        showsPointsOfInterest: true,
        isRotationEnabled: true,
        isScrollEnabled: true,
        isZoomEnabled: true,
      });
      box.dataset.mapEngine = 'apple-mapkit';

      // Smooth Cursor-Anchored Mouse-Wheel Zoom (like Apple Maps Web)
      canvas.addEventListener('wheel', e => {
        if (!map || !mk) return;
        if (Math.abs(e.deltaY) < 0.01) return;
        e.preventDefault();
        let dy = e.deltaY;
        if (e.deltaMode === 1) dy *= 28;
        else if (e.deltaMode === 2) dy *= 240;
        const clamped = Math.max(-180, Math.min(180, dy));
        const scale = Math.exp(clamped * (e.ctrlKey ? 0.0085 : 0.0026));
        const curRegion = map.region;
        const nextLatD = Math.max(0.0008, Math.min(110, curRegion.span.latitudeDelta * scale));
        const nextLngD = Math.max(0.0008, Math.min(170, curRegion.span.longitudeDelta * scale));
        const ratioLat = nextLatD / curRegion.span.latitudeDelta;
        const ratioLng = nextLngD / curRegion.span.longitudeDelta;

        let nextCenter = curRegion.center;
        try {
          const anchor = map.convertPointOnPageToCoordinate(new DOMPoint(e.pageX, e.pageY));
          if (anchor && Number.isFinite(anchor.latitude) && Number.isFinite(anchor.longitude)) {
            const newLat = anchor.latitude + (curRegion.center.latitude - anchor.latitude) * ratioLat;
            const newLng = anchor.longitude + (curRegion.center.longitude - anchor.longitude) * ratioLng;
            if (Math.abs(newLat) <= 85 && Math.abs(newLng) <= 180) {
              nextCenter = new mk.Coordinate(newLat, newLng);
            }
          }
        } catch {}

        map.setRegionAnimated(
          new mk.CoordinateRegion(nextCenter, new mk.CoordinateSpan(nextLatD, nextLngD)),
          false,
        );
      }, { passive: false });

      // Built-in clustering visual (for future scale to 20+ churches!)
      map.annotationForCluster = cluster => new mk.Annotation(cluster.coordinate, () => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ebp-cluster-bubble';
        b.textContent = String(cluster.memberAnnotations.length);
        b.addEventListener('click', e => {
          e.stopPropagation();
          map.showItems(cluster.memberAnnotations, { animate: true, padding: calcApplePadding() });
        });
        return b;
      });

      window.addEventListener('resize', () => {
        if (map) map.padding = calcApplePadding();
      }, { passive: true });
    } else if (typeof window.maplibregl !== 'undefined' && canvas) {
      // Seamless MapLibre + OpenFreeMap fallback
      mlMap = new window.maplibregl.Map({
        container: canvas,
        style: currentLayer === 'night3d' ? 'https://tiles.openfreemap.org/styles/fiord' : 'https://tiles.openfreemap.org/styles/liberty',
        center: [-119.5, 36.7],
        zoom: 6,
        scrollZoom: true,
        attributionControl: { compact: true },
      });
      box.dataset.mapEngine = 'maplibre-fallback';
    }

    // ── Layer & Display Controls ──
    function applyLayer(key, explicit) {
      if (explicit) userExplicitLayer = (key !== 'standard' && key !== 'night3d');
      currentLayer = key;
      const isDarkChrome = key === 'night3d' || key === 'hybrid' || key === 'satellite' || (key === 'muted' && document.body.classList.contains('dark'));
      box.classList.toggle('is-dark-chrome', isDarkChrome);
      layerBtns.forEach(b => b.classList.toggle('is-selected', b.dataset.layerPick === key));

      if (map && MAP_TYPES && COLOR_SCHEMES) {
        if (key === 'hybrid') {
          map.mapType = MAP_TYPES.Hybrid;
        } else if (key === 'satellite') {
          map.mapType = MAP_TYPES.Satellite;
        } else if (key === 'muted') {
          map.mapType = MAP_TYPES.MutedStandard || MAP_TYPES.Standard;
          map.colorScheme = document.body.classList.contains('dark') ? COLOR_SCHEMES.Dark : COLOR_SCHEMES.Light;
        } else if (key === 'night3d') {
          map.mapType = MAP_TYPES.Standard;
          map.colorScheme = COLOR_SCHEMES.Dark;
        } else {
          map.mapType = MAP_TYPES.Standard;
          map.colorScheme = COLOR_SCHEMES.Light;
        }
      } else if (mlMap) {
        if (key === 'hybrid' || key === 'satellite') {
          mlMap.setStyle({
            version: 8,
            sources: { esri: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256 } },
            layers: [{ id: 'esri', type: 'raster', source: 'esri' }],
          });
        } else {
          mlMap.setStyle(key === 'night3d' ? 'https://tiles.openfreemap.org/styles/fiord' : 'https://tiles.openfreemap.org/styles/liberty');
        }
      }
    }

    applyLayer(currentLayer, false);

    new MutationObserver(() => {
      if (userExplicitLayer && (currentLayer === 'hybrid' || currentLayer === 'satellite')) return;
      if (currentLayer === 'muted') { applyLayer('muted', false); return; }
      const want = document.body.classList.contains('dark') ? 'night3d' : 'standard';
      if (want !== currentLayer) applyLayer(want, false);
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    toggleLayersBtn?.addEventListener('click', () => { if (pop) pop.hidden = !pop.hidden; });
    closeLayersBtn?.addEventListener('click', () => { if (pop) pop.hidden = true; });
    layerBtns.forEach(b => b.addEventListener('click', () => applyLayer(b.dataset.layerPick, true)));

    poiToggle?.addEventListener('change', () => {
      if (map) map.showsPointsOfInterest = poiToggle.checked;
    });
    scaleToggle?.addEventListener('change', () => {
      if (map && VIS) map.showsScale = scaleToggle.checked ? VIS.Visible : VIS.Hidden;
    });
    compassToggle?.addEventListener('change', () => {
      if (map && VIS) map.showsCompass = compassToggle.checked ? VIS.Visible : VIS.Hidden;
    });

    box.querySelector('[data-map-zoom="in"]')?.addEventListener('click', () => {
      if (map && mk) {
        const r = map.region;
        map.setRegionAnimated(new mk.CoordinateRegion(r.center, new mk.CoordinateSpan(r.span.latitudeDelta * 0.52, r.span.longitudeDelta * 0.52)), true);
      } else if (mlMap) mlMap.zoomIn({ duration: 240 });
    });
    box.querySelector('[data-map-zoom="out"]')?.addEventListener('click', () => {
      if (map && mk) {
        const r = map.region;
        map.setRegionAnimated(new mk.CoordinateRegion(r.center, new mk.CoordinateSpan(Math.min(120, r.span.latitudeDelta * 1.85), Math.min(180, r.span.longitudeDelta * 1.85))), true);
      } else if (mlMap) mlMap.zoomOut({ duration: 240 });
    });

    // ── Sidebar Minimize / Wide / Drag-Resize & Browser Fullscreen ──
    function setSidebarCollapsed(collapsed) {
      setSidebarMinimized(collapsed);
    }
    function setSidebarMinimized(min) {
      sidebarMinimized = min;
      sidebarCollapsed = min;
      shell.classList.toggle('is-sheet-minimized', min);
      if (sheetMiniBar) sheetMiniBar.hidden = !min;
      if (map && mk) map.padding = calcApplePadding();
    }
    function setSidebarWide(wide) {
      sidebarWide = wide;
      customSheetWidth = wide ? 560 : 408;
      if (floatSheet) floatSheet.style.setProperty('--ch-sheet-width', `${customSheetWidth}px`);
      shell.classList.toggle('is-sheet-wide', wide);
      if (sheetWideBtn) {
        sheetWideBtn.setAttribute('aria-pressed', String(wide));
        const expIco = sheetWideBtn.querySelector('.ch-ico-wide-expand');
        const shrIco = sheetWideBtn.querySelector('.ch-ico-wide-shrink');
        if (expIco) expIco.hidden = wide;
        if (shrIco) shrIco.hidden = !wide;
      }
      if (map && mk) setTimeout(() => { map.padding = calcApplePadding(); }, 230);
    }

    sheetMinBtn?.addEventListener('click', () => setSidebarMinimized(true));
    sheetRestoreBtn?.addEventListener('click', () => setSidebarMinimized(false));
    sheetWideBtn?.addEventListener('click', () => setSidebarWide(!sidebarWide));

    // Draggable right-edge resize handle (Desktop)
    if (sheetResizer && floatSheet) {
      let resizing = false;
      let startX = 0;
      let startW = 408;
      sheetResizer.addEventListener('pointerdown', e => {
        if (window.innerWidth <= 960 || e.button !== 0) return;
        resizing = true;
        startX = e.clientX;
        startW = floatSheet.getBoundingClientRect().width;
        floatSheet.classList.add('is-resizing');
        sheetResizer.setPointerCapture(e.pointerId);
      });
      sheetResizer.addEventListener('pointermove', e => {
        if (!resizing) return;
        const maxW = Math.min(680, Math.round(shell.getBoundingClientRect().width * 0.62));
        const nextW = Math.max(320, Math.min(maxW, Math.round(startW + (e.clientX - startX))));
        customSheetWidth = nextW;
        floatSheet.style.setProperty('--ch-sheet-width', `${nextW}px`);
        sidebarWide = nextW >= 500;
        shell.classList.toggle('is-sheet-wide', sidebarWide);
        if (sheetWideBtn) sheetWideBtn.setAttribute('aria-pressed', String(sidebarWide));
      });
      const finishResize = () => {
        if (!resizing) return;
        resizing = false;
        floatSheet.classList.remove('is-resizing');
        if (map && mk) map.padding = calcApplePadding();
      };
      sheetResizer.addEventListener('pointerup', finishResize);
      sheetResizer.addEventListener('pointercancel', finishResize);
    }

    // Mobile Expand / Contract Sheet Toggle
    mobileSheetToggleBtn?.addEventListener('click', () => {
      const next = !shell.classList.contains('is-mobile-sheet-expanded');
      shell.classList.toggle('is-mobile-sheet-expanded', next);
      mobileSheetToggleBtn.setAttribute('aria-expanded', String(next));
      const lbl = mobileSheetToggleBtn.querySelector('[data-mobile-toggle-label]');
      if (lbl) lbl.textContent = tr(next ? 'contractList' : 'expandList');
    });

    // Real Browser Fullscreen API (with smooth CSS viewport fallback on iOS Safari)
    function syncFullscreenUI(active) {
      document.body.classList.toggle('is-map-expanded', active);
      navCtrl.setHidden(active);
      if (expandBtn) {
        expandBtn.setAttribute('aria-pressed', String(active));
        expandBtn.setAttribute('aria-label', tr(active ? 'exitExpand' : 'expand'));
        expandBtn.title = tr(active ? 'exitExpand' : 'expand');
        const enterIco = expandBtn.querySelector('.ch-ico-fs-enter');
        const exitIco = expandBtn.querySelector('.ch-ico-fs-exit');
        const lbl = expandBtn.querySelector('[data-fs-label]');
        if (enterIco) enterIco.hidden = active;
        if (exitIco) exitIco.hidden = !active;
        if (lbl) lbl.textContent = tr(active ? 'exitExpand' : 'expand');
      }
      if (map && mk) setTimeout(() => { map.padding = calcApplePadding(); }, 280);
    }

    expandBtn?.addEventListener('click', async () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      const isActive = Boolean(fsEl) || document.body.classList.contains('is-map-expanded');
      if (isActive) {
        if (fsEl) {
          try { await (document.exitFullscreen?.() || document.webkitExitFullscreen?.()); } catch {}
        }
        syncFullscreenUI(false);
      } else {
        const reqFs = shell.requestFullscreen || shell.webkitRequestFullscreen;
        if (typeof reqFs === 'function') {
          try {
            await reqFs.call(shell);
            syncFullscreenUI(true);
            return;
          } catch {}
        }
        syncFullscreenUI(true);
      }
    });

    const onFsChange = () => {
      const fsActive = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      syncFullscreenUI(fsActive);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);

    // ── Mobile Mapa | Lista Mode Toggle ──
    const mobileModeBtns = [...document.querySelectorAll('[data-mobile-mode]')];
    function setMobileMode(mode) {
      shell.classList.toggle('mobile-mode-list', mode === 'list');
      shell.classList.toggle('mobile-mode-map', mode === 'map');
      mobileModeBtns.forEach(b => {
        const on = b.dataset.mobileMode === mode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
    mobileModeBtns.forEach(b => b.addEventListener('click', () => setMobileMode(b.dataset.mobileMode)));

    // ── Map Pins, User Dot & Route Overlay ──
    function clearRouteOverlay() {
      if (routeOverlay && map) {
        try { map.removeOverlay(routeOverlay); } catch {}
      }
      routeOverlay = null;
      routeVisible = false;
    }

    function updateUserDot(coords) {
      if (!map || !mk || !coords) return;
      if (userAnnotation) {
        try { map.removeAnnotation(userAnnotation); } catch {}
        userAnnotation = null;
      }
      userAnnotation = new mk.Annotation(new mk.Coordinate(coords.lat, coords.lng), () => {
        const wrap = document.createElement('div');
        wrap.className = 'ch-user-dot-wrap';
        wrap.setAttribute('aria-label', tr('nearMe'));
        wrap.innerHTML = '<span class="ch-user-dot-pulse"></span><span class="ch-user-dot-core"></span>';
        return wrap;
      }, { collisionMode: mk.Annotation.CollisionMode?.None });
      map.addAnnotation(userAnnotation);
    }

    function fitAllChurches() {
      if (map && mk) {
        const items = [...annotationsById.values()].map(x => x.ann);
        if (userAnnotation) items.push(userAnnotation);
        if (items.length) {
          const leftPad = window.innerWidth > 960 && !sidebarCollapsed
            ? Math.max(440, (customSheetWidth || 408) + 46)
            : 56;
          const pad = window.innerWidth > 960
            ? new mk.Padding(78, 96, 98, leftPad)
            : new mk.Padding(56, 60, 74, 56);
          map.showItems(items, { animate: true, padding: pad });
        }
      } else if (mlMap && mlMarkers.length) {
        const bounds = new window.maplibregl.LngLatBounds();
        churches.forEach(c => { if (Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))) bounds.extend([Number(c.lng), Number(c.lat)]); });
        if (!bounds.isEmpty()) mlMap.fitBounds(bounds, { padding: 70, maxZoom: 11, duration: 480 });
      }
    }
    fitBtn?.addEventListener('click', fitAllChurches);

    function renderMapPins(list) {
      if (map && mk) {
        map.removeAnnotations([...annotationsById.values()].map(x => x.ann));
        annotationsById.clear();
        const anns = list
          .filter(c => Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng)))
          .map(c => {
            const isSel = c.id === selectedId;
            const ann = new mk.Annotation(new mk.Coordinate(Number(c.lat), Number(c.lng)), () => {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'ebp-pin-marker' + (isSel ? ' is-selected' : '');
              btn.setAttribute('aria-label', churchDisplayName(c.name, c.city));
              const im = document.createElement('img');
              im.src = `${PIN_BASE}${isSel ? 'church-pin-selected@3x.png' : 'church-pin@3x.png'}`;
              im.alt = '';
              btn.appendChild(im);
              btn.addEventListener('click', e => { e.stopPropagation(); selectChurch(c); });
              return btn;
            }, {
              anchorOffset: new DOMPoint(0, -17),
              clusteringIdentifier: list.length >= 6 ? 'ebp-churches' : null,
            });
            annotationsById.set(c.id, { ann, church: c });
            return ann;
          });
        if (anns.length) map.addAnnotations(anns);
        if (!selectedId && anns.length) fitAllChurches();
      } else if (mlMap) {
        mlMarkers.forEach(m => m.remove());
        mlMarkers = [];
        list.filter(c => Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))).forEach(c => {
          const isSel = c.id === selectedId;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ebp-pin-marker' + (isSel ? ' is-selected' : '');
          const im = document.createElement('img');
          im.src = `${PIN_BASE}${isSel ? 'church-pin-selected@3x.png' : 'church-pin@3x.png'}`;
          im.alt = '';
          btn.appendChild(im);
          btn.addEventListener('click', e => { e.stopPropagation(); selectChurch(c); });
          const m = new window.maplibregl.Marker({ element: btn, anchor: 'bottom' })
            .setLngLat([Number(c.lng), Number(c.lat)])
            .addTo(mlMap);
          mlMarkers.push(m);
        });
      }
    }

    function focusChurch(c, includeUser = false) {
      if (!c) return;
      const lat = Number(c.lat), lng = Number(c.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      if (map && mk) {
        if (includeUser && userAnnotation && annotationsById.has(c.id)) {
          const pad = window.innerWidth > 960 && !sidebarCollapsed
            ? new mk.Padding(72, 72, 72, 468)
            : new mk.Padding(56, 56, 56, 56);
          map.showItems([userAnnotation, annotationsById.get(c.id).ann], { animate: true, padding: pad });
        } else {
          map.setRegionAnimated(new mk.CoordinateRegion(new mk.Coordinate(lat, lng), new mk.CoordinateSpan(0.018, 0.018)), true);
        }
      } else if (mlMap) {
        mlMap.flyTo({ center: [lng, lat], zoom: 13.5, duration: 550 });
      }
    }

    // ── Real Apple MapKit JS Directions (Cached per session!) ──
    function activeOrigin() {
      return userCoords || viewerCoords || null;
    }

    async function fetchRoute(origin, church, mode = 'driving') {
      if (!mk || typeof mk.Directions !== 'function' || !origin || !church) return null;
      const lat = Number(church.lat), lng = Number(church.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      const key = `${origin.lat.toFixed(3)},${origin.lng.toFixed(3)}:${church.id}:${mode}`;
      if (directionsCache.has(key)) return directionsCache.get(key);
      try {
        const cachedRaw = sessionStorage.getItem('ebp_dir_' + key);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          directionsCache.set(key, parsed);
          return parsed;
        }
      } catch {}

      const transportType = mode === 'walking'
        ? (mk.Directions.Transport?.Walking || 'Walking')
        : (mk.Directions.Transport?.Automobile || 'Automobile');

      const result = await new Promise(resolve => {
        const dir = new mk.Directions({ language: lang === 'en' ? 'en-US' : 'es-MX' });
        dir.route({
          origin: new mk.Coordinate(origin.lat, origin.lng),
          destination: new mk.Coordinate(lat, lng),
          transportType,
        }, (err, data) => {
          if (err || !data?.routes?.length) { resolve(null); return; }
          const r = data.routes[0];
          const polyCoords = [];
          if (r.polyline?.points) {
            r.polyline.points.forEach(pt => polyCoords.push([pt.latitude, pt.longitude]));
          } else if (Array.isArray(r.path)) {
            r.path.forEach(seg => (Array.isArray(seg) ? seg : [seg]).forEach(pt => {
              if (pt && Number.isFinite(pt.latitude)) polyCoords.push([pt.latitude, pt.longitude]);
            }));
          }
          const steps = (r.steps || []).map(st => ({
            instructions: st.instructions || '',
            distance: st.distance || 0,
          })).filter(st => st.instructions);
          resolve({
            churchId: church.id,
            mode,
            distanceMeters: r.distance,
            travelSeconds: r.expectedTravelTime,
            steps,
            polyCoords,
          });
        });
      });

      if (result) {
        directionsCache.set(key, result);
        try { sessionStorage.setItem('ebp_dir_' + key, JSON.stringify(result)); } catch {}
      }
      return result;
    }

    function drawRouteOnMap(routeData) {
      clearRouteOverlay();
      if (!map || !mk || !routeData?.polyCoords?.length) return;
      const pts = routeData.polyCoords.map(([la, ln]) => new mk.Coordinate(la, ln));
      const style = new mk.Style({
        lineWidth: 5.5,
        lineJoin: 'round',
        lineCap: 'round',
        strokeColor: document.body.classList.contains('dark') ? '#60a5fa' : '#6e1619',
        strokeOpacity: 0.92,
      });
      routeOverlay = new mk.PolylineOverlay(pts, { style });
      map.addOverlay(routeOverlay);
      routeVisible = true;
      const pad = window.innerWidth > 960 && !sidebarCollapsed
        ? new mk.Padding(68, 68, 68, 468)
        : new mk.Padding(50, 50, 50, 50);
      map.showItems([routeOverlay], { animate: true, padding: pad });
    }

    // ── Lightbox Modal (Fullscreen Church Photos) ──
    const lbDialog = document.getElementById('ch-lightbox-dialog');
    const lbImg = document.getElementById('ch-lb-img');
    const lbCount = document.getElementById('ch-lb-count');
    const lbPrev = document.getElementById('ch-lb-prev');
    const lbNext = document.getElementById('ch-lb-next');
    const lbClose = document.getElementById('ch-lb-close');

    function syncLightbox() {
      if (!lightboxPhotos.length || !lbImg) return;
      lbImg.src = lightboxPhotos[lightboxIdx];
      if (lbCount) lbCount.textContent = `${lightboxIdx + 1} / ${lightboxPhotos.length}`;
      const multi = lightboxPhotos.length > 1;
      if (lbPrev) lbPrev.hidden = !multi;
      if (lbNext) lbNext.hidden = !multi;
    }
    function openLightbox(photos, idx) {
      if (!lbDialog || !photos.length) return;
      lightboxPhotos = photos;
      lightboxIdx = Math.max(0, Math.min(idx, photos.length - 1));
      syncLightbox();
      lbDialog.showModal ? lbDialog.showModal() : lbDialog.setAttribute('open', '');
    }
    lbPrev?.addEventListener('click', () => { lightboxIdx = (lightboxIdx - 1 + lightboxPhotos.length) % lightboxPhotos.length; syncLightbox(); });
    lbNext?.addEventListener('click', () => { lightboxIdx = (lightboxIdx + 1) % lightboxPhotos.length; syncLightbox(); });
    lbClose?.addEventListener('click', () => lbDialog?.close?.());
    lbDialog?.addEventListener('click', e => { if (e.target === lbDialog) lbDialog.close?.(); });

    // ── Fullscreen Apple Look Around Modal ──
    const laDialog = document.getElementById('ch-lookaround-dialog');
    const laMount = document.getElementById('ch-la-full-mount');
    const laTitle = document.getElementById('ch-la-title');
    const laClose = document.getElementById('ch-la-close');

    function destroyLookAroundFull() {
      if (activeLookAroundFull) {
        try { activeLookAroundFull.destroy?.(); } catch {}
        activeLookAroundFull = null;
      }
      if (laMount) laMount.innerHTML = '';
    }
    function openLookAroundFull(c) {
      if (!laDialog || !laMount || !mk || typeof mk.LookAround !== 'function') return;
      destroyLookAroundFull();
      if (laTitle) laTitle.textContent = `${churchDisplayName(c.name, c.city)} · ${tr('lookAroundTitle')}`;
      laDialog.showModal ? laDialog.showModal() : laDialog.setAttribute('open', '');
      try {
        activeLookAroundFull = new mk.LookAround(laMount, {
          coordinate: new mk.Coordinate(Number(c.lat), Number(c.lng)),
          isNavigationEnabled: true,
          showsPointsOfInterest: true,
          showsRoadLabels: true,
        });
      } catch {
        laDialog.close?.();
      }
    }
    laClose?.addEventListener('click', () => { destroyLookAroundFull(); laDialog?.close?.(); });
    laDialog?.addEventListener('close', destroyLookAroundFull);
    laDialog?.addEventListener('click', e => { if (e.target === laDialog) { destroyLookAroundFull(); laDialog.close?.(); } });

    // ── Local Vector SVG QR & Print Sheet Modal ──
    const qrDialog = document.getElementById('ch-qr-dialog');
    const qrPlate = document.getElementById('ch-qr-plate');
    const qrHeading = document.getElementById('ch-qr-heading');
    const qrAddrEl = document.getElementById('ch-qr-addr');
    const qrPrintBtn = document.getElementById('ch-qr-print');
    const qrCopyBtn = document.getElementById('ch-qr-copy');
    const qrCloseBtn = document.getElementById('ch-qr-close');
    const printSheet = document.getElementById('ch-print-sheet');

    function buildQrSvgString(url) {
      if (!window.EBPQrSvg?.buildQrPath) return '';
      const { path, extent } = window.EBPQrSvg.buildQrPath(url, 2);
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${extent} ${extent}" shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="${extent}" height="${extent}" fill="#ffffff"/><path d="${path}" fill="#171211"/></svg>`;
    }

    function openQrModal(c) {
      if (!qrDialog || !c) return;
      qrChurch = c;
      const shareUrl = `https://himnarioebp.com/churches?id=${encodeURIComponent(c.id)}`;
      const title = churchDisplayName(c.name, c.city);
      const addr = [c.address, c.city, c.state, c.postalCode, c.country].filter(Boolean).join(', ');
      const svg = buildQrSvgString(shareUrl);
      if (qrHeading) qrHeading.textContent = title;
      if (qrAddrEl) qrAddrEl.textContent = addr;
      if (qrPlate) qrPlate.innerHTML = svg;

      // Populate clean printable welcome-desk sheet
      if (printSheet) {
        const rows = parseServiceTimes(c.serviceTimes);
        const schedHtml = rows.map(r => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #e5dfd6"><strong>${r.day}${r.note ? ` (${r.note})` : ''}</strong><span>${r.time}</span></div>`).join('');
        printSheet.innerHTML = `
          <p style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#6e1619;font-weight:700;margin:0 0 8px">HIMNARIO EL BUEN PASTOR · CONGREGACIÓN VERIFICADA</p>
          <h1 style="font-size:32px;margin:0 0 8px">${title}</h1>
          <p style="font-size:15px;color:#4a433e;margin:0 0 6px">${addr}</p>
          ${c.pastorName ? `<p style="font-size:15px;font-weight:600;margin:0 0 18px">${servantDisplayName(c.pastorName)}</p>` : ''}
          <div class="print-qr">${svg}</div>
          <p style="text-align:center;font-size:12px;color:#6c645e;margin:0 0 22px">${shareUrl}</p>
          ${schedHtml ? `<h2 style="font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:#6c645e;margin:0 0 8px">${tr('serviceTimes')}</h2>${schedHtml}` : ''}
        `;
      }
      qrDialog.showModal ? qrDialog.showModal() : qrDialog.setAttribute('open', '');
    }
    qrPrintBtn?.addEventListener('click', () => window.print());
    qrCopyBtn?.addEventListener('click', () => {
      if (!qrChurch) return;
      const shareUrl = `https://himnarioebp.com/churches?id=${encodeURIComponent(qrChurch.id)}`;
      navigator.clipboard?.writeText(shareUrl).catch(() => {});
      qrCopyBtn.textContent = tr('linkCopied');
      setTimeout(() => { qrCopyBtn.textContent = tr('copyLink'); }, 1500);
    });
    qrCloseBtn?.addEventListener('click', () => qrDialog?.close?.());
    qrDialog?.addEventListener('click', e => { if (e.target === qrDialog) qrDialog.close?.(); });

    // ── Filtered & Sorted Churches Helper ──
    function getFilteredChurches() {
      const q = query.trim().toLowerCase();
      const origin = activeOrigin();
      const filtered = churches.filter(c => {
        if (selectedCountry !== 'ALL' && String(c.country || '').trim() !== selectedCountry) return false;
        if (!q) return true;
        return [c.name, c.city, c.state, c.postalCode, c.country, c.address, c.pastorName]
          .filter(Boolean).join(' ').toLowerCase().includes(q);
      });
      if (sortMode === 'nearest' && origin) {
        return [...filtered].sort((a, b) =>
          haversineMiles(origin, { lat: Number(a.lat), lng: Number(a.lng) }) -
          haversineMiles(origin, { lat: Number(b.lat), lng: Number(b.lng) })
        );
      }
      return [...filtered].sort((a, b) =>
        churchDisplayName(a.name, a.city).localeCompare(churchDisplayName(b.name, b.city), 'es')
      );
    }

    // ── Detail Pane Rendering (Full iOS Parity + Desktop Power Tools!) ──
    function destroyLookAroundPreview() {
      if (activeLookAroundPreview) {
        try { activeLookAroundPreview.destroy?.(); } catch {}
        activeLookAroundPreview = null;
      }
    }

    function renderDetail(c) {
      if (!detailWrap || !listWrap) return;
      destroyLookAroundPreview();
      if (sheetHead) sheetHead.hidden = true;
      if (sheetFooter) sheetFooter.hidden = true;
      listWrap.hidden = true;
      detailWrap.hidden = false;
      detailWrap.scrollTop = 0;
      detailWrap.innerHTML = '';

      // Update Smart Banner & URL cleanly
      const sb = document.getElementById('smart-banner-meta');
      if (sb) sb.setAttribute('content', `app-id=6794435414, app-argument=el-buen-pastor-himnario://churches?id=${encodeURIComponent(c.id)}`);

      const ordered = getFilteredChurches();
      const idx = Math.max(0, ordered.findIndex(x => x.id === c.id));

      // 1. Top Nav Row: Back + 1/N Stepper
      const navRow = el('div', 'ch-detail-nav-row');
      const back = el('button', 'ch-detail-back', tr('backAll'));
      back.type = 'button';
      back.addEventListener('click', closeDetail);
      navRow.appendChild(back);

      if (ordered.length > 1) {
        const stepper = el('div', 'ch-stepper');
        stepper.appendChild(el('span', 'ch-stepper-count', `${idx + 1} / ${ordered.length}`));
        const prevBtn = el('button', 'ch-stepper-btn');
        prevBtn.type = 'button';
        prevBtn.setAttribute('aria-label', 'Anterior');
        prevBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
        prevBtn.addEventListener('click', () => selectChurch(ordered[(idx - 1 + ordered.length) % ordered.length]));
        const nextBtn = el('button', 'ch-stepper-btn');
        nextBtn.type = 'button';
        nextBtn.setAttribute('aria-label', 'Siguiente');
        nextBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
        nextBtn.addEventListener('click', () => selectChurch(ordered[(idx + 1) % ordered.length]));
        stepper.append(prevBtn, nextBtn);
        navRow.appendChild(stepper);
      }
      detailWrap.appendChild(navRow);

      // 2. Sanctuary Header Row (Cross-Free Sanctuary Emblem + Title + Verified Check + Address + Live Road ETA + Servant)
      const heroRow = el('div', 'ch-detail-hero-row');
      const emb = document.createElement('img');
      emb.className = 'ch-detail-emblem';
      emb.src = `${PIN_BASE}church-pin@3x.png`;
      emb.alt = '';
      heroRow.appendChild(emb);

      const headTxt = el('div', 'ch-detail-head-text');
      const titleWrap = el('div', 'ch-detail-title-wrap');
      const title = churchDisplayName(c.name, c.city);
      titleWrap.appendChild(el('h2', 'ch-detail-title', title));
      titleWrap.insertAdjacentHTML('beforeend', `<svg class="ch-verified-dot" viewBox="0 0 24 24" fill="currentColor" aria-label="${tr('verifiedBadge')}"><path d="M12 2.5l2.3 1.7 2.8-.2 1.2 2.6 2.5 1.3-.3 2.8 1.5 2.4-1.5 2.4.3 2.8-2.5 1.3-1.2 2.6-2.8-.2L12 21.5l-2.3-1.7-2.8.2-1.2-2.6-2.5-1.3.3-2.8L2 12l1.5-2.4-.3-2.8 2.5-1.3 1.2-2.6 2.8.2L12 2.5zm-1.1 12.6l5-5-1.4-1.4-3.6 3.6-1.6-1.6-1.4 1.4 3 3z"/></svg>`);
      headTxt.appendChild(titleWrap);

      const addr = [c.address, c.city, c.state, c.postalCode, c.country].filter(Boolean).join(', ');
      if (addr) headTxt.appendChild(el('p', 'ch-addr', addr));

      // Live Distance + Driving ETA row
      const etaEl = el('div', 'ch-detail-eta');
      etaEl.hidden = true;
      const origin = activeOrigin();
      if (origin && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))) {
        const straightMiles = haversineMiles(origin, { lat: Number(c.lat), lng: Number(c.lng) });
        etaEl.hidden = false;
        etaEl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2-4H8L6 10l-2.5 1.1C2.7 11.3 2 12.1 2 13v3c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg><span>${formatDistance(straightMiles)}</span>${userCoords?.exact ? '' : `<small>${tr('approxNote')}</small>`}`;
        // Upgrade asynchronously to real Apple Maps road driving ETA!
        fetchRoute(origin, c, 'driving').then(r => {
          if (!r || selectedId !== c.id) return;
          const span = etaEl.querySelector('span');
          if (span) span.textContent = formatDrivingEstimate(r.distanceMeters, r.travelSeconds);
        });
      }
      headTxt.appendChild(etaEl);

      if (c.pastorName) headTxt.appendChild(el('p', 'ch-pastor', servantDisplayName(c.pastorName)));
      heroRow.appendChild(headTxt);
      detailWrap.appendChild(heroRow);

      // 3. Real R2 Church Photos Carousel (c.photos + c.photoUrl!) -> Click for Fullscreen Lightbox!
      const photos = getChurchPhotos(c);
      if (photos.length) {
        const car = el('div', 'ch-photo-carousel');
        const track = el('div', 'ch-photo-track');
        const badge = el('span', 'ch-photo-badge', `1 / ${photos.length}`);
        const dotsWrap = photos.length > 1 ? el('div', 'ch-photo-dots') : null;
        const dotEls = [];

        photos.forEach((src, i) => {
          const btn = el('button', 'ch-photo-slide');
          btn.type = 'button';
          btn.setAttribute('aria-label', `${title} — ${i + 1} / ${photos.length}`);
          const im = document.createElement('img');
          im.src = src;
          im.alt = title;
          im.loading = i === 0 ? 'eager' : 'lazy';
          btn.appendChild(im);
          btn.addEventListener('click', () => openLightbox(photos, i));
          track.appendChild(btn);

          if (dotsWrap) {
            const d = el('span', 'ch-photo-dot' + (i === 0 ? ' is-active' : ''));
            dotsWrap.appendChild(d);
            dotEls.push(d);
          }
        });

        const syncDots = () => {
          const w = track.clientWidth || 1;
          const cur = Math.max(0, Math.min(photos.length - 1, Math.round(track.scrollLeft / w)));
          badge.textContent = `${cur + 1} / ${photos.length}`;
          dotEls.forEach((d, i) => d.classList.toggle('is-active', i === cur));
        };
        track.addEventListener('scroll', syncDots, { passive: true });

        car.append(track, badge);
        if (photos.length > 1) {
          const prevA = el('button', 'ch-photo-arrow prev', '‹');
          prevA.type = 'button';
          prevA.addEventListener('click', e => { e.stopPropagation(); track.scrollBy({ left: -track.clientWidth, behavior: 'smooth' }); });
          const nextA = el('button', 'ch-photo-arrow next', '›');
          nextA.type = 'button';
          nextA.addEventListener('click', e => { e.stopPropagation(); track.scrollBy({ left: track.clientWidth, behavior: 'smooth' }); });
          car.append(prevA, nextA, dotsWrap);
        }
        detailWrap.appendChild(car);
      }

      // 4. Primary Interactive Route Button + Multi-App Handoff Links + 4 Action Tiles
      const handoff = mapHandoffUrls(c);
      const routeBtn = el('button', 'ch-action-primary-full', tr('directions'));
      routeBtn.type = 'button';
      detailWrap.appendChild(routeBtn);

      // Expandable Route Preview Panel (Driving / Walking + Turn-by-Turn + Apple/Google/Waze)
      const routePanel = el('div', 'ch-route-panel');
      routePanel.hidden = true;
      const rHead = el('div', 'ch-route-head');
      const rModes = el('div', 'ch-route-modes');
      const driveBtn = el('button', 'ch-route-mode-btn is-active', tr('driving'));
      driveBtn.type = 'button';
      const walkBtn = el('button', 'ch-route-mode-btn', tr('walking'));
      walkBtn.type = 'button';
      rModes.append(driveBtn, walkBtn);
      const rClose = el('button', 'ch-mini-pill', '×');
      rClose.type = 'button';
      rClose.addEventListener('click', () => {
        clearRouteOverlay();
        routePanel.hidden = true;
        routeBtn.textContent = tr('directions');
        focusChurch(c, false);
      });
      rHead.append(rModes, rClose);

      const rSummary = el('strong', '', '');
      const rSteps = el('ol', 'ch-route-steps');
      const rApps = el('div', 'ch-dir-apps');
      [
        ['Apple Maps ↗', handoff.apple],
        ['Google Maps ↗', handoff.google],
        ['Waze ↗', handoff.waze],
      ].forEach(([lbl, href]) => {
        const a = el('a', 'ch-dir-app-link', lbl);
        a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
        rApps.appendChild(a);
      });
      routePanel.append(rHead, rSummary, rSteps, rApps);
      detailWrap.appendChild(routePanel);

      async function loadAndShowRoute(mode) {
        routeMode = mode;
        driveBtn.classList.toggle('is-active', mode === 'driving');
        walkBtn.classList.toggle('is-active', mode === 'walking');
        routePanel.hidden = false;
        routeBtn.textContent = tr('directionsHide');
        rSummary.textContent = tr('locating');
        rSteps.innerHTML = '';

        let orig = activeOrigin();
        if (!orig && navigator.geolocation) {
          orig = await new Promise(res => {
            navigator.geolocation.getCurrentPosition(
              p => { userCoords = { lat: p.coords.latitude, lng: p.coords.longitude, exact: true }; updateUserDot(userCoords); res(userCoords); },
              () => res(null),
              { timeout: 5000 }
            );
          });
        }
        if (!orig) {
          rSummary.textContent = tr('routeError');
          return;
        }
        const r = await fetchRoute(orig, c, mode);
        if (!r) {
          rSummary.textContent = tr('routeError');
          return;
        }
        activeRouteData = r;
        rSummary.textContent = `${formatDrivingEstimate(r.distanceMeters, r.travelSeconds)}${userCoords?.exact ? '' : ' ' + tr('approxNote')}`;
        drawRouteOnMap(r);
        rSteps.innerHTML = '';
        r.steps.slice(0, 18).forEach(st => {
          const li = document.createElement('li');
          li.textContent = st.instructions;
          rSteps.appendChild(li);
        });
      }

      routeBtn.addEventListener('click', () => {
        if (!routePanel.hidden) {
          clearRouteOverlay();
          routePanel.hidden = true;
          routeBtn.textContent = tr('directions');
        } else {
          loadAndShowRoute(routeMode);
        }
      });
      driveBtn.addEventListener('click', () => loadAndShowRoute('driving'));
      walkBtn.addEventListener('click', () => loadAndShowRoute('walking'));

      // 4 Compact Glass Action Tiles: Abrir en App | Copiar | Compartir | QR / Imprimir
      const tiles = el('div', 'ch-action-tiles-4');

      const appTile = el('a', 'ch-action-tile');
      appTile.href = `el-buen-pastor-himnario://churches?id=${encodeURIComponent(c.id)}`;
      appTile.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/></svg><span>${tr('openInApp')}</span>`;
      tiles.appendChild(appTile);

      const copyTile = el('button', 'ch-action-tile');
      copyTile.type = 'button';
      copyTile.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>${tr('copy')}</span>`;
      copyTile.addEventListener('click', () => {
        navigator.clipboard?.writeText(addr).catch(() => {});
        const s = copyTile.querySelector('span');
        if (s) { s.textContent = tr('copied'); setTimeout(() => { s.textContent = tr('copy'); }, 1500); }
      });
      tiles.appendChild(copyTile);

      const shareTile = el('button', 'ch-action-tile');
      shareTile.type = 'button';
      shareTile.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg><span>${tr('share')}</span>`;
      shareTile.addEventListener('click', () => {
        const shareUrl = `https://himnarioebp.com/churches?id=${encodeURIComponent(c.id)}`;
        if (navigator.share) navigator.share({ title, text: addr, url: shareUrl }).catch(() => {});
        else { navigator.clipboard?.writeText(shareUrl).catch(() => {}); showToast(tr('linkCopied')); }
      });
      tiles.appendChild(shareTile);

      const qrTile = el('button', 'ch-action-tile');
      qrTile.type = 'button';
      qrTile.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v3h-3M14 20h6"/></svg><span>${tr('qrPrint')}</span>`;
      qrTile.addEventListener('click', () => openQrModal(c));
      tiles.appendChild(qrTile);
      detailWrap.appendChild(tiles);

      // 5. Live Service Times Card with "Hoy · 7:00 PM" / "En curso" Badge (iOS parity!)
      const rows = parseServiceTimes(c.serviceTimes);
      if (rows.length) {
        const sc = el('div', 'ch-sched-card');
        const head = el('div', 'ch-sched-head');
        head.appendChild(el('span', 'doc-toc-title', tr('serviceTimes')));
        const nextSvc = getNextServiceSummary(rows, new Date());
        if (nextSvc) {
          const pillTxt = nextSvc.isNow
            ? tr('happeningNow')
            : nextSvc.isToday
              ? `${tr('today')} · ${nextSvc.startClock}`
              : `${tr('nextLabel')} ${lang === 'en' ? nextSvc.dayShortEn : nextSvc.dayShortEs} · ${nextSvc.startClock}`;
          head.appendChild(el('span', 'ch-live-pill' + (nextSvc.isToday || nextSvc.isNow ? '' : ' is-upcoming'), pillTxt));
        }
        sc.appendChild(head);
        const todayIdx = new Date().getDay();
        rows.forEach(r => {
          const isToday = r.dayIndex === todayIdx;
          const row = el('div', 'ch-sched-row' + (isToday ? ' is-today' : ''));
          const left = document.createElement('div');
          left.appendChild(el('strong', '', isToday ? `${r.day} · ${tr('today')}` : r.day));
          if (r.note) left.appendChild(el('span', 'ch-sched-note', r.note));
          row.append(left, el('span', '', r.time));
          sc.appendChild(row);
        });
        detailWrap.appendChild(sc);
      }

      // 6. Real Apple Look Around ("Mirar" 360° Street View) Preview Card
      if (mk && typeof mk.LookAroundPreview === 'function' && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))) {
        const laCard = el('div', 'ch-lookaround-card');
        const laMountPreview = el('div', 'ch-lookaround-mount');
        const laExpBtn = el('button', 'ch-lookaround-expand', tr('exploreStreet'));
        laExpBtn.type = 'button';
        laExpBtn.addEventListener('click', e => { e.stopPropagation(); openLookAroundFull(c); });
        laCard.append(laMountPreview, laExpBtn);
        detailWrap.appendChild(laCard);

        try {
          activeLookAroundPreview = new mk.LookAroundPreview(laMountPreview, {
            coordinate: new mk.Coordinate(Number(c.lat), Number(c.lng)),
            showsCloseControl: false,
            isZoomEnabled: false,
          });
          activeLookAroundPreview.addEventListener?.('error', () => {
            laCard.hidden = true;
          });
        } catch {
          laCard.hidden = true;
        }
      }

      // 7. Public "Suggest an Update" Card for Verified Churches (Hours, Pastor, Address, Photos)
      const updCard = el('div', 'ch-suggest-update-card');
      updCard.appendChild(el('p', '', tr('suggestUpdatePrompt')));
      const updBtn = el('button', 'ch-suggest-update-btn');
      updBtn.type = 'button';
      updBtn.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg><span>${tr('suggestUpdateBtn')}</span>`;
      updBtn.addEventListener('click', () => openUpdateModalFn?.(c));
      updCard.appendChild(updBtn);
      detailWrap.appendChild(updCard);
    }

    function closeDetail() {
      selectedId = '';
      clearRouteOverlay();
      destroyLookAroundPreview();
      if (detailWrap) detailWrap.hidden = true;
      if (listWrap) listWrap.hidden = false;
      if (sheetHead) sheetHead.hidden = false;
      if (sheetFooter) sheetFooter.hidden = false;
      renderList();
      fitAllChurches();
    }

    function selectChurch(c, opts = {}) {
      if (!c) return;
      selectedId = c.id;
      clearRouteOverlay();
      if (sidebarCollapsed) setSidebarCollapsed(false);
      renderMapPins(getFilteredChurches());
      focusChurch(c, !!opts.includeUser);
      renderDetail(c);
    }

    // ── Render Directory List ──
    function renderList() {
      if (!listWrap) return;

      if (chipsEl) {
        chipsEl.innerHTML = '';
        const countries = [...new Set(churches.map(c => String(c.country || '').trim()).filter(Boolean))];
        if (countries.length > 1) {
          ['ALL', ...countries].forEach(co => {
            const b = el('button', 'ch-chip' + (selectedCountry === co ? ' is-active' : ''), co === 'ALL' ? tr('allCountries') : co);
            b.type = 'button';
            b.addEventListener('click', () => { selectedCountry = co; renderList(); });
            chipsEl.appendChild(b);
          });
        }
      }

      listWrap.innerHTML = '';
      if (!loaded) {
        listWrap.appendChild(el('div', 'ch-empty-live', tr('loading')));
        return;
      }
      if (loadErr) {
        const boxEmpty = el('div', 'ch-empty-live');
        boxEmpty.appendChild(el('strong', '', tr('liveFallbackTitle')));
        boxEmpty.appendChild(el('p', '', tr('liveFallbackBody')));
        const openLive = el('a', 'ch-btn-primary', tr('openInApp'));
        openLive.href = 'el-buen-pastor-himnario://churches';
        boxEmpty.appendChild(openLive);
        listWrap.appendChild(boxEmpty);
        return;
      }

      const filtered = getFilteredChurches();
      const countText = `${filtered.length} ${filtered.length === 1 ? tr('verifiedSingular') : tr('verifiedPlural')}`;
      if (countEl) countEl.textContent = countText;
      if (miniCountEl) miniCountEl.textContent = `· ${filtered.length}`;

      renderMapPins(filtered);

      if (!filtered.length) {
        listWrap.appendChild(el('div', 'ch-empty-live', tr('noMatch')));
        return;
      }

      const origin = activeOrigin();
      const now = new Date();
      filtered.forEach(c => {
        const card = el('button', 'ch-sheet-card' + (c.id === selectedId ? ' is-selected' : ''));
        card.type = 'button';

        // Left photo thumbnail (or cross-free sanctuary emblem)
        const thumb = el('div', 'ch-card-thumb');
        const photos = getChurchPhotos(c);
        const im = document.createElement('img');
        if (photos.length) {
          im.src = photos[0];
          im.className = 'is-photo';
          im.loading = 'lazy';
        } else {
          im.src = `${PIN_BASE}church-pin@3x.png`;
          im.className = 'is-emblem';
        }
        im.alt = '';
        thumb.appendChild(im);
        card.appendChild(thumb);

        const info = el('div', 'ch-card-info');
        const titleRow = el('div', 'ch-card-title-row');
        const tLeft = el('div', 'ch-card-title-left');
        tLeft.appendChild(el('strong', '', churchDisplayName(c.name, c.city)));
        tLeft.insertAdjacentHTML('beforeend', '<svg class="ch-verified-dot" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.3 1.7 2.8-.2 1.2 2.6 2.5 1.3-.3 2.8 1.5 2.4-1.5 2.4.3 2.8-2.5 1.3-1.2 2.6-2.8-.2L12 21.5l-2.3-1.7-2.8.2-1.2-2.6-2.5-1.3.3-2.8L2 12l1.5-2.4-.3-2.8 2.5-1.3 1.2-2.6 2.8.2L12 2.5zm-1.1 12.6l5-5-1.4-1.4-3.6 3.6-1.6-1.6-1.4 1.4 3 3z"/></svg>');
        titleRow.appendChild(tLeft);

        if (origin && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))) {
          const miles = haversineMiles(origin, { lat: Number(c.lat), lng: Number(c.lng) });
          const one = miles < 10 ? miles.toFixed(1) : String(Math.round(miles));
          titleRow.appendChild(el('span', 'ch-dist-chip', `${one} mi`));
        }
        info.appendChild(titleRow);

        info.appendChild(el('span', '', [c.address, c.city, c.state].filter(Boolean).join(', ')));
        if (c.pastorName) info.appendChild(el('span', '', servantDisplayName(c.pastorName)));

        const nextSvc = getNextServiceSummary(parseServiceTimes(c.serviceTimes), now);
        if (nextSvc) {
          const badges = el('div', 'ch-card-badges');
          const lbl = nextSvc.isNow
            ? tr('happeningNow')
            : nextSvc.isToday
              ? `${tr('today')} · ${nextSvc.startClock}`
              : `${lang === 'en' ? nextSvc.dayShortEn : nextSvc.dayShortEs} · ${nextSvc.startClock}`;
          badges.appendChild(el('span', 'ch-live-pill' + (nextSvc.isToday || nextSvc.isNow ? '' : ' is-upcoming'), lbl));
          info.appendChild(badges);
        }

        card.appendChild(info);
        card.addEventListener('click', () => selectChurch(c));
        listWrap.appendChild(card);
      });
    }

    // ── True "Cerca de mí" (Near Me) Matching Native App Behavior ──
    function selectNearestFrom(coords, showNotice) {
      if (!coords || !churches.length) return;
      updateUserDot(coords);
      sortMode = 'nearest';
      syncSortBtns();
      const idx = nearestIndex(coords, churches);
      if (idx >= 0) {
        const closest = churches[idx];
        selectChurch(closest, { includeUser: true });
        if (showNotice) showToast(`${tr('closestFound')} ${churchDisplayName(closest.name, closest.city)}`);
      }
    }

    nearBtn?.addEventListener('click', () => {
      if (!churches.length) return;
      const lbl = nearBtn.querySelector('[data-near-label]');
      nearBtn.classList.add('is-loading');
      if (lbl) lbl.textContent = tr('locating');

      const finish = () => {
        nearBtn.classList.remove('is-loading');
        if (lbl) lbl.textContent = tr('nearMe');
      };

      if (!navigator.geolocation) {
        finish();
        if (viewerCoords) {
          userCoords = { ...viewerCoords, exact: false };
          selectNearestFrom(userCoords, true);
          showToast(tr('gpsDenied'));
        }
        return;
      }

      navigator.geolocation.getCurrentPosition(
        pos => {
          finish();
          userCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude, exact: true };
          selectNearestFrom(userCoords, true);
        },
        () => {
          finish();
          if (viewerCoords) {
            userCoords = { ...viewerCoords, exact: false };
            selectNearestFrom(userCoords, false);
            showToast(tr('gpsDenied'));
          }
        },
        { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 }
      );
    });

    // ── Sort Buttons & Bilingual Toggle ──
    const sortBtns = [...document.querySelectorAll('[data-ch-sort]')];
    function syncSortBtns() {
      sortBtns.forEach(b => {
        const on = b.dataset.chSort === sortMode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
    sortBtns.forEach(b => b.addEventListener('click', () => {
      sortMode = b.dataset.chSort;
      syncSortBtns();
      renderList();
    }));

    function applyChurchesLang(next, broadcast = false) {
      lang = next === 'en' ? 'en' : 'es';
      document.documentElement.lang = lang;
      try { localStorage.setItem('ebp_web_lang', lang); localStorage.setItem('ebp-lang', lang); } catch {}
      try {
        if (map && 'language' in map) map.language = lang === 'en' ? 'en-US' : 'es-MX';
      } catch {}
      document.querySelectorAll('[data-ch-i18n]').forEach(n => {
        const k = n.getAttribute('data-ch-i18n');
        if (k) n.textContent = tr(k);
      });
      if (searchEl) searchEl.placeholder = tr('searchPlaceholder');
      renderList();
      if (selectedId) {
        const hit = churches.find(x => x.id === selectedId);
        if (hit) renderDetail(hit);
      }
      if (broadcast && window.EBPLang?.get?.() !== lang) {
        window.EBPLang?.set?.(lang);
      }
    }
    window.addEventListener('ebp:langchange', ev => {
      const next = ev?.detail?.lang === 'en' ? 'en' : 'es';
      if (next !== lang) applyChurchesLang(next, false);
    });
    window.addEventListener('ebp:churches-focus-search', () => {
      if (sidebarCollapsed || sidebarMinimized) setSidebarMinimized(false);
      if (selectedId) closeDetail();
      if (window.innerWidth <= 960) setMobileMode('list');
      searchEl?.focus();
      searchEl?.select?.();
    });

    // ── Desktop Keyboard Shortcuts ──
    document.addEventListener('keydown', e => {
      const inInput = e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
      if (e.key === '/' && !inInput) {
        e.preventDefault();
        if (sidebarCollapsed) setSidebarCollapsed(false);
        if (selectedId) closeDetail();
        searchEl?.focus();
        return;
      }
      if (e.key === 'Escape') {
        if (lbDialog?.open) { lbDialog.close(); return; }
        if (laDialog?.open) { destroyLookAroundFull(); laDialog.close(); return; }
        if (qrDialog?.open) { qrDialog.close(); return; }
        if (pop && !pop.hidden) { pop.hidden = true; return; }
        if (document.body.classList.contains('is-map-expanded')) {
          document.body.classList.remove('is-map-expanded');
          navCtrl.setHidden(false);
          return;
        }
        if (selectedId) { closeDetail(); return; }
      }
      if (inInput) return;
      if (e.key === 'ArrowLeft' && lbDialog?.open) { lbPrev?.click(); return; }
      if (e.key === 'ArrowRight' && lbDialog?.open) { lbNext?.click(); return; }
      if ((e.key === 'l' || e.key === 'L') && pop) { pop.hidden = !pop.hidden; return; }
      if (e.key === 'f' || e.key === 'F') { fitAllChurches(); return; }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && churches.length) {
        const ordered = getFilteredChurches();
        if (!ordered.length) return;
        e.preventDefault();
        const cur = ordered.findIndex(x => x.id === selectedId);
        const nextIdx = e.key === 'ArrowDown'
          ? (cur < 0 ? 0 : (cur + 1) % ordered.length)
          : (cur <= 0 ? ordered.length - 1 : cur - 1);
        selectChurch(ordered[nextIdx]);
      }
    });

    searchEl?.addEventListener('input', e => { query = e.target.value || ''; renderList(); });

    // ── Shared Helpers: Turnstile Loader, Schedule Builder & Auto-Compressing Photo Uploader ──
    const DAYS_OPTIONS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const MAX_PHOTOS_PER_FORM = 3;
    const MAX_COMPRESSED_BYTES = 1_480_000;
    let sharedTsConfig = null;

    async function loadTurnstileScript() {
      if (window.turnstile) return window.turnstile;
      await new Promise((resolve, reject) => {
        const existing = document.querySelector('script[data-ebp-turnstile]');
        if (existing) { existing.addEventListener('load', resolve, { once: true }); return; }
        const s = document.createElement('script');
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        s.async = true; s.defer = true; s.dataset.ebpTurnstile = '1';
        s.onload = resolve; s.onerror = reject;
        document.head.appendChild(s);
      });
      return window.turnstile;
    }

    async function fetchSharedTurnstileConfig() {
      if (sharedTsConfig) return sharedTsConfig;
      try {
        const r = await fetch(API_BASE + '/turnstile/config', { mode: 'cors' });
        sharedTsConfig = r.ok ? await r.json() : { configured: false, siteKey: null };
      } catch {
        sharedTsConfig = { configured: false, siteKey: null };
      }
      return sharedTsConfig;
    }

    function addScheduleRowTo(wrap, dayVal = 'Domingo', startVal = '10:00 AM', endVal = '12:00 PM', noteVal = '') {
      if (!wrap) return;
      const row = document.createElement('div');
      row.className = 'ch-sched-row';
      const sel = document.createElement('select');
      DAYS_OPTIONS.forEach(d => {
        const opt = document.createElement('option');
        opt.value = d; opt.textContent = d;
        if (fold(d) === fold(dayVal)) opt.selected = true;
        sel.appendChild(opt);
      });
      const sIn = document.createElement('input');
      sIn.type = 'text'; sIn.placeholder = '10:00 AM'; sIn.value = startVal;
      const eIn = document.createElement('input');
      eIn.type = 'text'; eIn.placeholder = '12:00 PM'; eIn.value = endVal;
      const nIn = document.createElement('input');
      nIn.type = 'text'; nIn.placeholder = lang === 'en' ? 'Note (opt.)' : 'Nota (opc.)'; nIn.value = noteVal;
      const rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'ch-sched-rm';
      rm.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
      rm.setAttribute('aria-label', 'Quitar horario');
      rm.addEventListener('click', () => row.remove());
      row.append(sel, sIn, eIn, nIn, rm);
      wrap.appendChild(row);
    }

    function serializeScheduleFrom(wrap) {
      if (!wrap) return '';
      const parts = [];
      wrap.querySelectorAll('.ch-sched-row').forEach(r => {
        const day = r.querySelector('select')?.value?.trim() || '';
        const inputs = r.querySelectorAll('input');
        const start = inputs[0]?.value?.trim() || '';
        const end = inputs[1]?.value?.trim() || '';
        const note = inputs[2]?.value?.trim() || '';
        if (!day || !start) return;
        let seg = `${day} ${start}`;
        if (end) seg += ` - ${end}`;
        if (note) seg += ` (${note})`;
        parts.push(seg);
      });
      return parts.join(' · ');
    }

    async function compressChurchPhoto(file) {
      if (!file || !/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type || '')) {
        throw new Error('photoInvalid');
      }
      const maxEdge = 1400;
      let width = 0;
      let height = 0;
      let source = null;
      let cleanup = () => {};

      if (typeof createImageBitmap === 'function') {
        try {
          source = await createImageBitmap(file);
          width = source.width;
          height = source.height;
          cleanup = () => { try { source.close(); } catch {} };
        } catch {
          source = null;
        }
      }
      if (!source) {
        const objUrl = URL.createObjectURL(file);
        try {
          source = await new Promise((resolve, reject) => {
            const im = new Image();
            im.onload = () => resolve(im);
            im.onerror = () => reject(new Error('photoInvalid'));
            im.src = objUrl;
          });
          width = source.naturalWidth || source.width;
          height = source.naturalHeight || source.height;
          cleanup = () => URL.revokeObjectURL(objUrl);
        } catch (err) {
          URL.revokeObjectURL(objUrl);
          throw err;
        }
      }

      try {
        if (!width || !height) throw new Error('photoInvalid');
        const scale = Math.min(1, maxEdge / Math.max(width, height));
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));
        const canvasEl = document.createElement('canvas');
        canvasEl.width = targetW;
        canvasEl.height = targetH;
        const ctx2d = canvasEl.getContext('2d');
        if (!ctx2d) throw new Error('photoInvalid');
        ctx2d.drawImage(source, 0, 0, targetW, targetH);

        const encode = (mime, quality) => new Promise(resolve => {
          canvasEl.toBlob(b => resolve(b), mime, quality);
        });

        let blob = await encode('image/webp', 0.80);
        let ext = 'webp';
        if (!blob || blob.type !== 'image/webp') {
          blob = await encode('image/jpeg', 0.82);
          ext = 'jpg';
        }
        if (blob && blob.size > MAX_COMPRESSED_BYTES) {
          blob = await encode('image/jpeg', 0.68);
          ext = 'jpg';
        }
        if (!blob || blob.size > MAX_COMPRESSED_BYTES) {
          throw new Error('photoTooLarge');
        }
        return { blob, ext, previewUrl: URL.createObjectURL(blob), sizeBytes: blob.size };
      } finally {
        cleanup();
      }
    }

    function createPhotoUploader({ inputEl, dropzoneEl, previewsEl, counterEl, onError }) {
      let items = [];

      const render = () => {
        if (counterEl) counterEl.textContent = `${items.length} / ${MAX_PHOTOS_PER_FORM}`;
        if (!previewsEl) return;
        previewsEl.innerHTML = '';
        items.forEach((item, idx) => {
          const card = document.createElement('div');
          card.className = 'ch-photo-thumb';
          const im = document.createElement('img');
          im.src = item.previewUrl;
          im.alt = `Photo ${idx + 1}`;
          const kb = Math.max(1, Math.round(item.sizeBytes / 1024));
          const sz = document.createElement('span');
          sz.className = 'ch-photo-thumb-size';
          sz.textContent = `${kb} KB`;
          const rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'ch-photo-thumb-rm';
          rm.setAttribute('aria-label', 'Quitar foto');
          rm.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
          rm.addEventListener('click', () => {
            URL.revokeObjectURL(item.previewUrl);
            items.splice(idx, 1);
            render();
          });
          card.append(im, sz, rm);
          previewsEl.appendChild(card);
        });
      };

      const addFiles = async fileList => {
        const incoming = [...(fileList || [])];
        if (!incoming.length) return;
        for (const f of incoming) {
          if (items.length >= MAX_PHOTOS_PER_FORM) {
            onError?.(tr('photoMaxReached'));
            break;
          }
          try {
            const compressed = await compressChurchPhoto(f);
            items.push(compressed);
          } catch (err) {
            const key = err?.message === 'photoTooLarge' ? 'photoTooLarge' : 'photoInvalid';
            onError?.(tr(key));
          }
        }
        render();
        if (inputEl) inputEl.value = '';
      };

      inputEl?.addEventListener('change', e => addFiles(e.target.files));
      if (dropzoneEl) {
        ['dragenter', 'dragover'].forEach(ev => dropzoneEl.addEventListener(ev, e => {
          e.preventDefault();
          dropzoneEl.classList.add('is-dragover');
        }));
        ['dragleave', 'drop'].forEach(ev => dropzoneEl.addEventListener(ev, e => {
          e.preventDefault();
          dropzoneEl.classList.remove('is-dragover');
          if (ev === 'drop' && e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
        }));
      }

      return {
        getItems: () => items,
        clear: () => {
          items.forEach(it => URL.revokeObjectURL(it.previewUrl));
          items = [];
          render();
        },
      };
    }

    // ── "+ Agregar iglesia" Modal (Turnstile + Compressed Photos -> Pending Admin Approval) ──
    (() => {
      const dlg = document.getElementById('ch-add-dialog');
      const form = document.getElementById('ch-add-form');
      const successBox = document.getElementById('ch-add-success');
      const errEl = document.getElementById('ch-add-error');
      const submitBtn = document.getElementById('ch-add-submit');
      const coordsHint = document.getElementById('ch-add-coords-hint');
      const miniMapEl = document.getElementById('ch-add-mini-map');
      const schedRowsWrap = document.getElementById('ch-sched-rows');
      const tsContainer = document.getElementById('ch-add-turnstile');
      if (!dlg || !form) return;

      let pickedLat = null;
      let pickedLng = null;
      let openedAt = 0;
      let miniMkMap = null;
      let miniMkAnn = null;
      let miniMlMap = null;
      let miniMlMarker = null;
      let tsWidgetId = null;
      let tsToken = '';

      const showErr = msg => {
        if (!errEl) return;
        errEl.textContent = msg;
        errEl.hidden = false;
      };

      const photoUploader = createPhotoUploader({
        inputEl: document.getElementById('ch-add-photo-input'),
        dropzoneEl: document.getElementById('ch-add-dropzone'),
        previewsEl: document.getElementById('ch-add-photo-previews'),
        counterEl: document.getElementById('ch-add-photo-count'),
        onError: showErr,
      });

      function updatePickedPin(lat, lng, centerMap = true) {
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        pickedLat = Number(lat.toFixed(6));
        pickedLng = Number(lng.toFixed(6));
        if (coordsHint) coordsHint.textContent = `${tr('addPinSet')} ${pickedLat}, ${pickedLng}`;

        if (miniMkMap && mk) {
          if (miniMkAnn) { try { miniMkMap.removeAnnotation(miniMkAnn); } catch {} }
          const coord = new mk.Coordinate(pickedLat, pickedLng);
          miniMkAnn = new mk.Annotation(coord, () => {
            const d = document.createElement('div');
            d.className = 'ebp-pin-marker is-selected';
            const im = document.createElement('img');
            im.src = `${PIN_BASE}church-pin-selected@3x.png`; im.alt = '';
            d.appendChild(im);
            return d;
          }, { anchorOffset: new DOMPoint(0, -17) });
          miniMkMap.addAnnotation(miniMkAnn);
          if (centerMap) {
            miniMkMap.setRegionAnimated(new mk.CoordinateRegion(coord, new mk.CoordinateSpan(0.015, 0.015)), true);
          }
        } else if (miniMlMap && typeof window.maplibregl !== 'undefined') {
          if (miniMlMarker) miniMlMarker.remove();
          miniMlMarker = new window.maplibregl.Marker({ color: '#6e1619' }).setLngLat([pickedLng, pickedLat]).addTo(miniMlMap);
          if (centerMap) miniMlMap.flyTo({ center: [pickedLng, pickedLat], zoom: 14, duration: 500 });
        }
      }

      function ensureMiniMap() {
        if (!miniMapEl || miniMkMap || miniMlMap) return;
        if (mk && typeof mk.Map === 'function') {
          miniMkMap = new mk.Map(miniMapEl, {
            center: new mk.Coordinate(36.7, -119.5),
            region: new mk.CoordinateRegion(new mk.Coordinate(36.7, -119.5), new mk.CoordinateSpan(8, 8)),
            showsCompass: VIS.Hidden,
            showsMapTypeControl: false,
            showsZoomControl: true,
            showsScale: VIS.Hidden,
          });
          miniMkMap.addEventListener('single-tap', e => {
            try {
              const coord = miniMkMap.convertPointOnPageToCoordinate(e.pointOnPage);
              if (coord) updatePickedPin(coord.latitude, coord.longitude, false);
            } catch {}
          });
        } else if (typeof window.maplibregl !== 'undefined') {
          miniMlMap = new window.maplibregl.Map({
            container: miniMapEl,
            style: 'https://tiles.openfreemap.org/styles/liberty',
            center: [-119.5, 36.7],
            zoom: 5,
          });
          miniMlMap.on('click', e => updatePickedPin(e.lngLat.lat, e.lngLat.lng, false));
        }
      }

      async function ensureTurnstileWidget() {
        if (!tsContainer) return;
        const cfg = await fetchSharedTurnstileConfig();
        if (!cfg?.siteKey) {
          tsContainer.innerHTML = `<p class="ch-field-hint" style="margin:0">${lang === 'en' ? 'Anti-bot verification is being activated.' : 'La verificación de seguridad se está activando.'}</p>`;
          return;
        }
        try {
          const ts = await loadTurnstileScript();
          if (tsWidgetId !== null) {
            ts.reset(tsWidgetId);
            tsToken = '';
            return;
          }
          tsContainer.innerHTML = '';
          tsWidgetId = ts.render(tsContainer, {
            sitekey: cfg.siteKey,
            action: 'church_submit',
            theme: document.body.classList.contains('dark') ? 'dark' : 'light',
            language: lang === 'en' ? 'en' : 'es',
            callback: tok => { tsToken = tok; },
            'expired-callback': () => { tsToken = ''; },
            'error-callback': () => { tsToken = ''; },
          });
        } catch {}
      }

      async function geocodeAddress() {
        const q = (document.getElementById('ch-add-addr-search')?.value || '').trim();
        if (!q) return;
        if (errEl) errEl.hidden = true;
        if (mk && typeof mk.Geocoder === 'function') {
          try {
            const geocoder = new mk.Geocoder({ language: lang === 'en' ? 'en-US' : 'es-MX' });
            const res = await new Promise((resolve, reject) => {
              geocoder.lookup(q, (err, data) => (err ? reject(err) : resolve(data)));
            });
            const hit = res?.results?.[0];
            if (hit?.coordinate) {
              updatePickedPin(hit.coordinate.latitude, hit.coordinate.longitude, true);
              const addrEl = document.getElementById('ch-add-address');
              const cityEl = document.getElementById('ch-add-city');
              const stateEl = document.getElementById('ch-add-state');
              const postalEl = document.getElementById('ch-add-postal');
              const countryEl = document.getElementById('ch-add-country');
              const nameEl = document.getElementById('ch-add-name');
              const street = [hit.subThoroughfare, hit.thoroughfare].filter(Boolean).join(' ') || hit.formattedAddress || q;
              if (addrEl) addrEl.value = street;
              if (cityEl && hit.locality) cityEl.value = hit.locality;
              if (stateEl && hit.administrativeArea) stateEl.value = hit.administrativeArea;
              if (postalEl && hit.postCode) postalEl.value = hit.postCode;
              if (countryEl && hit.country) countryEl.value = hit.country;
              if (nameEl && !nameEl.value.trim() && hit.locality) nameEl.value = hit.locality;
              return;
            }
          } catch {}
        }
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&q=${encodeURIComponent(q)}`);
          const list = r.ok ? await r.json() : [];
          const hit = list?.[0];
          if (hit) {
            updatePickedPin(Number(hit.lat), Number(hit.lon), true);
            const a = hit.address || {};
            const street = [a.house_number, a.road].filter(Boolean).join(' ') || q;
            const city = a.city || a.town || a.village || a.municipality || '';
            if (document.getElementById('ch-add-address')) document.getElementById('ch-add-address').value = street;
            if (document.getElementById('ch-add-city') && city) document.getElementById('ch-add-city').value = city;
            if (document.getElementById('ch-add-state') && a.state) document.getElementById('ch-add-state').value = a.state;
            if (document.getElementById('ch-add-postal') && a.postcode) document.getElementById('ch-add-postal').value = a.postcode;
            if (document.getElementById('ch-add-country') && a.country) document.getElementById('ch-add-country').value = a.country;
            const nameEl = document.getElementById('ch-add-name');
            if (nameEl && !nameEl.value.trim() && city) nameEl.value = city;
          }
        } catch {}
      }

      function openAddDialog() {
        openedAt = Date.now();
        form.hidden = false;
        if (successBox) successBox.hidden = true;
        if (errEl) errEl.hidden = true;
        if (schedRowsWrap && !schedRowsWrap.children.length) {
          addScheduleRowTo(schedRowsWrap, 'Domingo', '10:00 AM', '12:00 PM', '');
          addScheduleRowTo(schedRowsWrap, 'Miércoles', '7:00 PM', '8:30 PM', '');
        }
        dlg.showModal();
        setTimeout(() => { ensureMiniMap(); ensureTurnstileWidget(); }, 80);
      }

      document.getElementById('ch-add-open')?.addEventListener('click', openAddDialog);
      document.getElementById('ch-add-open-mini')?.addEventListener('click', openAddDialog);
      document.getElementById('ch-add-open-mobile')?.addEventListener('click', openAddDialog);
      document.getElementById('ch-add-close')?.addEventListener('click', () => dlg.close());
      document.getElementById('ch-add-cancel')?.addEventListener('click', () => dlg.close());
      document.getElementById('ch-add-success-done')?.addEventListener('click', () => {
        form.reset();
        photoUploader.clear();
        pickedLat = pickedLng = null;
        dlg.close();
      });
      document.getElementById('ch-sched-add-row')?.addEventListener('click', () => addScheduleRowTo(schedRowsWrap, 'Viernes', '7:00 PM', '8:30 PM', ''));
      document.getElementById('ch-add-geocode-btn')?.addEventListener('click', geocodeAddress);
      document.getElementById('ch-add-addr-search')?.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); geocodeAddress(); }
      });
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

      form.addEventListener('submit', async e => {
        e.preventDefault();
        if (errEl) errEl.hidden = true;

        const name = (document.getElementById('ch-add-name')?.value || '').trim();
        const pastorName = (document.getElementById('ch-add-pastor')?.value || '').trim();
        const address = (document.getElementById('ch-add-address')?.value || '').trim();
        const city = (document.getElementById('ch-add-city')?.value || '').trim();
        const state = (document.getElementById('ch-add-state')?.value || '').trim();
        const postalCode = (document.getElementById('ch-add-postal')?.value || '').trim();
        const country = (document.getElementById('ch-add-country')?.value || '').trim();
        const submitterName = (document.getElementById('ch-add-sub-name')?.value || '').trim();
        const submitterEmail = (document.getElementById('ch-add-sub-email')?.value || '').trim();
        const website = (document.getElementById('ch-add-website')?.value || '').trim();
        const serviceTimes = serializeScheduleFrom(schedRowsWrap);

        if (!name || !address || !city || !country) { showErr(tr('errRequired')); return; }
        if (!Number.isFinite(pickedLat) || !Number.isFinite(pickedLng)) { showErr(tr('errMissingPin')); return; }
        if (!tsToken) { showErr(tr('errTurnstile')); return; }

        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = tr('addSubmitting'); }
        try {
          const payload = {
            name, pastorName, address, city, state, postalCode, country,
            lat: pickedLat, lng: pickedLng, serviceTimes,
            submitterName, submitterEmail, website,
            elapsedMs: Date.now() - openedAt,
            turnstileToken: tsToken,
          };
          const uploaded = photoUploader.getItems();
          let fetchOpts;
          if (uploaded.length) {
            const fd = new FormData();
            fd.append('payload', JSON.stringify(payload));
            uploaded.forEach((it, idx) => fd.append('photos', it.blob, `church-${idx + 1}.${it.ext}`));
            fetchOpts = { method: 'POST', body: fd };
          } else {
            fetchOpts = {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            };
          }
          const r = await fetch(API_BASE + '/churches/public-submit', fetchOpts);
          const data = await r.json().catch(() => ({}));
          if (r.ok) {
            form.hidden = true;
            if (successBox) successBox.hidden = false;
            photoUploader.clear();
            if (window.turnstile && tsWidgetId !== null) { window.turnstile.reset(tsWidgetId); tsToken = ''; }
          } else if (r.status === 429) {
            showErr(tr('errRateLimit'));
          } else if (data?.error === 'photo_too_large' || data?.error === 'payload_too_large') {
            showErr(tr('photoTooLarge'));
          } else if (data?.error === 'invalid_photo_format' || data?.error === 'invalid_photo') {
            showErr(tr('photoInvalid'));
          } else if (String(data?.error || '').startsWith('turnstile')) {
            showErr(tr('errTurnstile'));
            if (window.turnstile && tsWidgetId !== null) { window.turnstile.reset(tsWidgetId); tsToken = ''; }
          } else {
            showErr(tr('errGeneric'));
          }
        } catch {
          showErr(tr('errGeneric'));
        } finally {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = tr('addSubmit'); }
        }
      });
    })();

    // ── Public "Suggest an Update" Modal for Live Verified Churches ──
    (() => {
      const dlg = document.getElementById('ch-update-dialog');
      const form = document.getElementById('ch-upd-form');
      const successBox = document.getElementById('ch-upd-success');
      const errEl = document.getElementById('ch-upd-error');
      const submitBtn = document.getElementById('ch-upd-submit');
      const churchSelect = document.getElementById('ch-upd-church-select');
      const schedRowsWrap = document.getElementById('ch-upd-sched-rows');
      const currentPhotosEl = document.getElementById('ch-upd-current-photos');
      const photoPickerWrap = document.getElementById('ch-upd-photo-picker');
      const photoCountEl = document.getElementById('ch-upd-photo-count');
      const coordsHint = document.getElementById('ch-upd-coords-hint');
      const tsContainer = document.getElementById('ch-upd-turnstile');
      if (!dlg || !form) return;

      let targetChurch = null;
      let targetLat = null;
      let targetLng = null;
      let openedAt = 0;
      let tsWidgetId = null;
      let tsToken = '';

      const showErr = msg => {
        if (!errEl) return;
        errEl.textContent = msg;
        errEl.hidden = false;
      };

      const photoUploader = createPhotoUploader({
        inputEl: document.getElementById('ch-upd-photo-input'),
        dropzoneEl: document.getElementById('ch-upd-dropzone'),
        previewsEl: document.getElementById('ch-upd-photo-previews'),
        counterEl: photoCountEl,
        onError: showErr,
      });

      const syncPhotosModeUI = () => {
        const mode = form.querySelector('input[name="updPhotosMode"]:checked')?.value || 'keep';
        const showPicker = mode === 'add' || mode === 'replace';
        if (photoPickerWrap) photoPickerWrap.hidden = !showPicker;
        if (photoCountEl) photoCountEl.hidden = !showPicker;
      };
      form.querySelectorAll('input[name="updPhotosMode"]').forEach(r => r.addEventListener('change', syncPhotosModeUI));

      function splitTimeRange(timeStr) {
        const s = String(timeStr || '').trim();
        if (!s) return ['', ''];
        const parts = s.split(/\s*[–—-]\s*/);
        if (parts.length < 2) return [s, ''];
        let a = parts[0].trim();
        const b = parts[1].trim();
        if (!/[AP]M$/i.test(a) && /([AP]M)$/i.test(b)) {
          a = `${a} ${b.match(/([AP]M)$/i)[1]}`;
        }
        return [a, b];
      }

      function populateChurchFields(c) {
        if (!c) return;
        targetChurch = c;
        targetLat = Number.isFinite(Number(c.lat)) ? Number(c.lat) : null;
        targetLng = Number.isFinite(Number(c.lng)) ? Number(c.lng) : null;
        document.getElementById('ch-upd-name').value = c.name || '';
        document.getElementById('ch-upd-pastor').value = c.pastorName || '';
        document.getElementById('ch-upd-address').value = c.address || '';
        document.getElementById('ch-upd-city').value = c.city || '';
        document.getElementById('ch-upd-state').value = c.state || '';
        document.getElementById('ch-upd-postal').value = c.postalCode || '';
        document.getElementById('ch-upd-country').value = c.country || '';
        if (coordsHint && Number.isFinite(targetLat) && Number.isFinite(targetLng)) {
          coordsHint.textContent = `${tr('addPinSet')} ${targetLat.toFixed(5)}, ${targetLng.toFixed(5)}`;
        }
        if (schedRowsWrap) {
          schedRowsWrap.innerHTML = '';
          const parsedRows = parseServiceTimes(c.serviceTimes);
          if (parsedRows.length) {
            parsedRows.forEach(r => {
              const [st, en] = splitTimeRange(r.time);
              addScheduleRowTo(schedRowsWrap, r.day, st, en, r.note || '');
            });
          } else {
            addScheduleRowTo(schedRowsWrap, 'Domingo', '10:00 AM', '12:00 PM', '');
          }
        }
        if (currentPhotosEl) {
          const curPhotos = getChurchPhotos(c);
          currentPhotosEl.innerHTML = '';
          currentPhotosEl.hidden = !curPhotos.length;
          curPhotos.forEach((src, i) => {
            const im = document.createElement('img');
            im.src = src;
            im.alt = `${c.name} ${i + 1}`;
            currentPhotosEl.appendChild(im);
          });
        }
      }

      async function ensureTurnstileWidget() {
        if (!tsContainer) return;
        const cfg = await fetchSharedTurnstileConfig();
        if (!cfg?.siteKey) {
          tsContainer.innerHTML = `<p class="ch-field-hint" style="margin:0">${lang === 'en' ? 'Anti-bot verification is being activated.' : 'La verificación de seguridad se está activando.'}</p>`;
          return;
        }
        try {
          const ts = await loadTurnstileScript();
          if (tsWidgetId !== null) {
            ts.reset(tsWidgetId);
            tsToken = '';
            return;
          }
          tsContainer.innerHTML = '';
          tsWidgetId = ts.render(tsContainer, {
            sitekey: cfg.siteKey,
            action: 'church_update',
            theme: document.body.classList.contains('dark') ? 'dark' : 'light',
            language: lang === 'en' ? 'en' : 'es',
            callback: tok => { tsToken = tok; },
            'expired-callback': () => { tsToken = ''; },
            'error-callback': () => { tsToken = ''; },
          });
        } catch {}
      }

      async function relocatePin() {
        const q = [
          document.getElementById('ch-upd-address')?.value,
          document.getElementById('ch-upd-city')?.value,
          document.getElementById('ch-upd-state')?.value,
          document.getElementById('ch-upd-postal')?.value,
          document.getElementById('ch-upd-country')?.value,
        ].filter(Boolean).join(', ').trim();
        if (!q) return;
        if (mk && typeof mk.Geocoder === 'function') {
          try {
            const geocoder = new mk.Geocoder({ language: lang === 'en' ? 'en-US' : 'es-MX' });
            const res = await new Promise((resolve, reject) => {
              geocoder.lookup(q, (err, data) => (err ? reject(err) : resolve(data)));
            });
            const hit = res?.results?.[0];
            if (hit?.coordinate) {
              targetLat = Number(hit.coordinate.latitude.toFixed(6));
              targetLng = Number(hit.coordinate.longitude.toFixed(6));
              if (coordsHint) coordsHint.textContent = `${tr('addPinSet')} ${targetLat.toFixed(5)}, ${targetLng.toFixed(5)}`;
              return;
            }
          } catch {}
        }
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`);
          const list = r.ok ? await r.json() : [];
          if (list?.[0]) {
            targetLat = Number(Number(list[0].lat).toFixed(6));
            targetLng = Number(Number(list[0].lon).toFixed(6));
            if (coordsHint) coordsHint.textContent = `${tr('addPinSet')} ${targetLat.toFixed(5)}, ${targetLng.toFixed(5)}`;
          }
        } catch {}
      }

      function openUpdateDialog(preferredChurch = null) {
        if (!churches.length) return;
        openedAt = Date.now();
        form.hidden = false;
        if (successBox) successBox.hidden = true;
        if (errEl) errEl.hidden = true;
        form.querySelectorAll('#ch-upd-change-types input[type="checkbox"]').forEach(cb => { cb.checked = false; });
        const keepRadio = form.querySelector('input[name="updPhotosMode"][value="keep"]');
        if (keepRadio) keepRadio.checked = true;
        photoUploader.clear();
        syncPhotosModeUI();
        document.getElementById('ch-upd-reason').value = '';

        if (churchSelect) {
          churchSelect.innerHTML = '';
          const sorted = [...churches].sort((a, b) => churchDisplayName(a.name, a.city).localeCompare(churchDisplayName(b.name, b.city), 'es'));
          sorted.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = `${churchDisplayName(c.name, c.city)} — ${c.city}${c.state ? `, ${c.state}` : ''}`;
            churchSelect.appendChild(opt);
          });
          const pick = preferredChurch || churches.find(c => c.id === selectedId) || sorted[0];
          if (pick) {
            churchSelect.value = pick.id;
            populateChurchFields(pick);
          }
        }
        dlg.showModal();
        setTimeout(() => { ensureTurnstileWidget(); }, 80);
      }

      openUpdateModalFn = openUpdateDialog;

      churchSelect?.addEventListener('change', () => {
        const hit = churches.find(c => c.id === churchSelect.value);
        if (hit) populateChurchFields(hit);
      });
      document.getElementById('ch-footer-update-open')?.addEventListener('click', () => openUpdateDialog(null));
      document.getElementById('ch-upd-close')?.addEventListener('click', () => dlg.close());
      document.getElementById('ch-upd-cancel')?.addEventListener('click', () => dlg.close());
      document.getElementById('ch-upd-success-done')?.addEventListener('click', () => { photoUploader.clear(); dlg.close(); });
      document.getElementById('ch-upd-sched-add-row')?.addEventListener('click', () => addScheduleRowTo(schedRowsWrap, 'Viernes', '7:00 PM', '8:30 PM', ''));
      document.getElementById('ch-upd-geocode-btn')?.addEventListener('click', relocatePin);
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

      form.addEventListener('submit', async e => {
        e.preventDefault();
        if (errEl) errEl.hidden = true;
        if (!targetChurch) return;

        const changeTypes = [...form.querySelectorAll('#ch-upd-change-types input[type="checkbox"]:checked')].map(cb => cb.value);
        const photosMode = form.querySelector('input[name="updPhotosMode"]:checked')?.value || 'keep';
        const uploaded = photoUploader.getItems();
        if (photosMode !== 'keep' && !uploaded.length) {
          showErr(tr('errPhotosRequired'));
          return;
        }
        if (!tsToken) {
          showErr(tr('errTurnstile'));
          return;
        }

        const payload = {
          changeTypes,
          photosMode,
          name: (document.getElementById('ch-upd-name')?.value || '').trim(),
          pastorName: (document.getElementById('ch-upd-pastor')?.value || '').trim(),
          address: (document.getElementById('ch-upd-address')?.value || '').trim(),
          city: (document.getElementById('ch-upd-city')?.value || '').trim(),
          state: (document.getElementById('ch-upd-state')?.value || '').trim(),
          postalCode: (document.getElementById('ch-upd-postal')?.value || '').trim(),
          country: (document.getElementById('ch-upd-country')?.value || '').trim(),
          lat: targetLat,
          lng: targetLng,
          serviceTimes: serializeScheduleFrom(schedRowsWrap),
          reason: (document.getElementById('ch-upd-reason')?.value || '').trim(),
          submitterName: (document.getElementById('ch-upd-sub-name')?.value || '').trim(),
          submitterContact: (document.getElementById('ch-upd-sub-contact')?.value || '').trim(),
          website: (document.getElementById('ch-upd-website')?.value || '').trim(),
          elapsedMs: Date.now() - openedAt,
          turnstileToken: tsToken,
        };

        if (!payload.name || !payload.address || !payload.city || !payload.country) {
          showErr(tr('errRequired'));
          return;
        }

        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = tr('updSubmitting'); }
        try {
          let fetchOpts;
          if (uploaded.length) {
            const fd = new FormData();
            fd.append('payload', JSON.stringify(payload));
            uploaded.forEach((it, idx) => fd.append('photos', it.blob, `update-${idx + 1}.${it.ext}`));
            fetchOpts = { method: 'POST', body: fd };
          } else {
            fetchOpts = {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            };
          }
          const r = await fetch(`${API_BASE}/churches/${encodeURIComponent(targetChurch.id)}/public-update-request`, fetchOpts);
          const data = await r.json().catch(() => ({}));
          if (r.ok) {
            form.hidden = true;
            if (successBox) successBox.hidden = false;
            photoUploader.clear();
            if (window.turnstile && tsWidgetId !== null) { window.turnstile.reset(tsWidgetId); tsToken = ''; }
          } else if (r.status === 429) {
            showErr(tr('errRateLimit'));
          } else if (data?.error === 'no_changes_provided') {
            showErr(tr('errNoChanges'));
          } else if (data?.error === 'photos_required_for_mode') {
            showErr(tr('errPhotosRequired'));
          } else if (data?.error === 'photo_too_large' || data?.error === 'payload_too_large') {
            showErr(tr('photoTooLarge'));
          } else if (data?.error === 'invalid_photo_format' || data?.error === 'invalid_photo') {
            showErr(tr('photoInvalid'));
          } else if (String(data?.error || '').startsWith('turnstile')) {
            showErr(tr('errTurnstile'));
            if (window.turnstile && tsWidgetId !== null) { window.turnstile.reset(tsWidgetId); tsToken = ''; }
          } else {
            showErr(tr('errGeneric'));
          }
        } catch {
          showErr(tr('errGeneric'));
        } finally {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = tr('updSubmit'); }
        }
      });
    })();

    // Initial render + Live Cloudflare D1 Fetch
    applyChurchesLang(window.EBPLang?.get?.() || lang, false);
    syncSortBtns();

    fetch(API_BASE + '/churches', { mode: 'cors' })
      .then(r => { if (!r.ok) throw new Error('err'); return r.json(); })
      .then(d => {
        churches = Array.isArray(d?.churches) ? d.churches : [];
        if (d?.viewerCoords && Number.isFinite(Number(d.viewerCoords.lat)) && Number.isFinite(Number(d.viewerCoords.lng))) {
          viewerCoords = { lat: Number(d.viewerCoords.lat), lng: Number(d.viewerCoords.lng), exact: false };
        }
        loaded = true;
        renderList();
        if (selectedId) {
          const hit = churches.find(c => c.id === selectedId);
          if (hit) {
            selectChurch(hit);
            if (wantsInitialUpdate) {
              setTimeout(() => openUpdateModalFn?.(hit), 180);
              try { history.replaceState(null, '', `/churches/?id=${encodeURIComponent(hit.id)}`); } catch {}
            }
          }
        } else if (wantsInitialUpdate && churches.length) {
          setTimeout(() => openUpdateModalFn?.(churches[0]), 180);
          try { history.replaceState(null, '', '/churches/'); } catch {}
        }
      })
      .catch(() => {
        loaded = true;
        loadErr = true;
        renderList();
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initChurchesPro);
  else initChurchesPro();
})();
