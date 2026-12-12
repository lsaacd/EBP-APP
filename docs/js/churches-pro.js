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
      directionsShort: 'Cómo llegar',
      directionsHide: 'Ocultar ruta',
      driving: 'Auto',
      walking: 'A pie',
      routeTitle: 'Ruta estimada',
      routeSteps: 'Indicaciones paso a paso',
      routeError: 'No se pudo trazar la ruta en este momento. Abre en Apple Maps o Google Maps.',
      openInApp: 'Abrir en App',
      appShort: 'App',
      lookBtn: 'Mirar',
      lookApple: 'Apple',
      lookGoogle: 'Google',
      lookAppleTip: 'Abrir vista de calle en Apple Mapas',
      lookGoogleTip: 'Abrir vista de calle en Google Maps',
      lookUnavailable: 'Vista de calle no disponible en esta ubicación.',
      copy: 'Copiar',
      copied: '¡Copiada!',
      share: 'Compartir',
      qrPrint: 'QR / Imprimir',
      qrShort: 'QR',
      serviceTimes: 'Horarios de culto',
      today: 'Hoy',
      happeningNow: 'En curso ahora',
      nextLabel: 'Próximo:',
      exploreStreet: 'Explorar calle (360°)',
      lookAroundTitle: 'Vista de calle · Apple Look Around',
      lookAroundNote: 'Apple Mapas puede no apuntar exactamente al templo.',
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
      addLocateLabel: '1. Buscar dirección o hacer clic en el mapa *',
      addLocateBtn: 'Ubicar',
      addPinHint: 'Escribe y elige una sugerencia, o haz clic directo sobre el edificio en el mapa (cambia a Satélite para mayor precisión).',
      addPinSet: 'Ubicación marcada:',
      mapTapToPin: 'Haz clic en el mapa o arrastra el pin',
      mapPinPlacedTip: 'Pin colocado · clic o arrastra para ajustar',
      addrSearchPlaceholder: 'Escribe una dirección (ej. 3109 Santa Fe St, Riverbank)…',
      updAddrSearchPlaceholder: 'Escribe la nueva dirección…',
      namePlaceholder: 'Ej. Modesto',
      pastorPlaceholder: 'Ej. Hno. Juan Pérez',
      streetPlaceholder: 'Calle y número',
      optionalPlaceholder: 'Opcional',
      emailPlaceholder: 'nombre@correo.com',
      reasonPlaceholder: 'Ej. Cambiamos el culto de oración a los miércoles a las 7:30 PM…',
      searchingAddresses: 'Buscando direcciones…',
      noAddressFound: 'No encontramos esa dirección. Intenta con calle y ciudad, o haz clic directo en el mapa.',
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
      membersTitle: 'Hermanos en esta iglesia',
      membersSubSignedOut: 'Inicia sesión para ver quiénes asisten aquí',
      membersCountOne: '1 hermano visible',
      membersCountMany: '{n} hermanos visibles',
      membersLoading: 'Cargando hermanos…',
      membersEmpty: 'Aún no hay hermanos visibles en esta iglesia.',
      membersEmptyHint: 'Quienes elijan esta congregación y activen su visibilidad en su perfil aparecerán aquí.',
      membersSignInPrompt: 'Inicia sesión para ver a los hermanos que eligieron aparecer en esta congregación.',
      membersSignInBtn: 'Iniciar sesión',
      membersRetry: 'No se pudo cargar. Reintentar',
      membersLoadMore: 'Ver más hermanos',
      memberSelf: 'Tú',
      memberFriends: 'Amistades',
      memberAdd: 'Agregar',
      memberAccept: 'Aceptar',
      memberPending: 'Pendiente',
      memberCancelTip: 'Cancelar solicitud',
      memberProfileTip: 'Ver perfil',
      memberErrVerify: 'Verifica tu correo electrónico para enviar o aceptar solicitudes.',
      memberErrRate: 'Has realizado demasiadas solicitudes. Intenta más tarde.',
      memberErrGeneric: 'No se pudo completar la acción. Intenta de nuevo.',
      photosLabel: 'Fotografías del templo (opcional)',
      photosDrop: 'Haz clic o arrastra hasta 3 fotos (JPG, PNG o WebP)',
      photosLimitNote: 'Se optimizan automáticamente (máx. 1.5 MB por foto · exterior o fachada)',
      photoTooLarge: 'Una de las fotos supera el límite de 1.5 MB incluso tras comprimirla.',
      photoInvalid: 'Solo se permiten imágenes JPG, PNG o WebP válidas.',
      photoMaxReached: 'Puedes adjuntar hasta 3 fotos por envío.',
      updEyebrow: 'ACTUALIZAR CONGREGACIÓN · VERIFICACIÓN',
      updTitle: 'Sugerir actualización',
      updVerifyNote: 'Elige qué cambió abajo y edita solo esas secciones. Ningún dato público cambiará hasta ser verificado.',
      updSelectChurch: '1. Congregación a actualizar *',
      updWhatChanged: '2. ¿Qué deseas actualizar? (elige una o varias)',
      updPickPrompt: 'Toca una o más opciones arriba para mostrar solo los campos que necesitas cambiar.',
      updSearchAddressLabel: 'Buscar nueva dirección o mover pin en el mapa',
      updTypeHours: 'Horarios',
      updTypePastor: 'Encargado / Nombre',
      updTypeAddress: 'Dirección / Mapa',
      updTypeContact: 'Contacto',
      updTypePhotos: 'Fotos',
      updTypeOther: 'Otro / Nota',
      publicContactTitle: 'Contacto público (opcional)',
      publicContactHint: 'Visible en la ficha pública de la iglesia para visitantes.',
      publicContactCard: 'Contacto',
      pubPhoneLabel: 'Teléfono',
      pubWhatsappLabel: 'WhatsApp',
      pubEmailLabel: 'Correo público',
      pubWebsiteLabel: 'Sitio web / Redes',
      contactCall: 'Llamar',
      contactWhatsapp: 'WhatsApp',
      contactEmail: 'Correo',
      contactWebsite: 'Sitio / Redes',
      updRelocateBtn: 'Reubicar pin',
      updPhotosHeading: 'Fotos de la iglesia',
      updPhotosKeep: 'Mantener actuales',
      updPhotosAdd: 'Agregar fotos nuevas',
      updPhotosReplace: 'Reemplazar fotos actuales',
      updReasonLabel: 'Nota o motivo del cambio',
      updContactLabel: 'Tu correo o teléfono (opcional)',
      updSubmit: 'Enviar propuesta de cambio',
      updSubmitting: 'Enviando propuesta…',
      updSuccessTitle: 'Propuesta enviada',
      updSuccessBody: 'Gracias por ayudarnos a mantener el directorio al día. Verificaremos los cambios antes de actualizar la ficha pública.',
      errPickSection: 'Elige al menos una opción de cambio arriba o escribe una nota explicando qué actualizar.',
      errNoChanges: 'Realiza al menos un cambio, adjunta una foto o escribe una nota explicando qué actualizar.',
      errPhotosRequired: 'Adjunta al menos una foto o desmarca la opción «Fotos».',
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
      directionsShort: 'Directions',
      directionsHide: 'Hide route',
      driving: 'Driving',
      walking: 'Walking',
      routeTitle: 'Estimated route',
      routeSteps: 'Turn-by-turn directions',
      routeError: 'Could not calculate route right now. Open in Apple Maps or Google Maps.',
      openInApp: 'Open in App',
      appShort: 'App',
      lookBtn: 'Look',
      lookApple: 'Apple',
      lookGoogle: 'Google',
      lookAppleTip: 'Open street view in Apple Maps',
      lookGoogleTip: 'Open street view in Google Maps',
      lookUnavailable: 'Street view is unavailable at this location.',
      copy: 'Copy',
      copied: 'Copied!',
      share: 'Share',
      qrPrint: 'QR / Print',
      qrShort: 'QR',
      serviceTimes: 'Service Times',
      today: 'Today',
      happeningNow: 'Happening now',
      nextLabel: 'Next:',
      exploreStreet: 'Explore street (360°)',
      lookAroundTitle: 'Street View · Apple Look Around',
      lookAroundNote: 'Apple Maps may not point directly at the church.',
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
      addLocateLabel: '1. Search address or click on the map *',
      addLocateBtn: 'Locate',
      addPinHint: 'Type and select a suggestion, or click directly on the building on the map (switch to Satellite for rooftop precision).',
      addPinSet: 'Location pinned:',
      mapTapToPin: 'Click map or drag pin',
      mapPinPlacedTip: 'Pin placed · click or drag to adjust',
      addrSearchPlaceholder: 'Start typing an address (e.g. 3109 Santa Fe St, Riverbank)…',
      updAddrSearchPlaceholder: 'Start typing the new address…',
      namePlaceholder: 'e.g. Modesto',
      pastorPlaceholder: 'e.g. Bro. John Doe',
      streetPlaceholder: 'Street number and name',
      optionalPlaceholder: 'Optional',
      emailPlaceholder: 'name@example.com',
      reasonPlaceholder: 'e.g. We moved Wednesday prayer service to 7:30 PM…',
      searchingAddresses: 'Searching addresses…',
      noAddressFound: 'Address not found. Try street + city, or click directly on the map.',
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
      membersTitle: 'Members at this church',
      membersSubSignedOut: 'Sign in to see brothers & sisters here',
      membersCountOne: '1 visible member',
      membersCountMany: '{n} visible members',
      membersLoading: 'Loading members…',
      membersEmpty: 'No visible members at this church yet.',
      membersEmptyHint: 'Members who select this congregation and enable directory visibility in their profile appear here.',
      membersSignInPrompt: 'Sign in to view brothers and sisters who chose to appear at this congregation.',
      membersSignInBtn: 'Sign in',
      membersRetry: 'Couldn’t load members. Retry',
      membersLoadMore: 'See more members',
      memberSelf: 'You',
      memberFriends: 'Friends',
      memberAdd: 'Add',
      memberAccept: 'Accept',
      memberPending: 'Pending',
      memberCancelTip: 'Cancel request',
      memberProfileTip: 'View profile',
      memberErrVerify: 'Verify your email address to send or accept friend requests.',
      memberErrRate: 'Too many requests. Please try again later.',
      memberErrGeneric: 'Could not complete that action. Please try again.',
      photosLabel: 'Church photos (optional)',
      photosDrop: 'Click or drag up to 3 photos (JPG, PNG, or WebP)',
      photosLimitNote: 'Auto-optimized before upload (max 1.5 MB/photo · exterior or front view)',
      photoTooLarge: 'One of the photos exceeds the 1.5 MB limit even after compression.',
      photoInvalid: 'Only valid JPG, PNG, or WebP images are supported.',
      photoMaxReached: 'You can attach up to 3 photos per submission.',
      updEyebrow: 'UPDATE CONGREGATION · VERIFICATION',
      updTitle: 'Suggest an update',
      updVerifyNote: 'Choose what changed below and edit only those sections. Nothing goes live until manually verified.',
      updSelectChurch: '1. Congregation to update *',
      updWhatChanged: '2. What would you like to update? (pick one or more)',
      updPickPrompt: 'Tap one or more options above to show only the fields you want to change.',
      updSearchAddressLabel: 'Search new address or move pin on the map',
      updTypeHours: 'Service hours',
      updTypePastor: 'Pastor / Name',
      updTypeAddress: 'Address / Map pin',
      updTypeContact: 'Contact',
      updTypePhotos: 'Photos',
      updTypeOther: 'Other / Note',
      publicContactTitle: 'Public contact (optional)',
      publicContactHint: 'Visible on the public church card for visitors.',
      publicContactCard: 'Contact',
      pubPhoneLabel: 'Phone',
      pubWhatsappLabel: 'WhatsApp',
      pubEmailLabel: 'Public email',
      pubWebsiteLabel: 'Website / Social',
      contactCall: 'Call',
      contactWhatsapp: 'WhatsApp',
      contactEmail: 'Email',
      contactWebsite: 'Website / Social',
      updRelocateBtn: 'Re-locate pin',
      updPhotosHeading: 'Church photos',
      updPhotosKeep: 'Keep current',
      updPhotosAdd: 'Add new photos',
      updPhotosReplace: 'Replace current photos',
      updReasonLabel: 'Note or reason for update',
      updContactLabel: 'Your email or phone (optional)',
      updSubmit: 'Send update request',
      updSubmitting: 'Sending update…',
      updSuccessTitle: 'Update request sent',
      updSuccessBody: 'Thank you for keeping our directory accurate! We will review your proposed changes before updating the public listing.',
      errPickSection: 'Select at least one option above or write a note explaining what to update.',
      errNoChanges: 'Please edit at least one field, attach a photo, or add a note describing what changed.',
      errPhotosRequired: 'Please attach at least one photo or uncheck “Photos”.',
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
      appleLook: hasLL ? `https://maps.apple.com/?ll=${ll}&q=${q}` : `https://maps.apple.com/?q=${q}`,
      google: hasLL ? `https://www.google.com/maps/dir/?api=1&destination=${ll}` : `https://www.google.com/maps/search/?api=1&query=${q}`,
      googleStreetView: hasLL ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${ll}` : `https://www.google.com/maps/search/?api=1&query=${q}`,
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
    let sharedLookAround = null;
    let sharedLookAroundKey = '';
    let sharedLookAroundMode = 'none'; // 'none' | 'pip'
    let sharedLookAroundReq = 0;
    let activeLookAroundPipChurch = null;
    let lookAroundAnnotation = null;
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

    const getMobilePeekHeight = () => {
      const mapH = box ? Math.round(box.getBoundingClientRect().height) : 0;
      if (!mapH) return 160;
      if (window.innerHeight <= 700) return Math.max(136, Math.min(172, Math.round(mapH * 0.29)));
      return Math.max(148, Math.min(214, Math.round(mapH * 0.31)));
    };

    const calcApplePadding = () => {
      if (window.innerWidth > 960 && !sidebarCollapsed && !sidebarMinimized) {
        const w = floatSheet ? Math.round(floatSheet.getBoundingClientRect().width) : customSheetWidth;
        return new mk.Padding(18, 18, 18, Math.max(340, Math.min(720, (w || customSheetWidth) + 26)));
      }
      if (window.innerWidth <= 960) {
        const mapH = box ? Math.round(box.getBoundingClientRect().height) : 0;
        if (shell.classList.contains('is-la-pip-open')) {
          const topPad = mapH ? Math.min(Math.round(mapH * 0.48), 240) : 210;
          return new mk.Padding(topPad, 14, 16, 14);
        }
        if (shell.classList.contains('mobile-mode-map')) {
          const peek = getMobilePeekHeight();
          const maxBot = mapH ? Math.round(mapH * 0.44) : 220;
          const botPad = Math.max(16, Math.min(maxBot, peek + 10));
          return new mk.Padding(52, 12, botPad, 12);
        }
      }
      return new mk.Padding(16, 16, 16, 16);
    };

    const MAP_TYPES = mk ? (mk.Map?.MapTypes || mk.MapType || { Standard: 'standard', MutedStandard: 'mutedStandard', Hybrid: 'hybrid', Satellite: 'satellite' }) : null;
    const COLOR_SCHEMES = mk ? (mk.Map?.ColorSchemes || mk.ColorScheme || { Light: 'light', Dark: 'dark' }) : null;
    const VIS = mk ? (mk.FeatureVisibility || { Hidden: 'hidden', Adaptive: 'adaptive', Visible: 'visible' }) : null;

    // Reusable Smooth Cursor-Anchored Mouse-Wheel Zoom for Apple MapKit JS (Main Map + Modal Mini-Maps)
    function attachAppleWheelZoom(targetEl, getMapInstance, stopProp = false) {
      if (!targetEl) return;
      targetEl.addEventListener('wheel', e => {
        const m = getMapInstance();
        if (!m || !mk) return;
        if (Math.abs(e.deltaY) < 0.01) return;
        e.preventDefault();
        if (stopProp) e.stopPropagation();
        let dy = e.deltaY;
        if (e.deltaMode === 1) dy *= 28;
        else if (e.deltaMode === 2) dy *= 240;
        const clamped = Math.max(-180, Math.min(180, dy));
        const scale = Math.exp(clamped * (e.ctrlKey ? 0.0085 : 0.0026));
        const curRegion = m.region;
        const nextLatD = Math.max(0.0005, Math.min(110, curRegion.span.latitudeDelta * scale));
        const nextLngD = Math.max(0.0005, Math.min(170, curRegion.span.longitudeDelta * scale));
        const ratioLat = nextLatD / curRegion.span.latitudeDelta;
        const ratioLng = nextLngD / curRegion.span.longitudeDelta;

        let nextCenter = curRegion.center;
        try {
          const anchor = m.convertPointOnPageToCoordinate(new DOMPoint(e.pageX, e.pageY));
          if (anchor && Number.isFinite(anchor.latitude) && Number.isFinite(anchor.longitude)) {
            const newLat = anchor.latitude + (curRegion.center.latitude - anchor.latitude) * ratioLat;
            const newLng = anchor.longitude + (curRegion.center.longitude - anchor.longitude) * ratioLng;
            if (Math.abs(newLat) <= 85 && Math.abs(newLng) <= 180) {
              nextCenter = new mk.Coordinate(newLat, newLng);
            }
          }
        } catch {}

        m.setRegionAnimated(
          new mk.CoordinateRegion(nextCenter, new mk.CoordinateSpan(nextLatD, nextLngD)),
          false,
        );
      }, { passive: false });
    }

    function createAppleMapInstance(initialRegion = null) {
      const reg = initialRegion || new mk.CoordinateRegion(new mk.Coordinate(36.7, -119.5), new mk.CoordinateSpan(6.5, 6.5));
      const inst = new mk.Map(canvas, {
        center: reg.center,
        region: reg,
        padding: calcApplePadding(),
        mapType: MAP_TYPES.Standard,
        colorScheme: currentLayer === 'night3d' ? COLOR_SCHEMES.Dark : COLOR_SCHEMES.Light,
        showsCompass: compassToggle && !compassToggle.checked ? VIS.Hidden : VIS.Visible,
        showsMapTypeControl: false,
        showsZoomControl: false,
        showsScale: scaleToggle && !scaleToggle.checked ? VIS.Hidden : VIS.Visible,
        showsPointsOfInterest: poiToggle ? poiToggle.checked : true,
        isRotationEnabled: true,
        isScrollEnabled: true,
        isZoomEnabled: true,
      });

      // Built-in clustering visual (for future scale to 20+ churches!)
      inst.annotationForCluster = cluster => new mk.Annotation(cluster.coordinate, () => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ebp-cluster-bubble';
        b.textContent = String(cluster.memberAnnotations.length);
        b.addEventListener('click', e => {
          e.stopPropagation();
          if (map) map.showItems(cluster.memberAnnotations, { animate: true, padding: calcApplePadding() });
        });
        return b;
      });

      return inst;
    }

    if (mk && typeof mk.Map === 'function') {
      map = createAppleMapInstance();
      box.dataset.mapEngine = 'apple-mapkit';

      attachAppleWheelZoom(canvas, () => map, false);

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

    // Mobile Expand / Contract Sheet Toggle (supports both tap AND vertical swipe on the grabber!)
    function syncMobileSheetToggleLabel() {
      if (!mobileSheetToggleBtn) return;
      const expanded = shell.classList.contains('is-mobile-sheet-expanded');
      mobileSheetToggleBtn.setAttribute('aria-expanded', String(expanded));
      const lbl = mobileSheetToggleBtn.querySelector('[data-mobile-toggle-label]');
      if (lbl) lbl.textContent = tr(expanded ? 'contractList' : 'expandList');
    }

    function setMobileSheetExpanded(expanded) {
      shell.classList.toggle('is-mobile-sheet-expanded', !!expanded);
      syncMobileSheetToggleLabel();
    }

    if (mobileSheetToggleBtn) {
      let dragStartY = 0;
      let dragMoved = false;
      let suppressClick = false;
      mobileSheetToggleBtn.addEventListener('pointerdown', e => {
        if (window.innerWidth > 960) return;
        dragStartY = e.clientY;
        dragMoved = false;
        try { mobileSheetToggleBtn.setPointerCapture(e.pointerId); } catch {}
      });
      mobileSheetToggleBtn.addEventListener('pointermove', e => {
        if (window.innerWidth > 960 || !dragStartY) return;
        const dy = e.clientY - dragStartY;
        if (Math.abs(dy) >= 26) {
          dragMoved = true;
          suppressClick = true;
          setMobileSheetExpanded(dy < 0);
          dragStartY = 0;
        }
      });
      const resetDrag = () => {
        dragStartY = 0;
        if (dragMoved) setTimeout(() => { suppressClick = false; }, 120);
      };
      mobileSheetToggleBtn.addEventListener('pointerup', resetDrag);
      mobileSheetToggleBtn.addEventListener('pointercancel', resetDrag);
      mobileSheetToggleBtn.addEventListener('click', () => {
        if (suppressClick) { suppressClick = false; return; }
        setMobileSheetExpanded(!shell.classList.contains('is-mobile-sheet-expanded'));
      });
    }

    // Tapping the exposed map strip above an expanded mobile sheet collapses it cleanly like iOS Maps
    canvas?.addEventListener('pointerdown', e => {
      if (window.innerWidth <= 960 && shell.classList.contains('is-mobile-sheet-expanded')) {
        if (e.target && e.target.closest?.('.ebp-pin-marker, .ch-map-toolbar, .ch-layers-popover, .ch-la-pip')) return;
        setMobileSheetExpanded(false);
      }
    }, { passive: true });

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
      if (mode === 'map' && map && mk) {
        setTimeout(() => { map.padding = calcApplePadding(); }, 60);
      }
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
          let pad;
          if (window.innerWidth > 960) {
            const leftPad = !sidebarCollapsed ? Math.max(440, (customSheetWidth || 408) + 46) : 56;
            pad = new mk.Padding(78, 96, 98, leftPad);
          } else {
            const mapH = box ? Math.round(box.getBoundingClientRect().height) : 480;
            const peek = shell.classList.contains('is-la-pip-open') ? 24 : getMobilePeekHeight();
            const topPad = shell.classList.contains('is-la-pip-open') ? Math.min(Math.round(mapH * 0.48), 240) : 58;
            const botPad = Math.min(Math.round(mapH * 0.48), peek + 26);
            pad = new mk.Padding(topPad, 34, botPad, 34);
          }
          map.showItems(items, { animate: true, padding: pad });
        }
      } else if (mlMap && mlMarkers.length) {
        const bounds = new window.maplibregl.LngLatBounds();
        churches.forEach(c => { if (Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))) bounds.extend([Number(c.lng), Number(c.lat)]); });
        if (!bounds.isEmpty()) mlMap.fitBounds(bounds, { padding: 70, maxZoom: 11, duration: 480 });
      }
    }
    fitBtn?.addEventListener('click', fitAllChurches);

    function renderMapPins(list, opts = {}) {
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
        if (!selectedId && !opts.skipAutoFit && anns.length) fitAllChurches();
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
            : calcApplePadding();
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
      const key = `${origin.lat.toFixed(3)},${origin.lng.toFixed(3)}:${church.id}:${mode}:${lang}`;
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

    // ── Floating Apple Look Around PiP + Map Side Binoculars + Fullscreen 360° (iOS Apple Maps Parity) ──
    const BINOCULARS_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.2 4.8C6.4 4.3 6.9 4 7.5 4h2.1c.6 0 1 .45 1 1.05v7.55H2.95L6.2 4.8ZM17.8 4.8C17.6 4.3 17.1 4 16.5 4h-2.1c-.6 0-1 .45-1 1.05v7.55h7.65L17.8 4.8ZM10.3 9.2h3.4v1.5h-3.4V9.2Zm.2 2.4h3v1.2h-3v-1.2Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M6.5 10.8a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8Zm0 2.1a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6Zm11-2.1a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8Zm0 2.1a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6Z"/></svg>';
    const APPLE_SVG = '<svg class="ch-look-brand-ico" viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z"/></svg>';
    const GOOGLE_SVG = '<svg class="ch-look-brand-ico" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>';
    const mapLookStack = document.getElementById('ch-map-look-stack');
    const mapLookBtn = document.getElementById('ch-map-look-btn');
    const laPip = document.getElementById('ch-la-pip');
    const laPipMount = document.getElementById('ch-la-pip-mount');
    const laPipLabel = document.getElementById('ch-la-pip-label');
    const laPipExpand = document.getElementById('ch-la-pip-expand');
    const laPipClose = document.getElementById('ch-la-pip-close');
    const laDialog = document.getElementById('ch-lookaround-dialog');
    const laMount = document.getElementById('ch-la-full-mount');
    const laTitle = document.getElementById('ch-la-title');
    const laClose = document.getElementById('ch-la-close');

    if (mapLookStack && mk && typeof mk.LookAround === 'function') {
      mapLookStack.hidden = false;
    }

    function compassBearingDeg(fromLat, fromLng, toLat, toLng) {
      const r = Math.PI / 180;
      const dLon = (toLng - fromLng) * r;
      const y = Math.sin(dLon) * Math.cos(toLat * r);
      const x = Math.cos(fromLat * r) * Math.sin(toLat * r) - Math.sin(fromLat * r) * Math.cos(toLat * r) * Math.cos(dLon);
      return ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
    }

    function removeLookAroundMarker() {
      if (lookAroundAnnotation && map) {
        try { map.removeAnnotation(lookAroundAnnotation); } catch {}
      }
      lookAroundAnnotation = null;
    }

    function addLookAroundMarkerAt(coord) {
      if (!map || !mk || !coord) return;
      removeLookAroundMarker();
      lookAroundAnnotation = new mk.Annotation(coord, () => {
        const pin = document.createElement('div');
        pin.className = 'ch-la-map-marker';
        pin.setAttribute('aria-label', tr('lookBtn'));
        pin.innerHTML = BINOCULARS_SVG;
        return pin;
      }, { collisionMode: mk.Annotation.CollisionMode?.None });
      map.addAnnotation(lookAroundAnnotation);
    }

    function destroyAnyStrayLookAroundViews() {
      if (mk && Array.isArray(mk.lookAroundViews)) {
        [...mk.lookAroundViews].forEach(v => { try { v.destroy?.(); } catch {} });
      }
    }

    function destroySharedLookAround() {
      sharedLookAroundReq++;
      if (sharedLookAround) {
        try { sharedLookAround.destroy?.(); } catch {}
        sharedLookAround = null;
      }
      sharedLookAroundKey = '';
      sharedLookAroundMode = 'none';
      destroyAnyStrayLookAroundViews();
      if (laPipMount) laPipMount.innerHTML = '';
    }

    function applyLookAroundMode(inst, interactive) {
      if (!inst) return;
      try {
        inst.isNavigationEnabled = !!interactive;
        inst.isScrollEnabled = !!interactive;
        inst.isZoomEnabled = !!interactive;
        inst.showsRoadLabels = !!interactive;
        inst.showsPointsOfInterest = !!interactive;
      } catch {}
    }

    function syncLookTileActiveState() {
      const pipOpen = Boolean(laPip && !laPip.hidden);
      const tileOpen = Boolean(pipOpen && activeLookAroundPipChurch && activeLookAroundPipChurch.id === selectedId);
      detailWrap?.querySelectorAll('[data-look-apple]').forEach(ab => {
        ab.classList.toggle('is-look-active', tileOpen);
        ab.setAttribute('aria-pressed', String(tileOpen));
      });
      if (mapLookBtn) {
        mapLookBtn.classList.toggle('is-look-active', pipOpen);
        mapLookBtn.setAttribute('aria-pressed', String(pipOpen));
        mapLookBtn.title = tr('lookBtn') + ' (Look Around)';
        mapLookBtn.setAttribute('aria-label', tr('lookBtn'));
      }
    }

    function aimLookAroundAtBuilding(inst, lat, lng) {
      if (!inst) return null;
      let cam = null;
      try { cam = inst.centerCoordinate; } catch {}
      if (!cam || !Number.isFinite(cam.latitude) || !Number.isFinite(cam.longitude)) return cam;
      const distMi = haversineMiles({ lat: cam.latitude, lng: cam.longitude }, { lat, lng });
      if (distMi >= 0.0005) {
        const bearing = compassBearingDeg(cam.latitude, cam.longitude, lat, lng);
        const applyHeading = () => {
          try {
            inst.heading = bearing;
            inst.pitch = 2;
            inst.requireRender?.();
          } catch {}
        };
        applyHeading();
        requestAnimationFrame(applyHeading);
        setTimeout(applyHeading, 120);
      }
      return cam;
    }

    function mountSharedLookAround({ key, church, lat, lng, mountEl, interactive, onAllFailed }) {
      if (!mk || typeof mk.LookAround !== 'function' || !mountEl) return;
      const myReq = ++sharedLookAroundReq;
      if (sharedLookAround) {
        try { sharedLookAround.destroy?.(); } catch {}
        sharedLookAround = null;
      }
      sharedLookAroundKey = '';
      sharedLookAroundMode = 'none';
      destroyAnyStrayLookAroundViews();
      mountEl.innerHTML = '';

      // Always initialize Look Around with mk.Coordinate (NEVER mk.Place — Apple's PlaceStorefront
      // JSON for residential/church addresses can omit photoPosition/parentTile and abort MapKit WASM!).
      let inst;
      try {
        inst = new mk.LookAround(mountEl, new mk.Coordinate(lat, lng), {
          isNavigationEnabled: !!interactive,
          isScrollEnabled: !!interactive,
          isZoomEnabled: !!interactive,
          showsPointsOfInterest: !!interactive,
          showsRoadLabels: !!interactive,
          showsDialogControl: false,
          showsCloseControl: false,
        });
      } catch {
        onAllFailed?.();
        return;
      }

      sharedLookAround = inst;
      sharedLookAroundKey = key;
      sharedLookAroundMode = interactive ? 'pip' : 'inline';

      inst.addEventListener?.('load', () => {
        if (myReq !== sharedLookAroundReq || sharedLookAround !== inst) return;
        const cam = !church?._rawMapCenter
          ? aimLookAroundAtBuilding(inst, lat, lng)
          : (() => { try { return inst.centerCoordinate; } catch { return null; } })();
        // Move the blue Binoculars pin onto the street capture point (beside the church house pin, like iOS Apple Maps!)
        if (cam && lookAroundAnnotation && sharedLookAroundMode === 'pip') {
          try { lookAroundAnnotation.coordinate = cam; } catch {}
        }
      });

      inst.addEventListener?.('error', () => {
        if (myReq !== sharedLookAroundReq || sharedLookAround !== inst) return;
        try { inst.destroy?.(); } catch {}
        sharedLookAround = null;
        sharedLookAroundKey = '';
        sharedLookAroundMode = 'none';
        onAllFailed?.();
      });
    }

    function syncLookAroundFullscreenUI() {
      const fs = Boolean(laPip && laPip.classList.contains('is-fullscreen'));
      if (laPipExpand) {
        laPipExpand.setAttribute('aria-pressed', String(fs));
        const tip = tr(fs ? 'exitExpand' : 'expand');
        laPipExpand.setAttribute('aria-label', tip);
        laPipExpand.title = tip;
        const expIco = laPipExpand.querySelector('.ch-la-ico-expand');
        const shrIco = laPipExpand.querySelector('.ch-la-ico-shrink');
        if (expIco) expIco.hidden = fs;
        if (shrIco) shrIco.hidden = !fs;
      }
      if (laPipClose) {
        const closeIco = laPipClose.querySelector('.ch-la-ico-close');
        const closeLbl = laPipClose.querySelector('[data-la-close-label]');
        if (closeIco) closeIco.hidden = !fs;
        if (closeLbl) closeLbl.textContent = tr(fs ? 'exitExpand' : 'done');
        laPipClose.setAttribute('aria-label', tr(fs ? 'exitExpand' : 'done'));
      }
    }

    function setLookAroundFullscreen(active) {
      const next = Boolean(active && laPip && !laPip.hidden);
      if (laPip) laPip.classList.toggle('is-fullscreen', next);
      document.body.classList.toggle('is-la-fullscreen', next);
      syncLookAroundFullscreenUI();
      requestAnimationFrame(() => {
        try { window.dispatchEvent(new Event('resize')); } catch {}
      });
    }

    function closeLookAroundPip() {
      setLookAroundFullscreen(false);
      activeLookAroundPipChurch = null;
      if (laPip) laPip.hidden = true;
      shell.classList.remove('is-la-pip-open');
      if (map && mk) map.padding = calcApplePadding();
      removeLookAroundMarker();
      destroySharedLookAround();
      syncLookTileActiveState();
    }

    function openLookAroundPip(c) {
      if (!c || !laPip || !laPipMount || !mk || typeof mk.LookAround !== 'function') return;
      const lat = Number(c.lat), lng = Number(c.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const key = c.id || `map:${lat.toFixed(5)},${lng.toFixed(5)}`;
      const canReparent = Boolean(sharedLookAround && sharedLookAroundKey === key && sharedLookAround.element);

      destroyLookAroundFull();
      removeLookAroundMarker();

      if (window.innerWidth <= 960) {
        setMobileMode('map');
        setMobileSheetExpanded(false);
      }
      activeLookAroundPipChurch = c;
      if (laPipLabel) {
        laPipLabel.textContent = c._rawMapCenter
          ? tr('lookBtn')
          : [c.address, churchDisplayName(c.name, c.city)].filter(Boolean).join(' · ');
      }
      laPip.hidden = false;
      shell.classList.add('is-la-pip-open');
      if (map && mk) map.padding = calcApplePadding();

      let markerCoord = new mk.Coordinate(lat, lng);
      if (canReparent) {
        try {
          const existingCam = sharedLookAround.centerCoordinate;
          if (existingCam && Number.isFinite(existingCam.latitude)) markerCoord = existingCam;
        } catch {}
      }
      if (map) {
        addLookAroundMarkerAt(markerCoord);
        map.setRegionAnimated(new mk.CoordinateRegion(new mk.Coordinate(lat, lng), new mk.CoordinateSpan(0.0042, 0.0042)), true);
      }

      if (canReparent) {
        // 0ms INSTANT reparent from sidebar preview into floating map PiP — ZERO spinner, ZERO reload!
        laPipMount.innerHTML = '';
        laPipMount.appendChild(sharedLookAround.element);
        applyLookAroundMode(sharedLookAround, true);
        sharedLookAroundMode = 'pip';
        sharedLookAround.requireRender?.();
      } else {
        mountSharedLookAround({
          key,
          church: c,
          lat,
          lng,
          mountEl: laPipMount,
          interactive: true,
          onAllFailed: () => {
            closeLookAroundPip({ restorePreview: false });
            showToast(tr('lookUnavailable'));
          },
        });
      }
      syncLookTileActiveState();
    }

    // Apple Maps Side Toolbar Binoculars Button (Right Stack above Compass)
    mapLookBtn?.addEventListener('click', () => {
      if (laPip && !laPip.hidden) {
        closeLookAroundPip({ restorePreview: true });
        return;
      }
      if (selectedId) {
        const hit = churches.find(x => x.id === selectedId);
        if (hit) { openLookAroundPip(hit); return; }
      }
      if (map && map.region && map.region.span.latitudeDelta < 0.12) {
        const ctr = map.region.center;
        openLookAroundPip({
          id: `map:${ctr.latitude.toFixed(5)},${ctr.longitude.toFixed(5)}`,
          name: tr('lookBtn'),
          address: '',
          lat: ctr.latitude,
          lng: ctr.longitude,
          _rawMapCenter: true,
        });
        return;
      }
      if (churches.length) {
        const ref = map?.region?.center
          ? { lat: map.region.center.latitude, lng: map.region.center.longitude }
          : activeOrigin();
        const idx = ref ? nearestIndex(ref, churches) : 0;
        const pick = churches[idx >= 0 ? idx : 0];
        if (pick) openLookAroundPip(pick);
      }
    });

    laPipClose?.addEventListener('click', () => closeLookAroundPip({ restorePreview: true }));
    laPipExpand?.addEventListener('click', () => {
      if (!activeLookAroundPipChurch || !laPip || laPip.hidden) return;
      setLookAroundFullscreen(!laPip.classList.contains('is-fullscreen'));
    });

    function destroyLookAroundFull() {
      if (activeLookAroundFull) {
        try { activeLookAroundFull.destroy?.(); } catch {}
        activeLookAroundFull = null;
      }
      if (laMount) laMount.innerHTML = '';
    }
    function openLookAroundFull(c, sceneOrCoord = null) {
      if (!laDialog || !laMount || !mk || typeof mk.LookAround !== 'function') return;
      const lat = Number(c.lat), lng = Number(c.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      destroySharedLookAround();
      closeLookAroundPip({ restorePreview: false });
      destroyLookAroundFull();
      destroyAnyStrayLookAroundViews();
      if (laTitle) laTitle.textContent = `${churchDisplayName(c.name, c.city)} · ${tr('lookAroundTitle')}`;
      laDialog.showModal ? laDialog.showModal() : laDialog.setAttribute('open', '');
      try {
        activeLookAroundFull = new mk.LookAround(laMount, sceneOrCoord || new mk.Coordinate(lat, lng), {
          isNavigationEnabled: true,
          isScrollEnabled: true,
          isZoomEnabled: true,
          showsPointsOfInterest: true,
          showsRoadLabels: true,
          showsDialogControl: false,
          showsCloseControl: false,
        });
        if (!sceneOrCoord && !c._rawMapCenter) {
          const fullInst = activeLookAroundFull;
          fullInst.addEventListener?.('load', () => {
            if (activeLookAroundFull === fullInst) aimLookAroundAtBuilding(fullInst, lat, lng);
          });
        }
        activeLookAroundFull.addEventListener?.('error', () => {
          destroyLookAroundFull();
          laDialog.close?.();
          showToast(tr('lookUnavailable'));
        });
      } catch {
        laDialog.close?.();
      }
    }
    laClose?.addEventListener('click', () => { destroyLookAroundFull(); laDialog?.close?.(); });
    laDialog?.addEventListener('close', () => {
      destroyLookAroundFull();
    });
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
    function renderDetail(c) {
      if (!detailWrap || !listWrap) return;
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
      if (c.pastorName) headTxt.appendChild(el('p', 'ch-pastor', servantDisplayName(c.pastorName)));

      // Live Distance + Driving ETA pill (and dynamically syncs primary Directions CTA button!)
      let liveDriveLabel = '';
      let updateRouteBtnLabel = () => {};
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
          liveDriveLabel = formatDriveTime(r.travelSeconds);
          updateRouteBtnLabel();
        });
      }
      headTxt.appendChild(etaEl);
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

      // 4. Primary Interactive Route Button (with live "Directions · 58 min" iOS parity!) + Multi-App Handoff Links + Glass Action Tiles
      const handoff = mapHandoffUrls(c);
      const ROUTE_ARROW_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m11.3 2.7-8.6 8.6a1 1 0 0 0 0 1.4l8.6 8.6a1 1 0 0 0 1.4 0l8.6-8.6a1 1 0 0 0 0-1.4l-8.6-8.6a1 1 0 0 0-1.4 0Z"/><path d="M9 14v-2a2 2 0 0 1 2-2h4"/><path d="m13 8 2 2-2 2"/></svg>';
      const routeBtn = el('button', 'ch-action-primary-full');
      routeBtn.type = 'button';
      detailWrap.appendChild(routeBtn);

      // Expandable Route Preview Panel (Driving / Walking + Turn-by-Turn + Apple/Google/Waze)
      const routePanel = el('div', 'ch-route-panel');
      routePanel.hidden = true;

      updateRouteBtnLabel = () => {
        const label = !routePanel.hidden
          ? tr('directionsHide')
          : liveDriveLabel
            ? `${tr('directionsShort')} · ${liveDriveLabel}`
            : tr('directions');
        routeBtn.innerHTML = `${ROUTE_ARROW_SVG}<span>${label}</span>`;
      };
      updateRouteBtnLabel();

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
        updateRouteBtnLabel();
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
        updateRouteBtnLabel();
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
        if (mode === 'driving') {
          liveDriveLabel = formatDriveTime(r.travelSeconds);
        }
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
          updateRouteBtnLabel();
        } else {
          loadAndShowRoute(routeMode);
        }
      });
      driveBtn.addEventListener('click', () => loadAndShowRoute('driving'));
      walkBtn.addEventListener('click', () => loadAndShowRoute('walking'));

      // Helper: build the two Street View alternative buttons (Apple Look Around + Google Street View)
      const hasCoords = Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng));
      const canInlineAppleLook = Boolean(mk && typeof mk.LookAround === 'function' && hasCoords);
      function buildStreetViewAlternatives(onPick) {
        const alts = el('div', 'ch-look-alts');
        if (canInlineAppleLook) {
          const appleBtn = el('button', 'ch-look-alt-btn is-apple');
          appleBtn.type = 'button';
          appleBtn.dataset.lookApple = '1';
          appleBtn.setAttribute('aria-pressed', 'false');
          appleBtn.title = tr('lookAppleTip');
          appleBtn.innerHTML = `${APPLE_SVG}<span>${tr('lookApple')}</span>`;
          appleBtn.addEventListener('click', () => {
            if (laPip && !laPip.hidden && activeLookAroundPipChurch?.id === c.id) {
              closeLookAroundPip();
            } else {
              openLookAroundPip(c);
            }
            onPick?.();
          });
          alts.appendChild(appleBtn);
        } else {
          const appleLink = el('a', 'ch-look-alt-btn is-apple');
          appleLink.href = handoff.appleLook;
          appleLink.target = '_blank';
          appleLink.rel = 'noopener noreferrer';
          appleLink.title = tr('lookAppleTip');
          appleLink.innerHTML = `${APPLE_SVG}<span>${tr('lookApple')}</span><span class="ch-look-ext" aria-hidden="true">↗</span>`;
          appleLink.addEventListener('click', () => onPick?.());
          alts.appendChild(appleLink);
        }

        const googleLink = el('a', 'ch-look-alt-btn is-google');
        googleLink.href = handoff.googleStreetView;
        googleLink.target = '_blank';
        googleLink.rel = 'noopener noreferrer';
        googleLink.title = tr('lookGoogleTip');
        googleLink.innerHTML = `${GOOGLE_SVG}<span>${tr('lookGoogle')}</span><span class="ch-look-ext" aria-hidden="true">↗</span>`;
        googleLink.addEventListener('click', () => onPick?.());
        alts.appendChild(googleLink);
        return alts;
      }

      // Compact Glass Action Tiles: App | Copiar | Compartir | QR
      const tiles = el('div', 'ch-action-tiles-4');

      const appTile = el('a', 'ch-action-tile');
      appTile.href = `el-buen-pastor-himnario://churches?id=${encodeURIComponent(c.id)}`;
      appTile.title = tr('openInApp');
      appTile.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/></svg><span>${tr('appShort')}</span>`;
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
      qrTile.title = tr('qrPrint');
      qrTile.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v3h-3M14 20h6"/></svg><span>${tr('qrShort')}</span>`;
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

      // 5b. Public Visitor Contact Card (Call, WhatsApp, Email, Website)
      const pubContacts = [];
      if (c.publicPhone && String(c.publicPhone).trim()) {
        const phone = String(c.publicPhone).trim();
        const tel = phone.replace(/[^\d+]/g, '');
        if (tel) {
          pubContacts.push({
            kind: 'phone',
            label: tr('contactCall'),
            value: phone,
            href: `tel:${tel}`,
            external: false,
            icon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
          });
        }
      }
      if (c.publicWhatsapp && String(c.publicWhatsapp).trim()) {
        const wa = String(c.publicWhatsapp).trim();
        const digits = wa.replace(/\D/g, '');
        if (digits.length >= 7) {
          pubContacts.push({
            kind: 'whatsapp',
            label: tr('contactWhatsapp'),
            value: wa,
            href: `https://wa.me/${digits}`,
            external: true,
            icon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
          });
        }
      }
      if (c.publicEmail && String(c.publicEmail).trim()) {
        const em = String(c.publicEmail).trim();
        pubContacts.push({
          kind: 'email',
          label: tr('contactEmail'),
          value: em,
          href: `mailto:${encodeURIComponent(em)}`,
          external: false,
          icon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
        });
      }
      if (c.publicWebsite && String(c.publicWebsite).trim()) {
        const rawWeb = String(c.publicWebsite).trim();
        const webHref = /^https?:\/\//i.test(rawWeb) ? rawWeb : `https://${rawWeb}`;
        const webDisp = rawWeb.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');
        pubContacts.push({
          kind: 'website',
          label: tr('contactWebsite'),
          value: webDisp,
          href: webHref,
          external: true,
          icon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
        });
      }
      if (pubContacts.length) {
        const cc = el('div', 'ch-contact-card');
        cc.appendChild(el('span', 'doc-toc-title', tr('publicContactCard')));
        pubContacts.forEach(item => {
          const row = el('a', `ch-contact-row is-${item.kind}`);
          row.href = item.href;
          if (item.external) {
            row.target = '_blank';
            row.rel = 'noopener noreferrer';
          }
          const ico = el('span', 'ch-contact-ico');
          ico.innerHTML = item.icon;
          const copy = el('div', 'ch-contact-copy');
          copy.append(el('strong', '', item.label), el('span', '', item.value));
          const chev = el('span', 'ch-contact-chev', item.external ? '↗' : '›');
          chev.setAttribute('aria-hidden', 'true');
          row.append(ico, copy, chev);
          cc.appendChild(row);
        });
        detailWrap.appendChild(cc);
      }

      // 6. Compact Street View ("Mirar") Card with Apple Look Around & Google Street View Alternatives
      if (hasCoords) {
        const lookWrap = el('div', 'ch-look-wrap');
        const lookCard = el('div', 'ch-look-card');
        const lookLabel = el('div', 'ch-look-label');
        const lookIco = el('span', 'ch-look-ico');
        lookIco.innerHTML = BINOCULARS_SVG.replace('<svg ', '<svg width="15" height="15" ');
        lookLabel.append(lookIco, el('strong', '', tr('lookBtn')));
        lookCard.append(lookLabel, buildStreetViewAlternatives());
        const laNote = el('p', 'ch-lookaround-note', tr('lookAroundNote'));
        lookWrap.append(lookCard, laNote);
        detailWrap.appendChild(lookWrap);
      }

      syncLookTileActiveState();

      // 6b. Brothers / Members at this Church (Privacy-Safe Opt-In Directory, iOS parity!)
      const membersCard = buildChurchMembersCard(c);
      if (membersCard) detailWrap.appendChild(membersCard);

      // 7. Public "Suggest an Update" Card for Verified Churches (or Direct Admin Console link for Admin)
      const isSignedInAdmin = window.EBPAuth?.getUser?.()?.role === 'admin';
      const updCard = el('div', 'ch-suggest-update-card');
      if (isSignedInAdmin) {
        updCard.appendChild(el('p', '', lang === 'en' ? 'Admin mode · Edit church or photos directly without approval.' : 'Modo Admin · Edita esta iglesia o sus fotos sin verificación.'));
        const admLink = el('a', 'ch-suggest-update-btn ch-admin-direct-link');
        admLink.href = '/login';
        admLink.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg><span>${lang === 'en' ? 'Admin · Edit directly ↗' : 'Admin · Editar directo ↗'}</span>`;
        updCard.appendChild(admLink);
      } else {
        updCard.appendChild(el('p', '', tr('suggestUpdatePrompt')));
        const updBtn = el('button', 'ch-suggest-update-btn');
        updBtn.type = 'button';
        updBtn.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg><span>${tr('suggestUpdateBtn')}</span>`;
        updBtn.addEventListener('click', () => openUpdateModalFn?.(c));
        updCard.appendChild(updBtn);
      }
      detailWrap.appendChild(updCard);
    }

    // ── Church Members / Brothers Directory (GET /churches/:id/members) ──
    const MEMBER_MINISTRIES = {
      obispo: ['Obispo', 'Bishop'],
      pastor: ['Pastor', 'Pastor'],
      coadjutor: ['Coadjutor', 'Co-Pastor'],
      diacono: ['Diácono', 'Deacon'],
      diaconisa: ['Diaconisa', 'Deaconess'],
      obrero: ['Obrero(a)', 'Church Worker'],
      evangelizante: ['Evangelizante', 'Evangelist'],
      secretario: ['Secretario(a)', 'Local Secretary'],
      tesorero: ['Tesorero(a)', 'Local Treasurer'],
      instructor: ['Instructor(a)', 'Instructor'],
      director: ['Director(a)', 'Director'],
      lider_juvenil: ['Líder Juvenil', 'Youth Leader'],
      director_coro: ['Director(a) de Coro', 'Choir Director'],
      corista: ['Corista', 'Choir Member'],
      ministro: ['Ministro', 'Minister'],
      evangelista: ['Evangelista', 'Evangelist'],
      maestro: ['Maestro', 'Teacher'],
      misionero: ['Misionero', 'Missionary'],
      cantor: ['Cantor', 'Singer'],
      musico: ['Músico', 'Musician'],
      jovenes: ['Líder de Jóvenes', 'Youth Leader'],
      hermano: ['Hermano en Cristo', 'Brother in Christ'],
      hermana: ['Hermana en Cristo', 'Sister in Christ'],
    };
    const MEMBER_CHOIRS = {
      coro_filadelfia: ['Coro Filadelfia', 'Coro Filadelfia'],
    };
    function formatChoirName(slug) {
      if (!slug || typeof slug !== 'string') return '';
      if (Object.prototype.hasOwnProperty.call(MEMBER_CHOIRS, slug)) {
        return MEMBER_CHOIRS[slug][lang === 'en' ? 1 : 0];
      }
      const pretty = slug
        .replace(/^coro[_-]+/i, '')
        .split(/[_-]+/)
        .filter(Boolean)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      return pretty ? `Coro ${pretty}` : '';
    }
    function formatMemberRole(m) {
      const parts = [];
      if (m.ministry && MEMBER_MINISTRIES[m.ministry]) {
        parts.push(MEMBER_MINISTRIES[m.ministry][lang === 'en' ? 1 : 0]);
      }
      if (m.choir) {
        const cn = formatChoirName(m.choir);
        if (cn) parts.push(cn);
      }
      return parts.join(' · ');
    }
    const VALID_MEMBER_ID_RE = /^[a-z0-9-]{8,64}$/i;
    function safeAvatarUrl(u) {
      if (typeof u !== 'string') return null;
      const prefix = window.EBPAuth?.AVATAR_CDN_PREFIX || 'https://audio.himnarioebp.com/';
      const s = u.trim();
      return s.startsWith(prefix) ? s : null;
    }
    function makeMemberAvatar(m, cls) {
      const wrap = el('span', cls);
      const url = safeAvatarUrl(m.avatarUrl);
      const fallback = (m.initials || String(m.name || '?').trim().slice(0, 2)).toUpperCase();
      if (url) {
        const img = document.createElement('img');
        img.src = url;
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';
        img.onerror = () => { wrap.textContent = fallback; };
        wrap.appendChild(img);
      } else {
        wrap.textContent = fallback;
      }
      return wrap;
    }

    let churchMembersReqSeq = 0;
    let activeMembersHost = null;
    let activeMembersChurch = null;

    function buildChurchMembersCard(c) {
      const card = el('section', 'ch-members-card');
      card.setAttribute('aria-label', tr('membersTitle'));

      const state = {
        churchId: c.id,
        open: Boolean(window.EBPAuth?.isSignedIn?.()),
        loading: false,
        failed: false,
        members: [],
        total: null,
        nextOffset: null,
        busyIds: new Set(),
      };

      const PEOPLE_SVG = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
      const CHEV_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
      const VERIFIED_SVG = '<svg class="ch-member-verified" viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2.2 14.7 4l3.2-.2 1.1 3 2.7 1.8-1 3.1 1 3.1-2.7 1.8-1.1 3-3.2-.2L12 21.8 9.3 20l-3.2.2-1.1-3-2.7-1.8 1-3.1-1-3.1 2.7-1.8 1.1-3 3.2.2L12 2.2Zm-1.2 13.1 5.1-5.1-1.4-1.4-3.7 3.7-1.6-1.6-1.4 1.4 3 3Z"/></svg>';

      const headBtn = el('button', 'ch-members-head');
      headBtn.type = 'button';
      const leadSlot = el('span', 'ch-members-lead');
      const headText = el('span', 'ch-members-head-txt');
      const titleEl = el('strong', '', tr('membersTitle'));
      const subEl = el('span', 'ch-members-sub', '');
      headText.append(titleEl, subEl);
      const chevEl = el('span', 'ch-members-chev');
      chevEl.innerHTML = CHEV_SVG;
      headBtn.append(leadSlot, headText, chevEl);

      const bodyEl = el('div', 'ch-members-body');
      card.append(headBtn, bodyEl);

      function renderMembersUI() {
        const signedIn = Boolean(window.EBPAuth?.isSignedIn?.());
        headBtn.setAttribute('aria-expanded', String(state.open));
        card.classList.toggle('is-open', state.open);

        // Header lead: overlapping avatar stack when members exist, else people badge
        leadSlot.innerHTML = '';
        if (signedIn && state.members.length > 0) {
          const stack = el('span', 'ch-member-stack');
          state.members.slice(0, 3).forEach(m => stack.appendChild(makeMemberAvatar(m, 'ch-member-stack-av')));
          leadSlot.appendChild(stack);
        } else {
          const ico = el('span', 'ch-members-ico');
          ico.innerHTML = PEOPLE_SVG;
          leadSlot.appendChild(ico);
        }

        // Header subtitle
        if (!signedIn) {
          subEl.textContent = tr('membersSubSignedOut');
        } else if (state.loading && state.total === null) {
          subEl.textContent = tr('membersLoading');
        } else if (state.total === 1) {
          subEl.textContent = tr('membersCountOne');
        } else if (typeof state.total === 'number' && state.total > 1) {
          subEl.textContent = tr('membersCountMany').replace('{n}', String(state.total));
        } else if (state.total === 0) {
          subEl.textContent = tr('membersEmpty');
        } else {
          subEl.textContent = tr('membersSubSignedOut');
        }

        bodyEl.hidden = !state.open;
        if (!state.open) return;

        bodyEl.innerHTML = '';
        if (!signedIn) {
          const prompt = el('p', 'ch-members-msg', tr('membersSignInPrompt'));
          const loginLink = el('a', 'ch-members-signin-btn', tr('membersSignInBtn'));
          loginLink.href = `/login?next=${encodeURIComponent('/churches/?id=' + c.id)}`;
          bodyEl.append(prompt, loginLink);
          return;
        }

        if (state.loading && state.members.length === 0) {
          bodyEl.appendChild(el('p', 'ch-members-msg', tr('membersLoading')));
          return;
        }

        if (state.failed && state.members.length === 0) {
          const retry = el('button', 'ch-members-more-btn', tr('membersRetry'));
          retry.type = 'button';
          retry.addEventListener('click', () => fetchMembers(0));
          bodyEl.appendChild(retry);
          return;
        }

        if (state.members.length === 0) {
          bodyEl.appendChild(el('p', 'ch-members-msg', tr('membersEmptyHint')));
          return;
        }

        const list = el('div', 'ch-members-list');
        state.members.forEach(m => {
          const row = el('div', 'ch-member-row');
          const link = el('a', 'ch-member-link');
          link.href = `/member/?id=${encodeURIComponent(m.id)}`;
          link.title = tr('memberProfileTip');
          link.appendChild(makeMemberAvatar(m, 'ch-member-av'));

          const meta = el('span', 'ch-member-meta');
          const nameRow = el('span', 'ch-member-name-row');
          nameRow.appendChild(el('span', 'ch-member-name', m.name || 'Miembro'));
          if (m.badgeVerified) {
            const vb = el('span', 'ch-member-badge');
            vb.innerHTML = VERIFIED_SVG;
            nameRow.appendChild(vb);
          }
          meta.appendChild(nameRow);
          const roleText = formatMemberRole(m);
          if (roleText) meta.appendChild(el('span', 'ch-member-role', roleText));
          link.appendChild(meta);
          row.appendChild(link);

          // Compact right-side friend status pill / action
          const st = m.friendStatus || 'none';
          if (st === 'self') {
            row.appendChild(el('span', 'ch-member-tag is-self', tr('memberSelf')));
          } else if (st === 'friends') {
            row.appendChild(el('span', 'ch-member-tag is-friend', tr('memberFriends')));
          } else {
            const act = el('button', 'ch-member-act-btn' + (st === 'incoming' ? ' is-primary' : st === 'outgoing' ? ' is-pending' : ''));
            act.type = 'button';
            act.disabled = state.busyIds.has(m.id);
            act.textContent = st === 'incoming' ? tr('memberAccept') : st === 'outgoing' ? tr('memberPending') : tr('memberAdd');
            if (st === 'outgoing') act.title = tr('memberCancelTip');
            act.addEventListener('click', () => handleFriendAction(m));
            row.appendChild(act);
          }
          list.appendChild(row);
        });
        bodyEl.appendChild(list);

        if (state.nextOffset !== null) {
          const more = el('button', 'ch-members-more-btn', state.loading ? tr('membersLoading') : tr('membersLoadMore'));
          more.type = 'button';
          more.disabled = state.loading;
          more.addEventListener('click', () => fetchMembers(state.nextOffset));
          bodyEl.appendChild(more);
        }
      }

      async function handleFriendAction(m) {
        if (!window.EBPAuth?.isSignedIn?.() || !VALID_MEMBER_ID_RE.test(String(m?.id || '')) || state.busyIds.has(m.id)) return;
        state.busyIds.add(m.id);
        renderMembersUI();
        try {
          let res;
          if (m.friendStatus === 'outgoing') {
            res = await window.EBPAuth.apiFetch(`/friends/${encodeURIComponent(m.id)}`, { method: 'DELETE' });
          } else if (m.friendStatus === 'incoming') {
            res = await window.EBPAuth.apiFetch(`/friends/requests/${encodeURIComponent(m.id)}/accept`, { method: 'POST' });
          } else {
            res = await window.EBPAuth.apiFetch('/friends/requests', {
              method: 'POST',
              body: { userId: m.id },
            });
          }
          if (res?.ok && res.data?.friendStatus) {
            m.friendStatus = res.data.friendStatus;
          } else if (res?.status === 429 || res?.data?.error === 'rate_limited') {
            showToast(tr('memberErrRate'));
          } else if (res?.status === 403 || res?.data?.error === 'email_not_verified') {
            showToast(tr('memberErrVerify'));
          } else if (res && !res.ok) {
            showToast(tr('memberErrGeneric'));
          }
        } catch {
          showToast(tr('memberErrGeneric'));
        }
        state.busyIds.delete(m.id);
        renderMembersUI();
      }

      async function fetchMembers(offset = 0) {
        if (!window.EBPAuth?.isSignedIn?.()) {
          state.loading = false;
          state.failed = false;
          state.members = [];
          state.total = null;
          state.nextOffset = null;
          renderMembersUI();
          return;
        }
        const seq = ++churchMembersReqSeq;
        state.loading = true;
        state.failed = false;
        renderMembersUI();
        try {
          const res = await window.EBPAuth.apiFetch(`/churches/${encodeURIComponent(c.id)}/members?offset=${offset}`, { method: 'GET' });
          if (seq !== churchMembersReqSeq || selectedId !== c.id) return;
          if (!res?.ok || !res.data || !Array.isArray(res.data.members)) throw new Error('members_fetch_failed');
          const incoming = res.data.members;
          if (offset > 0) {
            const seen = new Set(state.members.map(x => x.id));
            state.members = [...state.members, ...incoming.filter(x => x && x.id && !seen.has(x.id))];
          } else {
            state.members = incoming;
          }
          state.total = typeof res.data.total === 'number' && Number.isFinite(res.data.total) ? res.data.total : state.members.length;
          state.nextOffset = typeof res.data.nextOffset === 'number' ? res.data.nextOffset : null;
          state.failed = false;
        } catch {
          if (seq !== churchMembersReqSeq || selectedId !== c.id) return;
          if (offset === 0) {
            state.members = [];
            state.total = null;
            state.nextOffset = null;
          }
          state.failed = true;
        } finally {
          if (seq === churchMembersReqSeq && selectedId === c.id) {
            state.loading = false;
            renderMembersUI();
          }
        }
      }

      headBtn.addEventListener('click', () => {
        state.open = !state.open;
        renderMembersUI();
        if (state.open && window.EBPAuth?.isSignedIn?.() && state.total === null && !state.loading) {
          void fetchMembers(0);
        }
      });

      activeMembersHost = { card, state, fetchMembers, renderMembersUI };
      activeMembersChurch = c;

      renderMembersUI();
      if (window.EBPAuth?.isSignedIn?.()) {
        void fetchMembers(0);
      }
      return card;
    }

    function closeDetail() {
      selectedId = '';
      churchMembersReqSeq++;
      activeMembersHost = null;
      activeMembersChurch = null;
      clearRouteOverlay();
      closeLookAroundPip();
      if (detailWrap) detailWrap.hidden = true;
      if (listWrap) listWrap.hidden = false;
      if (sheetHead) sheetHead.hidden = false;
      if (sheetFooter) sheetFooter.hidden = false;
      renderList();
      fitAllChurches();
    }

    function selectChurch(c, opts = {}) {
      if (!c) return;
      if (activeLookAroundPipChurch && activeLookAroundPipChurch.id !== c.id) {
        closeLookAroundPip({ restorePreview: false });
      }
      selectedId = c.id;
      clearRouteOverlay();
      if (sidebarCollapsed) setSidebarCollapsed(false);
      if (window.innerWidth <= 960 && shell.classList.contains('mobile-mode-map')) {
        setMobileSheetExpanded(true);
      }
      renderMapPins(getFilteredChurches());
      focusChurch(c, !!opts.includeUser);
      renderDetail(c);
    }

    // ── Render Directory List ──
    function renderList(opts = {}) {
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
        if (countEl) countEl.textContent = tr('loading');
        listWrap.appendChild(el('div', 'ch-empty-live', tr('loading')));
        return;
      }
      if (loadErr) {
        if (countEl) countEl.textContent = '';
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

      renderMapPins(filtered, { skipAutoFit: !!opts.skipAutoFit });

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
      const prevLang = lang;
      lang = next === 'en' ? 'en' : 'es';
      document.documentElement.lang = lang;
      try { localStorage.setItem('ebp_web_lang', lang); localStorage.setItem('ebp-lang', lang); } catch {}
      let mapRebuilt = false;
      try {
        const mkLang = lang === 'en' ? 'en-US' : 'es-MX';
        if (mk && 'language' in mk) mk.language = mkLang;
        else if (window.mapkit && 'language' in window.mapkit) window.mapkit.language = mkLang;
        directionsCache.clear();

        // Apple MapKit JS v5 caches loaded vector tile labels inside the Syrup WebGL instance;
        // rebuilding the Map after updating mapkit.language cleanly reloads tiles in the new language
        // while keeping the exact viewport, layer, pins, route, and Look Around marker intact!
        if (prevLang !== lang && map && mk && typeof mk.Map === 'function' && canvas) {
          const r0 = map.region;
          const prevRegion = r0
            ? new mk.CoordinateRegion(
                new mk.Coordinate(r0.center.latitude, r0.center.longitude),
                new mk.CoordinateSpan(r0.span.latitudeDelta, r0.span.longitudeDelta),
              )
            : null;
          const prevRoute = routeVisible ? activeRouteData : null;
          const prevPipOpen = Boolean(laPip && !laPip.hidden && activeLookAroundPipChurch);
          const rawPipCoord = lookAroundAnnotation?.coordinate || (() => {
            try { return sharedLookAround?.centerCoordinate || null; } catch { return null; }
          })();
          const prevPipCoord = rawPipCoord && Number.isFinite(rawPipCoord.latitude)
            ? new mk.Coordinate(rawPipCoord.latitude, rawPipCoord.longitude)
            : null;

          clearRouteOverlay();
          removeLookAroundMarker();
          annotationsById.clear();
          userAnnotation = null;
          try { map.destroy(); } catch {}
          canvas.innerHTML = '';

          map = createAppleMapInstance(prevRegion);
          applyLayer(currentLayer, false);
          if (userCoords) updateUserDot(userCoords);
          if (prevRoute) drawRouteOnMap(prevRoute);
          if (prevPipOpen && prevPipCoord) addLookAroundMarkerAt(prevPipCoord);
          if (prevPipOpen && activeLookAroundPipChurch?._rawMapCenter && laPipLabel) {
            laPipLabel.textContent = tr('lookBtn');
          }
          mapRebuilt = true;
        }
      } catch {}
      document.querySelectorAll('[data-ch-i18n]').forEach(n => {
        const k = n.getAttribute('data-ch-i18n');
        if (k) n.textContent = tr(k);
      });
      if (searchEl) searchEl.placeholder = tr('searchPlaceholder');
      const setPh = (id, key) => { const n = document.getElementById(id); if (n) n.placeholder = tr(key); };
      setPh('ch-add-addr-search', 'addrSearchPlaceholder');
      setPh('ch-upd-addr-search', 'updAddrSearchPlaceholder');
      setPh('ch-add-name', 'namePlaceholder');
      setPh('ch-add-pastor', 'pastorPlaceholder');
      setPh('ch-add-address', 'streetPlaceholder');
      setPh('ch-add-sub-name', 'optionalPlaceholder');
      setPh('ch-add-sub-email', 'emailPlaceholder');
      setPh('ch-upd-reason', 'reasonPlaceholder');
      setPh('ch-upd-sub-name', 'optionalPlaceholder');
      setPh('ch-upd-sub-contact', 'emailPlaceholder');
      ['ch-add-map-tip', 'ch-upd-map-tip'].forEach(id => {
        const tip = document.getElementById(id);
        const span = tip?.querySelector('span');
        if (tip && span) span.textContent = tr(tip.classList.contains('is-pinned') ? 'mapPinPlacedTip' : 'mapTapToPin');
      });
      syncMobileSheetToggleLabel();
      syncLookTileActiveState();
      syncLookAroundFullscreenUI();
      renderList({ skipAutoFit: mapRebuilt });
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
    window.addEventListener('ebp:authchange', () => {
      if (selectedId && activeMembersHost && activeMembersChurch && activeMembersChurch.id === selectedId) {
        activeMembersHost.state.open = Boolean(window.EBPAuth?.isSignedIn?.());
        void activeMembersHost.fetchMembers(0);
      }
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
        if (laPip?.classList.contains('is-fullscreen')) { setLookAroundFullscreen(false); return; }
        if (sharedLookAround?.openDialog) return;
        if (laPip && !laPip.hidden) { closeLookAroundPip(); return; }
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
    searchEl?.addEventListener('focus', () => {
      if (window.innerWidth <= 960 && shell.classList.contains('mobile-mode-map')) {
        setMobileSheetExpanded(true);
      }
    });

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
      const isLocal = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
      const urls = isLocal ? ['/__local_api/turnstile/config', API_BASE + '/turnstile/config'] : [API_BASE + '/turnstile/config'];
      for (const u of urls) {
        try {
          const r = await fetch(u, u.startsWith('/') ? {} : { mode: 'cors' });
          if (r.ok) {
            sharedTsConfig = await r.json();
            return sharedTsConfig;
          }
        } catch {}
      }
      sharedTsConfig = { configured: false, siteKey: null };
      return sharedTsConfig;
    }

    function addScheduleRowTo(wrap, dayVal = 'Domingo', startVal = '10:00 AM', endVal = '12:00 PM', noteVal = '') {
      if (!wrap) return;
      const row = document.createElement('div');
      row.className = 'ch-sched-edit-row';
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
      wrap.querySelectorAll('.ch-sched-edit-row').forEach(r => {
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
      let dragIdx = -1;

      const moveItem = (from, to) => {
        if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return;
        const [picked] = items.splice(from, 1);
        items.splice(to, 0, picked);
        render();
      };

      const render = () => {
        if (counterEl) counterEl.textContent = `${items.length} / ${MAX_PHOTOS_PER_FORM}`;
        if (!previewsEl) return;
        previewsEl.innerHTML = '';
        items.forEach((item, idx) => {
          const card = document.createElement('div');
          card.className = 'ch-photo-thumb' + (idx === 0 ? ' is-cover' : '');
          card.draggable = items.length > 1;
          card.addEventListener('dragstart', e => {
            dragIdx = idx;
            card.classList.add('is-dragging');
            try { e.dataTransfer.effectAllowed = 'move'; } catch {}
          });
          card.addEventListener('dragend', () => {
            dragIdx = -1;
            card.classList.remove('is-dragging');
          });
          card.addEventListener('dragover', e => {
            if (dragIdx >= 0 && dragIdx !== idx) e.preventDefault();
          });
          card.addEventListener('drop', e => {
            if (dragIdx >= 0 && dragIdx !== idx) {
              e.preventDefault();
              e.stopPropagation();
              const from = dragIdx;
              dragIdx = -1;
              moveItem(from, idx);
            }
          });
          const im = document.createElement('img');
          im.src = item.previewUrl;
          im.alt = `Photo ${idx + 1}`;
          const badge = document.createElement('span');
          badge.className = 'ch-photo-order-badge' + (idx === 0 ? ' is-cover' : '');
          badge.textContent = idx === 0 ? '★ 1' : String(idx + 1);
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
          const bar = document.createElement('div');
          bar.className = 'ch-photo-order-bar';
          if (items.length > 1 && idx > 0) {
            const leftBtn = document.createElement('button');
            leftBtn.type = 'button';
            leftBtn.className = 'ch-photo-order-btn';
            leftBtn.textContent = '‹';
            leftBtn.addEventListener('click', () => moveItem(idx, idx - 1));
            bar.appendChild(leftBtn);
          }
          if (idx > 0) {
            const starBtn = document.createElement('button');
            starBtn.type = 'button';
            starBtn.className = 'ch-photo-order-btn';
            starBtn.textContent = '★';
            starBtn.addEventListener('click', () => moveItem(idx, 0));
            bar.appendChild(starBtn);
          } else {
            const coverTag = document.createElement('span');
            coverTag.className = 'ch-photo-order-btn is-cover-tag';
            coverTag.textContent = lang === 'en' ? 'Cover' : 'Portada';
            bar.appendChild(coverTag);
          }
          if (items.length > 1 && idx < items.length - 1) {
            const rightBtn = document.createElement('button');
            rightBtn.type = 'button';
            rightBtn.className = 'ch-photo-order-btn';
            rightBtn.textContent = '›';
            rightBtn.addEventListener('click', () => moveItem(idx, idx + 1));
            bar.appendChild(rightBtn);
          }
          card.append(im, badge, rm, bar);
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

    // ── Shared Interactive Location Picker (Apple MapKit JS Autocomplete + Draggable/Clickable Satellite Mini-Map + Reverse Geocoding) ──
    function extractApplePlaceAddress(place, fallbackStreet = '') {
      if (!place) return null;
      const street = (
        place.fullThoroughfare ||
        [place.subThoroughfare, place.thoroughfare].filter(Boolean).join(' ') ||
        (place.formattedAddress ? String(place.formattedAddress).split(',')[0].trim() : '') ||
        place.name ||
        fallbackStreet ||
        ''
      ).trim();
      const city = String(place.locality || place.subLocality || '').trim();
      const state = String(place.administrativeAreaCode || place.administrativeArea || '').trim();
      const postalCode = String(place.postCode || '').trim();
      const country = String(place.country || '').trim();
      const formatted = String(place.formattedAddress || [street, city, state, postalCode, country].filter(Boolean).join(', ')).trim();
      return { street, city, state, postalCode, country, formatted };
    }

    function extractNominatimAddress(hit, fallbackStreet = '') {
      if (!hit) return null;
      const a = hit.address || {};
      const street = (
        [a.house_number, a.road || a.pedestrian || a.residential].filter(Boolean).join(' ') ||
        (hit.display_name ? String(hit.display_name).split(',')[0].trim() : '') ||
        fallbackStreet ||
        ''
      ).trim();
      const city = String(a.city || a.town || a.village || a.municipality || a.hamlet || '').trim();
      const state = String(a.state || a.region || '').trim();
      const postalCode = String(a.postcode || '').trim();
      const country = String(a.country || '').trim();
      const formatted = [street, city, state, postalCode, country].filter(Boolean).join(', ') || String(hit.display_name || '');
      return { street, city, state, postalCode, country, formatted };
    }

    async function reverseGeocodeCoords(lat, lng) {
      if (mk && typeof mk.Geocoder === 'function') {
        try {
          const geocoder = new mk.Geocoder({ language: lang === 'en' ? 'en-US' : 'es-MX' });
          const res = await new Promise((resolve, reject) => {
            geocoder.reverseLookup(new mk.Coordinate(lat, lng), (err, data) => (err ? reject(err) : resolve(data)));
          });
          const hit = res?.results?.[0];
          if (hit) return extractApplePlaceAddress(hit);
        } catch {}
      }
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`);
        if (r.ok) {
          const data = await r.json();
          if (data?.address) return extractNominatimAddress(data);
        }
      } catch {}
      return null;
    }

    function createMiniLocationPicker({
      targetKey,
      mapEl,
      tipEl,
      coordsHintEl,
      searchInputEl,
      resultsListEl,
      locateBtnEl,
      fields,
      autoFillName = false,
      onPinChange = null,
    }) {
      let pickedLat = null;
      let pickedLng = null;
      let miniMkMap = null;
      let miniMkAnn = null;
      let miniMlMap = null;
      let miniMlMarker = null;
      let miniStyle = 'standard';
      let lastAutoFilledName = '';
      let lastAutocompleteCoord = null;
      let suggestions = [];
      let activeIdx = -1;
      let debounceTimer = null;
      let searchSeq = 0;

      const styleBtns = [...document.querySelectorAll(`[data-mini-style][data-mini-target="${targetKey}"]`)];
      const zoomBtns = [...document.querySelectorAll(`[data-mini-zoom][data-mini-target="${targetKey}"]`)];

      function syncTipBadge(pinned) {
        if (!tipEl) return;
        tipEl.classList.toggle('is-pinned', pinned);
        const sp = tipEl.querySelector('span');
        if (sp) sp.textContent = tr(pinned ? 'mapPinPlacedTip' : 'mapTapToPin');
      }

      function applyMiniStyle(style) {
        miniStyle = style === 'hybrid' ? 'hybrid' : 'standard';
        styleBtns.forEach(b => b.classList.toggle('is-active', b.dataset.miniStyle === miniStyle));
        if (miniMkMap && MAP_TYPES) {
          miniMkMap.mapType = miniStyle === 'hybrid' ? MAP_TYPES.Hybrid : MAP_TYPES.Standard;
          if (COLOR_SCHEMES && miniStyle === 'standard') {
            miniMkMap.colorScheme = document.body.classList.contains('dark') ? COLOR_SCHEMES.Dark : COLOR_SCHEMES.Light;
          }
        } else if (miniMlMap) {
          if (miniStyle === 'hybrid') {
            miniMlMap.setStyle({
              version: 8,
              sources: { esri: { type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256 } },
              layers: [{ id: 'esri', type: 'raster', source: 'esri' }],
            });
          } else {
            miniMlMap.setStyle('https://tiles.openfreemap.org/styles/liberty');
          }
        }
      }

      styleBtns.forEach(b => b.addEventListener('click', () => applyMiniStyle(b.dataset.miniStyle)));
      zoomBtns.forEach(b => b.addEventListener('click', () => {
        const dir = b.dataset.miniZoom;
        if (miniMkMap && mk) {
          const r = miniMkMap.region;
          const mult = dir === 'in' ? 0.48 : 1.9;
          const nextLatD = Math.max(0.0005, Math.min(110, r.span.latitudeDelta * mult));
          const nextLngD = Math.max(0.0005, Math.min(170, r.span.longitudeDelta * mult));
          miniMkMap.setRegionAnimated(new mk.CoordinateRegion(r.center, new mk.CoordinateSpan(nextLatD, nextLngD)), true);
        } else if (miniMlMap) {
          if (dir === 'in') miniMlMap.zoomIn({ duration: 220 });
          else miniMlMap.zoomOut({ duration: 220 });
        }
      }));

      function applyStructuredFields(addr, updateSearchInput = false) {
        if (!addr) return;
        if (fields.addressEl && addr.street) fields.addressEl.value = addr.street;
        if (fields.cityEl) fields.cityEl.value = addr.city || '';
        if (fields.stateEl) fields.stateEl.value = addr.state || '';
        if (fields.postalEl) fields.postalEl.value = addr.postalCode || '';
        if (fields.countryEl && addr.country) fields.countryEl.value = addr.country;
        if (autoFillName && fields.nameEl && addr.city) {
          const cur = fields.nameEl.value.trim();
          if (!cur || cur === lastAutoFilledName) {
            fields.nameEl.value = addr.city;
            lastAutoFilledName = addr.city;
          }
        }
        if (updateSearchInput && searchInputEl && addr.formatted) {
          searchInputEl.value = addr.formatted;
        }
      }

      function renderPinOnMap(centerMap = true, tightZoom = true) {
        if (!Number.isFinite(pickedLat) || !Number.isFinite(pickedLng)) return;
        if (miniMkMap && mk) {
          if (miniMkAnn) {
            try { miniMkMap.removeAnnotation(miniMkAnn); } catch {}
            miniMkAnn = null;
          }
          const coord = new mk.Coordinate(pickedLat, pickedLng);
          miniMkAnn = new mk.Annotation(coord, () => {
            const d = document.createElement('div');
            d.className = 'ch-mini-pin-marker';
            const im = document.createElement('img');
            im.src = `${PIN_BASE}church-pin-selected@3x.png`;
            im.alt = '';
            d.appendChild(im);
            return d;
          }, {
            anchorOffset: new DOMPoint(0, -18),
            draggable: true,
            animates: false,
          });
          miniMkMap.addAnnotation(miniMkAnn);
          if (centerMap) {
            const span = tightZoom ? new mk.CoordinateSpan(0.0045, 0.0045) : new mk.CoordinateSpan(0.014, 0.014);
            miniMkMap.setRegionAnimated(new mk.CoordinateRegion(coord, span), true);
          }
        } else if (miniMlMap && typeof window.maplibregl !== 'undefined') {
          if (miniMlMarker) miniMlMarker.remove();
          miniMlMarker = new window.maplibregl.Marker({ color: '#6e1619', draggable: true })
            .setLngLat([pickedLng, pickedLat])
            .addTo(miniMlMap);
          miniMlMarker.on('dragend', () => {
            const p = miniMlMarker.getLngLat();
            handleManualPinMove(p.lat, p.lng);
          });
          if (centerMap) miniMlMap.flyTo({ center: [pickedLng, pickedLat], zoom: tightZoom ? 16 : 14, duration: 480 });
        }
      }

      function setPin(lat, lng, centerMap = true, tightZoom = true) {
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        pickedLat = Number(lat.toFixed(6));
        pickedLng = Number(lng.toFixed(6));
        if (coordsHintEl) coordsHintEl.textContent = `${tr('addPinSet')} ${pickedLat.toFixed(5)}, ${pickedLng.toFixed(5)}`;
        syncTipBadge(true);
        renderPinOnMap(centerMap, tightZoom);
        onPinChange?.(pickedLat, pickedLng);
      }

      async function handleManualPinMove(lat, lng) {
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        hideDropdown();
        const movedFar = !lastAutocompleteCoord || haversineMiles(lastAutocompleteCoord, { lat, lng }) > 0.04;
        const missingAddr = !(fields.addressEl?.value || '').trim();
        setPin(lat, lng, false, true);
        if (movedFar || missingAddr) {
          const rev = await reverseGeocodeCoords(lat, lng);
          if (rev) {
            applyStructuredFields(rev, true);
            lastAutocompleteCoord = { lat, lng };
          }
        }
      }

      function ensureMap() {
        if (!mapEl) return;
        if (miniMkMap || miniMlMap) {
          if (Number.isFinite(pickedLat) && Number.isFinite(pickedLng)) {
            renderPinOnMap(true, true);
          }
          return;
        }
        const startLat = Number.isFinite(pickedLat) ? pickedLat : 36.7;
        const startLng = Number.isFinite(pickedLng) ? pickedLng : -119.5;
        const startSpan = Number.isFinite(pickedLat) ? 0.0045 : 8;

        if (mk && typeof mk.Map === 'function') {
          miniMkMap = new mk.Map(mapEl, {
            center: new mk.Coordinate(startLat, startLng),
            region: new mk.CoordinateRegion(new mk.Coordinate(startLat, startLng), new mk.CoordinateSpan(startSpan, startSpan)),
            mapType: miniStyle === 'hybrid' ? MAP_TYPES.Hybrid : MAP_TYPES.Standard,
            colorScheme: document.body.classList.contains('dark') ? COLOR_SCHEMES.Dark : COLOR_SCHEMES.Light,
            showsCompass: VIS.Hidden,
            showsMapTypeControl: false,
            showsZoomControl: false,
            showsScale: VIS.Hidden,
            showsPointsOfInterest: true,
            isScrollEnabled: true,
            isZoomEnabled: true,
          });
          attachAppleWheelZoom(mapEl, () => miniMkMap, true);
          miniMkMap.addEventListener('single-tap', e => {
            try {
              const coord = miniMkMap.convertPointOnPageToCoordinate(e.pointOnPage);
              if (coord && Number.isFinite(coord.latitude) && Number.isFinite(coord.longitude)) {
                handleManualPinMove(coord.latitude, coord.longitude);
              }
            } catch {}
          });
          miniMkMap.addEventListener('drag-end', e => {
            if (e?.annotation === miniMkAnn) {
              const c = e.coordinate || miniMkAnn?.coordinate;
              if (c && Number.isFinite(c.latitude) && Number.isFinite(c.longitude)) {
                handleManualPinMove(c.latitude, c.longitude);
              }
            }
          });
        } else if (typeof window.maplibregl !== 'undefined') {
          miniMlMap = new window.maplibregl.Map({
            container: mapEl,
            style: 'https://tiles.openfreemap.org/styles/liberty',
            center: [startLng, startLat],
            zoom: Number.isFinite(pickedLat) ? 16 : 5,
            attributionControl: { compact: true },
          });
          miniMlMap.on('click', e => handleManualPinMove(e.lngLat.lat, e.lngLat.lng));
        }

        if (Number.isFinite(pickedLat) && Number.isFinite(pickedLng)) {
          setTimeout(() => renderPinOnMap(true, true), 90);
        }
      }

      // ── Live Autocomplete Dropdown (Apple MapKit JS v5 Search + Nominatim fallback) ──
      function hideDropdown() {
        suggestions = [];
        activeIdx = -1;
        if (resultsListEl) {
          resultsListEl.innerHTML = '';
          resultsListEl.hidden = true;
        }
        searchInputEl?.setAttribute('aria-expanded', 'false');
      }

      function showStatusRow(message) {
        if (!resultsListEl) return;
        resultsListEl.innerHTML = '';
        const li = document.createElement('li');
        li.className = 'ch-autocomplete-status';
        li.textContent = message;
        resultsListEl.appendChild(li);
        resultsListEl.hidden = false;
        searchInputEl?.setAttribute('aria-expanded', 'true');
      }

      function makeMkSearchInstance() {
        if (!mk || typeof mk.Search !== 'function') return null;
        const origin = activeOrigin();
        const opts = {
          language: lang === 'en' ? 'en-US' : 'es-MX',
          includeAddresses: true,
          includePointsOfInterest: true,
          getsUserLocation: false,
        };
        if (origin && Number.isFinite(origin.lat) && Number.isFinite(origin.lng)) {
          opts.coordinate = new mk.Coordinate(origin.lat, origin.lng);
        }
        return new mk.Search(opts);
      }

      function renderDropdown(items) {
        if (!resultsListEl) return;
        suggestions = items;
        activeIdx = -1;
        resultsListEl.innerHTML = '';
        if (!items.length) {
          resultsListEl.hidden = true;
          searchInputEl?.setAttribute('aria-expanded', 'false');
          return;
        }
        items.forEach((item, idx) => {
          const li = document.createElement('li');
          li.setAttribute('role', 'option');
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ch-autocomplete-item';
          btn.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg><div><strong></strong><small></small></div>`;
          btn.querySelector('strong').textContent = item.title || '';
          const sm = btn.querySelector('small');
          if (item.subtitle) sm.textContent = item.subtitle;
          else sm.remove();
          btn.addEventListener('mousedown', e => { e.preventDefault(); chooseSuggestion(item); });
          btn.addEventListener('mouseenter', () => setActiveIndex(idx));
          li.appendChild(btn);
          resultsListEl.appendChild(li);
        });
        resultsListEl.hidden = false;
        searchInputEl?.setAttribute('aria-expanded', 'true');
      }

      function setActiveIndex(idx) {
        if (!resultsListEl) return;
        const btns = [...resultsListEl.querySelectorAll('.ch-autocomplete-item')];
        if (!btns.length) return;
        activeIdx = Math.max(0, Math.min(btns.length - 1, idx));
        btns.forEach((b, i) => b.classList.toggle('is-active', i === activeIdx));
      }

      function preserveSelectedStreet(preferredText, resolvedStreet, strictFromSuggestion = false) {
        const pref = String(preferredText || '').split(',')[0].trim();
        const res = String(resolvedStreet || '').trim();
        const prefHasNum = /^\d+[A-Za-z0-9\-]*\s+\S+/.test(pref);
        if (!prefHasNum) return res || pref;
        if (!res || strictFromSuggestion) return pref;
        // If Apple Maps / reverse geocoding snapped to an adjacent house number on the same road (e.g. 1013 -> 1008 Academy Ave), keep the exact number entered!
        const stripNum = s => fold(s).replace(/^\d+[a-z0-9\-]*\s+/, '').replace(/\b(avenue|ave|street|st|road|rd|drive|dr|boulevard|blvd|lane|ln|court|ct|way|place|pl|circle|cir|north|south|east|west|n|s|e|w)\b/g, '').replace(/[^a-z0-9]/g, '');
        const pRoad = stripNum(pref);
        const rRoad = stripNum(res);
        if (pRoad && rRoad && (pRoad === rRoad || pRoad.includes(rRoad) || rRoad.includes(pRoad))) {
          return pref;
        }
        return res;
      }

      async function resolvePlaceFromApple(place, fallbackTitle, strictFromSuggestion = false) {
        if (!place?.coordinate) return false;
        const lat = place.coordinate.latitude;
        const lng = place.coordinate.longitude;
        let addr = extractApplePlaceAddress(place, fallbackTitle);
        if (!addr?.street || !addr.city || !addr.postalCode) {
          const rev = await reverseGeocodeCoords(lat, lng);
          if (rev) {
            addr = {
              street: addr?.street || rev.street,
              city: addr?.city || rev.city,
              state: addr?.state || rev.state,
              postalCode: addr?.postalCode || rev.postalCode,
              country: addr?.country || rev.country,
              formatted: addr?.formatted || rev.formatted,
            };
          }
        }
        if (addr) {
          const finalStreet = preserveSelectedStreet(fallbackTitle, addr.street, strictFromSuggestion);
          addr = {
            ...addr,
            street: finalStreet,
            formatted: [finalStreet, addr.city, [addr.state, addr.postalCode].filter(Boolean).join(' '), addr.country].filter(Boolean).join(', ') || addr.formatted,
          };
        }
        applyStructuredFields(addr, true);
        lastAutocompleteCoord = { lat, lng };
        ensureMap();
        setPin(lat, lng, true, true);
        return true;
      }

      async function chooseSuggestion(item) {
        if (!item) return;
        hideDropdown();
        if (item.kind === 'mk') {
          const searchInst = makeMkSearchInstance();
          if (searchInst) {
            try {
              const res = await new Promise((resolve, reject) => {
                searchInst.search(item.completion, (err, data) => (err ? reject(err) : resolve(data)));
              });
              const place = res?.places?.[0];
              if (await resolvePlaceFromApple(place, item.title, true)) return;
            } catch {}
          }
          if (item.completion?.coordinate) {
            const c = item.completion.coordinate;
            const rev = await reverseGeocodeCoords(c.latitude, c.longitude);
            if (rev) {
              const finalStreet = preserveSelectedStreet(item.title, rev.street, true);
              applyStructuredFields({
                ...rev,
                street: finalStreet,
                formatted: [finalStreet, rev.city, [rev.state, rev.postalCode].filter(Boolean).join(' '), rev.country].filter(Boolean).join(', ') || rev.formatted,
              }, true);
            }
            lastAutocompleteCoord = { lat: c.latitude, lng: c.longitude };
            ensureMap();
            setPin(c.latitude, c.longitude, true, true);
            return;
          }
        } else if (item.kind === 'photon' && item.feature) {
          const coords = item.feature.geometry?.coordinates || [];
          const lng = Number(coords[0]);
          const lat = Number(coords[1]);
          const p = item.feature.properties || {};
          const rawStreet = [p.housenumber, p.street].filter(Boolean).join(' ') || p.name || item.title || '';
          const street = preserveSelectedStreet(searchInputEl?.value || item.title, rawStreet, false);
          const city = p.city || p.locality || p.district || '';
          const state = p.state || '';
          const postalCode = p.postcode || '';
          const country = p.country || '';
          const formatted = [street, city, [state, postalCode].filter(Boolean).join(' '), country].filter(Boolean).join(', ');
          applyStructuredFields({ street, city, state, postalCode, country, formatted }, true);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            lastAutocompleteCoord = { lat, lng };
            ensureMap();
            setPin(lat, lng, true, true);
          }
          return;
        } else if (item.kind === 'nom' && item.hit) {
          const lat = Number(item.hit.lat);
          const lng = Number(item.hit.lon);
          const addr = extractNominatimAddress(item.hit, item.title);
          if (addr) {
            const street = preserveSelectedStreet(searchInputEl?.value || item.title, addr.street, false);
            applyStructuredFields({
              ...addr,
              street,
              formatted: [street, addr.city, [addr.state, addr.postalCode].filter(Boolean).join(' '), addr.country].filter(Boolean).join(', ') || addr.formatted,
            }, true);
          }
          lastAutocompleteCoord = { lat, lng };
          ensureMap();
          setPin(lat, lng, true, true);
          return;
        }
      }

      async function fetchAutocomplete(q) {
        const mySeq = ++searchSeq;
        if (q.length < 3) { hideDropdown(); return; }
        showStatusRow(tr('searchingAddresses'));

        const searchInst = makeMkSearchInstance();
        if (searchInst && typeof searchInst.autocomplete === 'function') {
          try {
            const data = await new Promise((resolve, reject) => {
              searchInst.autocomplete(q, (err, d) => (err ? reject(err) : resolve(d)));
            });
            if (mySeq !== searchSeq) return;
            const list = (data?.results || []).slice(0, 5).map(r => ({
              kind: 'mk',
              title: r.displayLines?.[0] || q,
              subtitle: (r.displayLines || []).slice(1).join(', '),
              completion: r,
            }));
            if (list.length) {
              renderDropdown(list);
              return;
            }
          } catch {}
        }

        // Fast open-source Photon autocomplete fallback (handles partial & abbreviated addresses like "5400 N Lake Rd")
        try {
          const orig = activeOrigin();
          const bias = orig && Number.isFinite(orig.lat) && Number.isFinite(orig.lng)
            ? `&lat=${encodeURIComponent(orig.lat.toFixed(3))}&lon=${encodeURIComponent(orig.lng.toFixed(3))}`
            : '';
          const pr = await fetch(`https://photon.komoot.io/api/?limit=5${bias}&q=${encodeURIComponent(q)}`);
          if (mySeq !== searchSeq) return;
          if (pr.ok) {
            const pdata = await pr.json();
            const list = (pdata?.features || []).map(f => {
              const p = f.properties || {};
              const streetLine = [p.housenumber, p.street].filter(Boolean).join(' ');
              const title = streetLine || p.name || q;
              const subParts = [
                p.name && streetLine && p.name !== streetLine ? p.name : '',
                p.city || p.locality || p.county || '',
                p.state || '',
                p.postcode || '',
                p.country || '',
              ].filter(Boolean);
              return {
                kind: 'photon',
                title,
                subtitle: [...new Set(subParts)].join(', '),
                feature: f,
              };
            });
            if (list.length) {
              renderDropdown(list);
              return;
            }
          }
        } catch {}

        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`);
          if (mySeq !== searchSeq) return;
          const rows = r.ok ? await r.json() : [];
          const list = (rows || []).map(hit => {
            const addr = extractNominatimAddress(hit);
            const parts = String(hit.display_name || '').split(',').map(s => s.trim());
            return {
              kind: 'nom',
              title: addr?.street || parts[0] || q,
              subtitle: [addr?.city, addr?.state, addr?.postalCode, addr?.country].filter(Boolean).join(', ') || parts.slice(1, 4).join(', '),
              hit,
            };
          });
          if (list.length) renderDropdown(list);
          else showStatusRow(tr('noAddressFound'));
        } catch {
          if (mySeq === searchSeq) hideDropdown();
        }
      }

      async function locateTypedQuery() {
        clearTimeout(debounceTimer);
        const q = (searchInputEl?.value || '').trim();
        if (!q) return;
        if (suggestions.length) {
          await chooseSuggestion(suggestions[activeIdx >= 0 ? activeIdx : 0]);
          return;
        }
        hideDropdown();

        const searchInst = makeMkSearchInstance();
        if (searchInst && typeof searchInst.autocomplete === 'function') {
          try {
            const ac = await new Promise((resolve, reject) => {
              searchInst.autocomplete(q, (err, d) => (err ? reject(err) : resolve(d)));
            });
            const top = ac?.results?.[0];
            if (top) {
              await chooseSuggestion({
                kind: 'mk',
                title: top.displayLines?.[0] || q,
                subtitle: (top.displayLines || []).slice(1).join(', '),
                completion: top,
              });
              return;
            }
          } catch {}
        }
        if (searchInst && typeof searchInst.search === 'function') {
          try {
            const res = await new Promise((resolve, reject) => {
              searchInst.search(q, (err, data) => (err ? reject(err) : resolve(data)));
            });
            const place = res?.places?.[0];
            if (await resolvePlaceFromApple(place, q)) return;
          } catch {}
        }

        if (mk && typeof mk.Geocoder === 'function') {
          try {
            const geocoder = new mk.Geocoder({ language: lang === 'en' ? 'en-US' : 'es-MX' });
            const res = await new Promise((resolve, reject) => {
              geocoder.lookup(q, (err, data) => (err ? reject(err) : resolve(data)));
            });
            const hit = res?.results?.[0];
            if (await resolvePlaceFromApple(hit, q)) return;
          } catch {}
        }

        try {
          const orig = activeOrigin();
          const bias = orig && Number.isFinite(orig.lat) && Number.isFinite(orig.lng)
            ? `&lat=${encodeURIComponent(orig.lat.toFixed(3))}&lon=${encodeURIComponent(orig.lng.toFixed(3))}`
            : '';
          const pr = await fetch(`https://photon.komoot.io/api/?limit=1${bias}&q=${encodeURIComponent(q)}`);
          if (pr.ok) {
            const pdata = await pr.json();
            const feat = pdata?.features?.[0];
            if (feat) {
              await chooseSuggestion({ kind: 'photon', title: q, subtitle: '', feature: feat });
              return;
            }
          }
        } catch {}

        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&q=${encodeURIComponent(q)}`);
          const list = r.ok ? await r.json() : [];
          const hit = list?.[0];
          if (hit) {
            await chooseSuggestion({ kind: 'nom', title: q, subtitle: '', hit });
            return;
          }
        } catch {}

        showStatusRow(tr('noAddressFound'));
      }

      searchInputEl?.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        const q = (searchInputEl.value || '').trim();
        if (q.length < 3) { hideDropdown(); return; }
        debounceTimer = setTimeout(() => fetchAutocomplete(q), 240);
      });

      searchInputEl?.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' && suggestions.length) {
          e.preventDefault();
          setActiveIndex(activeIdx + 1);
        } else if (e.key === 'ArrowUp' && suggestions.length) {
          e.preventDefault();
          setActiveIndex(activeIdx <= 0 ? suggestions.length - 1 : activeIdx - 1);
        } else if (e.key === 'Escape') {
          if (resultsListEl && !resultsListEl.hidden) {
            e.preventDefault();
            e.stopPropagation();
            hideDropdown();
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          locateTypedQuery();
        }
      });

      searchInputEl?.addEventListener('blur', () => {
        setTimeout(() => { hideDropdown(); }, 180);
      });

      locateBtnEl?.addEventListener('click', locateTypedQuery);

      return {
        ensureMap,
        setPin,
        getCoords: () => ({ lat: pickedLat, lng: pickedLng }),
        setBaselineCoords: (lat, lng) => {
          pickedLat = Number.isFinite(lat) ? Number(lat.toFixed(6)) : null;
          pickedLng = Number.isFinite(lng) ? Number(lng.toFixed(6)) : null;
          lastAutocompleteCoord = (pickedLat !== null && pickedLng !== null) ? { lat: pickedLat, lng: pickedLng } : null;
          if (coordsHintEl && pickedLat !== null && pickedLng !== null) {
            coordsHintEl.textContent = `${tr('addPinSet')} ${pickedLat.toFixed(5)}, ${pickedLng.toFixed(5)}`;
          }
          syncTipBadge(pickedLat !== null && pickedLng !== null);
          if (miniMkMap || miniMlMap) renderPinOnMap(true, true);
        },
        reset: () => {
          pickedLat = null;
          pickedLng = null;
          lastAutoFilledName = '';
          lastAutocompleteCoord = null;
          hideDropdown();
          syncTipBadge(false);
          applyMiniStyle('standard');
          if (coordsHintEl) coordsHintEl.textContent = tr('addPinHint');
          if (miniMkMap && miniMkAnn) {
            try { miniMkMap.removeAnnotation(miniMkAnn); } catch {}
            miniMkAnn = null;
          }
          if (miniMlMarker) { miniMlMarker.remove(); miniMlMarker = null; }
        },
      };
    }

    // ── "+ Agregar iglesia" Modal (Autocomplete + Click/Drag Satellite Mini-Map + Compressed Photos -> Pending Approval) ──
    (() => {
      const dlg = document.getElementById('ch-add-dialog');
      const form = document.getElementById('ch-add-form');
      const successBox = document.getElementById('ch-add-success');
      const errEl = document.getElementById('ch-add-error');
      const submitBtn = document.getElementById('ch-add-submit');
      const schedRowsWrap = document.getElementById('ch-sched-rows');
      const tsContainer = document.getElementById('ch-add-turnstile');
      if (!dlg || !form) return;

      let openedAt = 0;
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

      const addPicker = createMiniLocationPicker({
        targetKey: 'add',
        mapEl: document.getElementById('ch-add-mini-map'),
        tipEl: document.getElementById('ch-add-map-tip'),
        coordsHintEl: document.getElementById('ch-add-coords-hint'),
        searchInputEl: document.getElementById('ch-add-addr-search'),
        resultsListEl: document.getElementById('ch-add-addr-results'),
        locateBtnEl: document.getElementById('ch-add-geocode-btn'),
        fields: {
          nameEl: document.getElementById('ch-add-name'),
          addressEl: document.getElementById('ch-add-address'),
          cityEl: document.getElementById('ch-add-city'),
          stateEl: document.getElementById('ch-add-state'),
          postalEl: document.getElementById('ch-add-postal'),
          countryEl: document.getElementById('ch-add-country'),
        },
        autoFillName: true,
        onPinChange: () => { if (errEl) errEl.hidden = true; },
      });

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
        setTimeout(() => { addPicker.ensureMap(); ensureTurnstileWidget(); }, 80);
      }

      document.getElementById('ch-add-open')?.addEventListener('click', openAddDialog);
      document.getElementById('ch-add-open-mini')?.addEventListener('click', openAddDialog);
      document.getElementById('ch-add-open-mobile')?.addEventListener('click', openAddDialog);
      document.getElementById('ch-add-close')?.addEventListener('click', () => dlg.close());
      document.getElementById('ch-add-cancel')?.addEventListener('click', () => dlg.close());
      document.getElementById('ch-add-success-done')?.addEventListener('click', () => {
        form.reset();
        photoUploader.clear();
        addPicker.reset();
        dlg.close();
      });
      document.getElementById('ch-sched-add-row')?.addEventListener('click', () => addScheduleRowTo(schedRowsWrap, 'Viernes', '7:00 PM', '8:30 PM', ''));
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
        const publicPhone = (document.getElementById('ch-add-pub-phone')?.value || '').trim();
        const publicWhatsapp = (document.getElementById('ch-add-pub-whatsapp')?.value || '').trim();
        const publicEmail = (document.getElementById('ch-add-pub-email')?.value || '').trim();
        const publicWebsite = (document.getElementById('ch-add-pub-website')?.value || '').trim();
        const website = (document.getElementById('ch-add-website')?.value || '').trim();
        const serviceTimes = serializeScheduleFrom(schedRowsWrap);
        const { lat: pickedLat, lng: pickedLng } = addPicker.getCoords();

        if (!name || !address || !city || !country) { showErr(tr('errRequired')); return; }
        if (!Number.isFinite(pickedLat) || !Number.isFinite(pickedLng)) { showErr(tr('errMissingPin')); return; }
        if (!tsToken) { showErr(tr('errTurnstile')); return; }

        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = tr('addSubmitting'); }
        try {
          const payload = {
            name, pastorName, address, city, state, postalCode, country,
            lat: pickedLat, lng: pickedLng, serviceTimes,
            publicPhone, publicWhatsapp, publicEmail, publicWebsite,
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
            addPicker.reset();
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

    // ── Simplified Progressive-Disclosure "Suggest an Update" Modal for Live Verified Churches ──
    (() => {
      const dlg = document.getElementById('ch-update-dialog');
      const form = document.getElementById('ch-upd-form');
      const successBox = document.getElementById('ch-upd-success');
      const errEl = document.getElementById('ch-upd-error');
      const submitBtn = document.getElementById('ch-upd-submit');
      const churchSelect = document.getElementById('ch-upd-church-select');
      const emptyGuideEl = document.getElementById('ch-upd-empty-guide');
      const secHours = document.getElementById('ch-upd-sec-hours');
      const secPastor = document.getElementById('ch-upd-sec-pastor');
      const secAddress = document.getElementById('ch-upd-sec-address');
      const secContact = document.getElementById('ch-upd-sec-contact');
      const secPhotos = document.getElementById('ch-upd-sec-photos');
      const schedRowsWrap = document.getElementById('ch-upd-sched-rows');
      const currentPhotosEl = document.getElementById('ch-upd-current-photos');
      const photoCountEl = document.getElementById('ch-upd-photo-count');
      const tsContainer = document.getElementById('ch-upd-turnstile');
      if (!dlg || !form) return;

      let targetChurch = null;
      let initialDisplayName = '';
      let addressFieldsLoadedForId = '';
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

      const updPicker = createMiniLocationPicker({
        targetKey: 'upd',
        mapEl: document.getElementById('ch-upd-mini-map'),
        tipEl: document.getElementById('ch-upd-map-tip'),
        coordsHintEl: document.getElementById('ch-upd-coords-hint'),
        searchInputEl: document.getElementById('ch-upd-addr-search'),
        resultsListEl: document.getElementById('ch-upd-addr-results'),
        locateBtnEl: document.getElementById('ch-upd-geocode-btn'),
        fields: {
          addressEl: document.getElementById('ch-upd-address'),
          cityEl: document.getElementById('ch-upd-city'),
          stateEl: document.getElementById('ch-upd-state'),
          postalEl: document.getElementById('ch-upd-postal'),
          countryEl: document.getElementById('ch-upd-country'),
        },
        autoFillName: false,
        onPinChange: () => { if (errEl) errEl.hidden = true; },
      });

      function getCheckedTypes() {
        return new Set([...form.querySelectorAll('#ch-upd-change-types input[type="checkbox"]:checked')].map(cb => cb.value));
      }

      function fillAddressInputsForChurch(c) {
        if (!c) return;
        document.getElementById('ch-upd-address').value = c.address || '';
        document.getElementById('ch-upd-city').value = c.city || '';
        document.getElementById('ch-upd-state').value = c.state || '';
        document.getElementById('ch-upd-postal').value = c.postalCode || '';
        document.getElementById('ch-upd-country').value = c.country || '';
        addressFieldsLoadedForId = c.id;
      }

      function clearHiddenAddressInputs() {
        ['ch-upd-address', 'ch-upd-city', 'ch-upd-state', 'ch-upd-postal', 'ch-upd-country', 'ch-upd-addr-search'].forEach(id => {
          const elIn = document.getElementById(id);
          if (elIn) elIn.value = '';
        });
        addressFieldsLoadedForId = '';
      }

      function syncProgressiveSections() {
        const chosen = getCheckedTypes();
        if (emptyGuideEl) emptyGuideEl.hidden = chosen.size > 0;
        if (secHours) secHours.hidden = !chosen.has('hours');
        if (secPastor) secPastor.hidden = !chosen.has('pastor');
        const showAddr = chosen.has('address');
        if (secAddress) secAddress.hidden = !showAddr;
        if (secContact) secContact.hidden = !chosen.has('contact');
        if (secPhotos) secPhotos.hidden = !chosen.has('photos');
        if (showAddr) {
          if (targetChurch && addressFieldsLoadedForId !== targetChurch.id) {
            fillAddressInputsForChurch(targetChurch);
          }
          setTimeout(() => { updPicker.ensureMap(); }, 60);
        } else if (addressFieldsLoadedForId) {
          clearHiddenAddressInputs();
        }
        if (chosen.has('other')) {
          document.getElementById('ch-upd-reason')?.focus?.();
        }
      }

      form.querySelectorAll('#ch-upd-change-types input[type="checkbox"]').forEach(cb => {
        cb.addEventListener('change', () => {
          if (errEl) errEl.hidden = true;
          syncProgressiveSections();
        });
      });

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
        initialDisplayName = churchDisplayName(c.name, c.city);
        const lat = Number.isFinite(Number(c.lat)) ? Number(c.lat) : null;
        const lng = Number.isFinite(Number(c.lng)) ? Number(c.lng) : null;
        document.getElementById('ch-upd-name').value = initialDisplayName;
        document.getElementById('ch-upd-pastor').value = c.pastorName || '';
        const upPhone = document.getElementById('ch-upd-pub-phone');
        const upWa = document.getElementById('ch-upd-pub-whatsapp');
        const upEmail = document.getElementById('ch-upd-pub-email');
        const upWeb = document.getElementById('ch-upd-pub-website');
        if (upPhone) upPhone.value = c.publicPhone || '';
        if (upWa) upWa.value = c.publicWhatsapp || '';
        if (upEmail) upEmail.value = c.publicEmail || '';
        if (upWeb) upWeb.value = c.publicWebsite || '';
        const addrSearch = document.getElementById('ch-upd-addr-search');
        if (addrSearch) addrSearch.value = '';
        if (getCheckedTypes().has('address')) {
          fillAddressInputsForChurch(c);
        } else {
          clearHiddenAddressInputs();
        }
        updPicker.setBaselineCoords(lat, lng);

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
            im.alt = `${initialDisplayName} ${i + 1}`;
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

      function openUpdateDialog(preferredChurch = null) {
        if (!churches.length) return;
        openedAt = Date.now();
        form.hidden = false;
        if (successBox) successBox.hidden = true;
        if (errEl) errEl.hidden = true;
        form.querySelectorAll('#ch-upd-change-types input[type="checkbox"]').forEach(cb => { cb.checked = false; });
        const addRadio = form.querySelector('input[name="updPhotosMode"][value="add"]');
        if (addRadio) addRadio.checked = true;
        photoUploader.clear();
        document.getElementById('ch-upd-reason').value = '';
        syncProgressiveSections();

        if (churchSelect) {
          churchSelect.innerHTML = '';
          const sorted = [...churches].sort((a, b) => churchDisplayName(a.name, a.city).localeCompare(churchDisplayName(b.name, b.city), 'es'));
          sorted.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            const disp = churchDisplayName(c.name, c.city);
            const loc = [c.city, c.state].filter(Boolean).join(', ');
            opt.textContent = fold(disp) === fold(c.city)
              ? `${disp}${c.state ? `, ${c.state}` : ''}${c.address ? ` · ${c.address}` : ''}`
              : `${disp}${loc ? ` — ${loc}` : ''}`;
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
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

      form.addEventListener('submit', async e => {
        e.preventDefault();
        if (errEl) errEl.hidden = true;
        if (!targetChurch) return;

        const chosen = getCheckedTypes();
        const changeTypes = [...chosen];
        const reason = (document.getElementById('ch-upd-reason')?.value || '').trim();
        const uploaded = photoUploader.getItems();

        if (!chosen.size && !reason) {
          showErr(tr('errPickSection'));
          return;
        }

        const photosMode = chosen.has('photos')
          ? (form.querySelector('input[name="updPhotosMode"]:checked')?.value || 'add')
          : 'keep';

        if (chosen.has('photos') && !uploaded.length) {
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
          reason,
          submitterName: (document.getElementById('ch-upd-sub-name')?.value || '').trim(),
          submitterContact: (document.getElementById('ch-upd-sub-contact')?.value || '').trim(),
          website: (document.getElementById('ch-upd-website')?.value || '').trim(),
          elapsedMs: Date.now() - openedAt,
          turnstileToken: tsToken,
        };

        if (chosen.has('pastor')) {
          const editedName = (document.getElementById('ch-upd-name')?.value || '').trim();
          const editedPastor = (document.getElementById('ch-upd-pastor')?.value || '').trim();
          if (!editedName) { showErr(tr('errRequired')); return; }
          if (editedName !== initialDisplayName) payload.name = editedName;
          payload.pastorName = editedPastor;
        }

        if (chosen.has('hours')) {
          payload.serviceTimes = serializeScheduleFrom(schedRowsWrap);
        }

        if (chosen.has('address')) {
          const address = (document.getElementById('ch-upd-address')?.value || '').trim();
          const city = (document.getElementById('ch-upd-city')?.value || '').trim();
          const state = (document.getElementById('ch-upd-state')?.value || '').trim();
          const postalCode = (document.getElementById('ch-upd-postal')?.value || '').trim();
          const country = (document.getElementById('ch-upd-country')?.value || '').trim();
          const { lat, lng } = updPicker.getCoords();
          if (!address || !city || !country) { showErr(tr('errRequired')); return; }
          payload.address = address;
          payload.city = city;
          payload.state = state;
          payload.postalCode = postalCode;
          payload.country = country;
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            payload.lat = lat;
            payload.lng = lng;
          }
        }

        if (chosen.has('contact')) {
          payload.publicPhone = (document.getElementById('ch-upd-pub-phone')?.value || '').trim();
          payload.publicWhatsapp = (document.getElementById('ch-upd-pub-whatsapp')?.value || '').trim();
          payload.publicEmail = (document.getElementById('ch-upd-pub-email')?.value || '').trim();
          payload.publicWebsite = (document.getElementById('ch-upd-pub-website')?.value || '').trim();
        }

        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = tr('updSubmitting'); }
        try {
          let fetchOpts;
          if (chosen.has('photos') && uploaded.length) {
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

    const isLocalHost = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
    const fetchLiveChurches = async () => {
      const urls = isLocalHost ? ['/__local_api/churches', API_BASE + '/churches'] : [API_BASE + '/churches'];
      for (const u of urls) {
        try {
          const r = await fetch(u, u.startsWith('/') ? {} : { mode: 'cors' });
          if (r.ok) return await r.json();
        } catch {}
      }
      throw new Error('err');
    };

    fetchLiveChurches()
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
