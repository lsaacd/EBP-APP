/* =========================================================================
   EBP Login, Member Cloud Sync & Admin Moderation Console (/login)
   ========================================================================= */
(() => {
  'use strict';

  const COPY = {
    es: {
      pageTitle: 'Iniciar sesión — Himnario El Buen Pastor',
      accountPageTitle: 'Mi cuenta — Himnario El Buen Pastor',
      eyebrow: 'HIMNARIO EL BUEN PASTOR',
      signInTitle: 'Iniciar sesión',
      signInLead: 'Sincroniza tus favoritos, listas y comentarios con la aplicación.',
      registerTitle: 'Crear cuenta',
      registerLead: 'Guarda tus himnos favoritos en la nube entre iOS, Android y Web.',
      forgotTitle: 'Restablecer contraseña',
      forgotLead: 'Escribe tu correo electrónico y te enviaremos un enlace seguro para cambiar tu contraseña.',
      orWithEmail: 'o con correo electrónico',
      appleSignIn: 'Continuar con Apple',
      appleSignUp: 'Registrarse con Apple',
      createNewAccount: 'Crear cuenta nueva',
      backToSignIn: 'Iniciar sesión',
      nameLabel: 'Nombre completo',
      namePh: 'Ej. María González',
      emailLabel: 'Correo electrónico',
      emailPh: 'nombre@correo.com',
      passwordLabel: 'Contraseña',
      passwordPh: '••••••••',
      forgotLink: 'Restablecer contraseña',
      passHint: 'Mínimo 8 caracteres. Te enviaremos un correo para verificar tu cuenta.',
      signInBtn: 'Iniciar sesión',
      signingInBtn: 'Verificando…',
      registerBtn: 'Crear cuenta',
      registeringBtn: 'Creando cuenta…',
      forgotBtn: 'Enviar enlace seguro',
      sendingBtn: 'Enviando…',
      supportHelp: '¿Tienes dudas? Nuestro equipo de soporte está aquí para ayudarte.',
      showPass: 'Mostrar contraseña',
      hidePass: 'Ocultar contraseña',
      errMissingFields: 'Completa tu correo y contraseña para continuar.',
      errInvalidEmail: 'Escribe una dirección de correo válida.',
      errInvalidName: 'Escribe tu nombre (al menos 2 caracteres).',
      errWeakPass: 'La contraseña debe tener entre 8 y 128 caracteres.',
      errBadCreds: 'Correo o contraseña incorrectos. Inténtalo de nuevo.',
      errEmailExists: 'Ya existe una cuenta con ese correo. Inicia sesión o restablece tu contraseña.',
      errSuspended: 'Esta cuenta se encuentra suspendida.',
      errRateLimit: 'Demasiados intentos recientes. Espera un momento e inténtalo de nuevo.',
      errGoogleFailed: 'No pudimos completar el acceso con Google. Inténtalo de nuevo o usa tu correo.',
      errAppleFailed: 'No pudimos completar el acceso con Apple. Inténtalo de nuevo o usa tu correo.',
      errNetwork: 'No pudimos conectar con el servidor en este momento. Intenta de nuevo en unos segundos.',
      forgotSent: 'Si ese correo está registrado, recibirás un enlace en los próximos minutos para restablecer tu contraseña.',
      verifySent: 'Te enviamos un nuevo correo de verificación. Revisa tu bandeja de entrada.',
      verifyFailed: 'No se pudo enviar el correo de verificación en este momento.',
      syncDone: 'Favoritos y listas sincronizados correctamente.',
      syncErr: 'No se pudo sincronizar ahora mismo. Intenta de nuevo.',
      adminBadge: 'Admin',
      verifiedPill: 'Correo verificado',
      unverifiedPill: 'Correo sin verificar',
      resendVerify: 'Reenviar verificación',
      syncNow: 'Sincronizar',
      signOut: 'Cerrar sesión',
      wsMyAccount: 'Mi cuenta',
      wsAdmin: 'Administración',
      statFavorites: 'Favoritos sincronizados',
      statLists: 'Listas de reproducción',
      openFavorites: 'Ver favoritos →',
      openLists: 'Ver listas →',
      quickTitle: 'Tu himnario en todos tus dispositivos',
      quickDesc: 'Tus favoritos, listas y comentarios en cada alabanza se sincronizan automáticamente con la aplicación oficial de iOS y Android.',
      goHymns: 'Explorar himnario',
      goChurches: 'Directorio de iglesias',
      openApp: 'Abrir en la app',
      admEyebrow: 'PANEL DE ADMINISTRACIÓN',
      admSessionNote: 'Sesión de administración protegida (se cierra automáticamente al cerrar esta pestaña).',
      admRefresh: 'Actualizar',
      admTabOverview: 'Resumen',
      admTabUpdates: 'Actualizaciones',
      admTabChurches: 'Nuevas iglesias',
      admTabComments: 'Comentarios y reportes',
      admTabFeedback: 'Buzón web',
      cmtFilterReports: 'Reportes abiertos',
      cmtFilterActive: 'Recientes',
      cmtFilterHidden: 'Ocultos',
      cmtSearchPh: 'Buscar comentario o miembro…',
      admLoading: 'Cargando datos de administración…',
      admLoadErr: 'No se pudieron cargar los datos de administración.',
      admActionOk: 'Acción aplicada correctamente.',
      admActionErr: 'No se pudo completar la acción. Inténtalo de nuevo.',
      kpiMembers: 'Miembros totales',
      kpiVerified: 'Correos verificados',
      kpiNew7d: 'Nuevos (7 días)',
      kpiPendingUpdates: 'Actualizaciones pendientes',
      kpiPendingChurches: 'Iglesias pendientes',
      kpiOpenReports: 'Reportes abiertos',
      kpiActiveComments: 'Comentarios activos (app)',
      kpiFeedback: 'Mensajes buzón web',
      kpiApprovedChurches: 'Iglesias verificadas',
      kpiOAuth: 'Apple / Google',
      emptyUpdates: 'No hay solicitudes de actualización de iglesias pendientes.',
      emptyChurches: 'No hay nuevas iglesias pendientes de verificación.',
      emptyReports: 'No hay reportes abiertos. ¡Todo está limpio!',
      emptyComments: 'No se encontraron comentarios con este filtro.',
      emptyFeedback: 'El buzón web está vacío.',
      approveUpdate: 'Aprobar y publicar',
      rejectUpdate: 'Rechazar y borrar fotos',
      approveChurch: 'Aprobar iglesia',
      rejectChurch: 'Rechazar y borrar fotos',
      hideComment: 'Ocultar comentario',
      restoreComment: 'Restaurar comentario',
      dismissReport: 'Descartar reporte',
      suspendUser: 'Suspender usuario',
      restoreUser: 'Restaurar usuario',
      archiveFeedback: 'Marcar atendido y archivar',
      replyEmail: 'Responder por correo ↗',
      fieldCol: 'Campo',
      currentCol: 'Actual',
      proposedCol: 'Propuesto',
      curPhotos: 'Fotos actuales',
      propPhotos: 'Fotos propuestas',
      photosAdd: 'Agregar fotos',
      photosReplace: 'Reemplazar fotos',
      submittedBy: 'Enviado por',
      noteLbl: 'Nota:',
      reasonLbl: 'Motivo:',
      hymnLbl: 'Alabanza:',
      emailDelivered: 'Copia enviada a Gmail',
      emailNotSent: 'Solo respaldo D1',
      fields: {
        name: 'Nombre', pastorName: 'Encargado / Siervo', address: 'Dirección',
        city: 'Ciudad', state: 'Estado', postalCode: 'Código postal',
        country: 'País', serviceTimes: 'Horarios de culto', coords: 'Coordenadas',
      },
      changeTypes: {
        hours: 'Horarios', pastor: 'Encargado', address: 'Dirección', photos: 'Fotos', other: 'Otro',
      },
      fbCats: {
        lyrics_error: 'Error en letra', missing_audio: 'Falta audio', submit_audio: 'Audio enviado',
        suggestion: 'Sugerencia', bug: 'Error técnico', projector: 'Proyector', other: 'Otro',
      },
    },
    en: {
      pageTitle: 'Sign in — Himnario El Buen Pastor',
      accountPageTitle: 'My account — Himnario El Buen Pastor',
      eyebrow: 'HIMNARIO EL BUEN PASTOR',
      signInTitle: 'Sign in',
      signInLead: 'Sync your favorites, playlists, and comments with the official app.',
      registerTitle: 'Create account',
      registerLead: 'Keep your favorite hymns synced across iPhone, iPad, Android, and Web.',
      forgotTitle: 'Reset password',
      forgotLead: 'Enter your email address and we will send you a secure password reset link.',
      orWithEmail: 'or with email',
      appleSignIn: 'Continue with Apple',
      appleSignUp: 'Sign up with Apple',
      createNewAccount: 'Create new account',
      backToSignIn: 'Back to sign in',
      nameLabel: 'Full name',
      namePh: 'e.g. Maria Gonzalez',
      emailLabel: 'Email',
      emailPh: 'name@example.com',
      passwordLabel: 'Password',
      passwordPh: '••••••••',
      forgotLink: 'Reset password',
      passHint: 'At least 8 characters. We will email you a link to verify your account.',
      signInBtn: 'Sign in',
      signingInBtn: 'Signing in…',
      registerBtn: 'Create account',
      registeringBtn: 'Creating account…',
      forgotBtn: 'Send reset link',
      sendingBtn: 'Sending…',
      supportHelp: 'Questions? Our support team is here to help.',
      showPass: 'Show password',
      hidePass: 'Hide password',
      errMissingFields: 'Enter your email and password to continue.',
      errInvalidEmail: 'Please enter a valid email address.',
      errInvalidName: 'Please enter your name (at least 2 characters).',
      errWeakPass: 'Password must be between 8 and 128 characters.',
      errBadCreds: 'Incorrect email or password. Please try again.',
      errEmailExists: 'An account with this email already exists. Sign in or reset your password.',
      errSuspended: 'This account is suspended.',
      errRateLimit: 'Too many recent attempts. Please wait a moment and try again.',
      errGoogleFailed: 'Could not complete Google Sign-In. Try again or sign in with email.',
      errAppleFailed: 'Could not complete Apple Sign-In. Try again or sign in with email.',
      errNetwork: 'Could not connect to the server right now. Please try again in a few seconds.',
      forgotSent: 'If that email is registered, you will receive a password reset link within a few minutes.',
      verifySent: 'We sent a fresh verification email. Check your inbox.',
      verifyFailed: 'Could not send the verification email right now.',
      syncDone: 'Favorites and playlists synced successfully.',
      syncErr: 'Could not sync right now. Please try again.',
      adminBadge: 'Admin',
      verifiedPill: 'Verified email',
      unverifiedPill: 'Email not verified',
      resendVerify: 'Resend verification',
      syncNow: 'Sync now',
      signOut: 'Sign out',
      wsMyAccount: 'My account',
      wsAdmin: 'Admin',
      statFavorites: 'Synced favorites',
      statLists: 'Playlists',
      openFavorites: 'Open favorites →',
      openLists: 'Open playlists →',
      quickTitle: 'Your hymnal on every device',
      quickDesc: 'Your favorites, playlists, and hymn comments stay automatically synced with the official iOS and Android apps.',
      goHymns: 'Browse hymnal',
      goChurches: 'Church directory',
      openApp: 'Open in app',
      admEyebrow: 'ADMIN MODERATION CONSOLE',
      admSessionNote: 'Protected admin session (automatically clears when you close this tab).',
      admRefresh: 'Refresh',
      admTabOverview: 'Overview',
      admTabUpdates: 'Updates',
      admTabChurches: 'New churches',
      admTabComments: 'Comments & reports',
      admTabFeedback: 'Web inbox',
      cmtFilterReports: 'Open reports',
      cmtFilterActive: 'Recent',
      cmtFilterHidden: 'Hidden',
      cmtSearchPh: 'Search comment or member…',
      admLoading: 'Loading admin queues…',
      admLoadErr: 'Could not load admin queues.',
      admActionOk: 'Action applied successfully.',
      admActionErr: 'Could not complete that action. Please try again.',
      kpiMembers: 'Total members',
      kpiVerified: 'Verified emails',
      kpiNew7d: 'New (7 days)',
      kpiPendingUpdates: 'Pending updates',
      kpiPendingChurches: 'Pending churches',
      kpiOpenReports: 'Open reports',
      kpiActiveComments: 'Active comments (app)',
      kpiFeedback: 'Web feedback messages',
      kpiApprovedChurches: 'Verified churches',
      kpiOAuth: 'Apple / Google',
      emptyUpdates: 'No pending church update requests.',
      emptyChurches: 'No pending new church submissions.',
      emptyReports: 'No open reports. Everything looks clean!',
      emptyComments: 'No comments matched this filter.',
      emptyFeedback: 'The web feedback inbox is empty.',
      approveUpdate: 'Approve & publish',
      rejectUpdate: 'Reject & delete photos',
      approveChurch: 'Approve church',
      rejectChurch: 'Reject & delete photos',
      hideComment: 'Hide comment',
      restoreComment: 'Restore comment',
      dismissReport: 'Dismiss report',
      suspendUser: 'Suspend user',
      restoreUser: 'Restore user',
      archiveFeedback: 'Mark handled & archive',
      replyEmail: 'Reply via email ↗',
      fieldCol: 'Field',
      currentCol: 'Current',
      proposedCol: 'Proposed',
      curPhotos: 'Current photos',
      propPhotos: 'Proposed photos',
      photosAdd: 'Add photos',
      photosReplace: 'Replace photos',
      submittedBy: 'Submitted by',
      noteLbl: 'Note:',
      reasonLbl: 'Reason:',
      hymnLbl: 'Hymn:',
      emailDelivered: 'Emailed copy sent',
      emailNotSent: 'D1 backup only',
      fields: {
        name: 'Name', pastorName: 'Pastor / Servant', address: 'Address',
        city: 'City', state: 'State', postalCode: 'ZIP / Postal',
        country: 'Country', serviceTimes: 'Service times', coords: 'Coordinates',
      },
      changeTypes: {
        hours: 'Hours', pastor: 'Leader', address: 'Address', photos: 'Photos', other: 'Other',
      },
      fbCats: {
        lyrics_error: 'Lyrics typo', missing_audio: 'Missing audio', submit_audio: 'Audio submitted',
        suggestion: 'Suggestion', bug: 'Technical bug', projector: 'Projector', other: 'Other',
      },
    },
  };

  const $ = id => document.getElementById(id);
  const el = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined && txt !== null) n.textContent = String(txt);
    return n;
  };

  function getLang() {
    return window.EBPLang?.get?.() === 'en' ? 'en' : 'es';
  }
  const t = () => COPY[getLang()] || COPY.es;

  let authMode = 'login'; // 'login' | 'register' | 'forgot'
  let wsTab = (location.hash === '#admin' || new URLSearchParams(location.search).get('admin') === '1') ? 'admin' : 'member';
  let admTab = 'overview'; // 'overview' | 'updates' | 'churches' | 'comments' | 'feedback'
  let cmtFilter = 'reports'; // 'reports' | 'active' | 'hidden'
  let cmtQuery = '';
  let admLoadedOnce = false;

  const admState = {
    overview: null,
    updates: [],
    churches: [],
    reports: [],
    comments: [],
    feedback: [],
  };

  function getSafeNextPath() {
    try {
      const raw = new URLSearchParams(location.search).get('next');
      if (!raw || typeof raw !== 'string') return null;
      const trimmed = raw.trim();
      if (!trimmed.startsWith('/') || trimmed.startsWith('//') || /^\/login(?:[/?#]|$)/i.test(trimmed)) {
        return null;
      }
      return trimmed;
    } catch {
      return null;
    }
  }

  function finishSignInRedirect(user) {
    if (user?.role === 'admin' && (location.hash === '#admin' || new URLSearchParams(location.search).get('admin') === '1')) {
      wsTab = 'admin';
      renderAll();
      return;
    }
    const nextPath = getSafeNextPath();
    if (nextPath) {
      window.location.assign(nextPath);
      return;
    }
    renderAll();
  }

  function showAlert(target, msg, kind = '') {
    if (!target) return;
    target.textContent = msg || '';
    target.hidden = !msg;
    target.classList.toggle('is-success', kind === 'success');
    target.classList.toggle('is-warn', kind === 'warn');
  }

  function mapAuthError(res) {
    const d = t();
    if (!res) return d.errNetwork;
    if (res.status === 429 || res.error === 'rate_limited') return d.errRateLimit;
    if (res.error === 'email_exists') return d.errEmailExists;
    if (res.error === 'invalid_email') return d.errInvalidEmail;
    if (res.error === 'invalid_name') return d.errInvalidName;
    if (res.error === 'weak_password') return d.errWeakPass;
    if (res.error === 'account_suspended') return d.errSuspended;
    if (res.status === 401 || res.error === 'invalid_credentials') return d.errBadCreds;
    return d.errNetwork;
  }

  function fmtDate(ts) {
    if (!ts) return '';
    try {
      return new Date(Number(ts)).toLocaleString(getLang() === 'en' ? 'en-US' : 'es-MX', {
        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
      });
    } catch {
      return '';
    }
  }

  // ── Google Identity Services & Sign in with Apple JS ────────────────────
  let gsiInitialized = false;
  let lastGsiWidth = 0;
  function computeGsiButtonWidth() {
    const wrap = $('google-signin-wrap');
    if (wrap && !wrap.hidden) {
      const w = Math.round(wrap.getBoundingClientRect().width);
      if (w >= 200) return Math.min(400, w);
    }
    const card = $('auth-guest-view');
    if (card && card.clientWidth > 0) {
      const cs = getComputedStyle(card);
      const inner = Math.round(card.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0'));
      if (inner >= 200) return Math.min(400, inner);
    }
    return Math.min(380, Math.max(220, Math.floor(window.innerWidth - 68)));
  }
  function renderGoogleButton() {
    const wrap = $('google-signin-wrap');
    const mount = $('google-signin-btn');
    if (!wrap || !mount || !window.EBPAuth?.GOOGLE_CLIENT_ID) return;
    if (!window.google?.accounts?.id) return;
    if (authMode === 'forgot') {
      wrap.hidden = true;
      return;
    }
    try {
      if (!gsiInitialized) {
        window.google.accounts.id.initialize({
          client_id: window.EBPAuth.GOOGLE_CLIENT_ID,
          callback: async response => {
            if (!response?.credential) {
              showAlert($('auth-alert'), t().errGoogleFailed, 'warn');
              return;
            }
            showAlert($('auth-alert'), t().signingInBtn, '');
            const res = await window.EBPAuth.loginGoogle(response.credential);
            if (!res.ok) {
              showAlert($('auth-alert'), res.status === 429 ? t().errRateLimit : t().errGoogleFailed, 'warn');
              return;
            }
            showAlert($('auth-alert'), '');
            finishSignInRedirect(res.user);
          },
          ux_mode: 'popup',
          context: authMode === 'register' ? 'signup' : 'signin',
        });
        gsiInitialized = true;
      }
      wrap.hidden = false;
      mount.innerHTML = '';
      const dark = document.body.classList.contains('dark');
      const cardW = computeGsiButtonWidth();
      lastGsiWidth = cardW;
      window.google.accounts.id.renderButton(mount, {
        type: 'standard',
        theme: dark ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'pill',
        text: authMode === 'register' ? 'signup_with' : 'continue_with',
        logo_alignment: 'center',
        width: cardW,
        locale: getLang() === 'en' ? 'en' : 'es',
      });
    } catch {
      wrap.hidden = true;
    }
  }

  function randomHex(byteLen) {
    const bytes = new Uint8Array(byteLen);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  }

  async function sha256Hex(str) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  }

  async function startAppleSignIn() {
    const btn = $('apple-signin-btn');
    if (!btn || !window.EBPAuth?.APPLE_CLIENT_ID) return;
    if (!window.AppleID?.auth) {
      showAlert($('auth-alert'), t().errAppleFailed, 'warn');
      return;
    }
    btn.disabled = true;
    showAlert($('auth-alert'), '');
    try {
      const rawNonce = randomHex(16);
      const hashedNonce = await sha256Hex(rawNonce);
      const state = randomHex(12);
      window.AppleID.auth.init({
        clientId: window.EBPAuth.APPLE_CLIENT_ID,
        scope: 'name email',
        redirectURI: `${window.location.origin}/login`,
        state,
        nonce: hashedNonce,
        usePopup: true,
      });
      const appleRes = await window.AppleID.auth.signIn();
      const idToken = appleRes?.authorization?.id_token;
      if (!idToken) {
        showAlert($('auth-alert'), t().errAppleFailed, 'warn');
        return;
      }
      showAlert($('auth-alert'), t().signingInBtn, '');
      const res = await window.EBPAuth.loginApple({
        identityToken: idToken,
        rawNonce,
        givenName: appleRes?.user?.name?.firstName || '',
        familyName: appleRes?.user?.name?.lastName || '',
      });
      if (!res.ok) {
        showAlert($('auth-alert'), res.status === 429 ? t().errRateLimit : t().errAppleFailed, 'warn');
        return;
      }
      showAlert($('auth-alert'), '');
      finishSignInRedirect(res.user);
    } catch (err) {
      const code = String(err?.error || '');
      if (code === 'popup_closed_by_user' || code === 'user_cancelled_authorize') {
        showAlert($('auth-alert'), '');
      } else {
        showAlert($('auth-alert'), t().errAppleFailed, 'warn');
      }
    } finally {
      btn.disabled = false;
    }
  }

  // ── Guest Card Rendering ────────────────────────────────────────────────
  function syncGuestFormUI() {
    const d = t();
    const isReg = authMode === 'register';
    const isForgot = authMode === 'forgot';
    $('auth-heading').textContent = isForgot ? d.forgotTitle : isReg ? d.registerTitle : d.signInTitle;
    $('auth-lead').textContent = isForgot ? d.forgotLead : isReg ? d.registerLead : d.signInLead;

    const socialSec = $('social-signin-section');
    if (socialSec) socialSec.hidden = isForgot;
    const appleLbl = $('apple-signin-label');
    if (appleLbl) appleLbl.textContent = isReg ? d.appleSignUp : d.appleSignIn;

    $('auth-name-field').hidden = !isReg;
    $('auth-name').required = isReg;
    $('auth-password-field').hidden = isForgot;
    $('auth-password').required = !isForgot;
    $('auth-password').autocomplete = isReg ? 'new-password' : 'current-password';
    $('auth-forgot-trigger').hidden = isReg || isForgot;
    $('auth-links-sep').hidden = isReg || isForgot;
    $('auth-mode-switch').textContent = (isReg || isForgot) ? d.backToSignIn : d.createNewAccount;
    $('auth-pass-hint').hidden = !isReg;
    $('auth-submit').textContent = isForgot ? d.forgotBtn : isReg ? d.registerBtn : d.signInBtn;

    $('auth-name').placeholder = d.namePh;
    $('auth-email').placeholder = d.emailPh;
    $('auth-password').placeholder = d.passwordPh;

    if (!isForgot) renderGoogleButton();
  }

  // ── Member Workspace Rendering ──────────────────────────────────────────
  function renderMemberWorkspace() {
    const u = window.EBPAuth?.getUser?.();
    if (!u) return;
    const d = t();
    const isAdmin = u.role === 'admin';
    if (!isAdmin) wsTab = 'member';

    const ws = $('auth-member-view');
    ws.classList.toggle('is-admin-wide', isAdmin && wsTab === 'admin');

    const av = $('ws-avatar');
    av.innerHTML = '';
    const avatarSrc = typeof u.avatarUrl === 'string' && u.avatarUrl.startsWith(window.EBPAuth.AVATAR_CDN_PREFIX) ? u.avatarUrl : null;
    if (avatarSrc) {
      const img = document.createElement('img');
      img.src = avatarSrc;
      img.alt = '';
      av.appendChild(img);
    } else {
      av.textContent = (u.initials || 'U').slice(0, 2).toUpperCase();
    }

    $('ws-user-name').textContent = u.name || u.email;
    $('ws-user-email').textContent = u.email || '';
    $('ws-admin-badge').hidden = !isAdmin;

    const verPill = $('ws-verified-pill');
    verPill.textContent = u.emailVerified ? d.verifiedPill : d.unverifiedPill;
    verPill.classList.toggle('is-verified', !!u.emailVerified);
    $('ws-resend-verify').hidden = !!u.emailVerified;

    const chPill = $('ws-church-pill');
    if (u.churchName) {
      chPill.textContent = u.churchName;
      chPill.hidden = false;
    } else {
      chPill.hidden = true;
    }

    $('ws-fav-count').textContent = String(window.EBPAuth.readLocalFavorites().length);
    $('ws-list-count').textContent = String(window.EBPAuth.readLocalPlaylists().length);

    $('ws-mode-switch').hidden = !isAdmin;
    $('ws-tab-member').classList.toggle('is-active', wsTab === 'member');
    $('ws-tab-member').setAttribute('aria-selected', String(wsTab === 'member'));
    $('ws-tab-admin').classList.toggle('is-active', wsTab === 'admin');
    $('ws-tab-admin').setAttribute('aria-selected', String(wsTab === 'admin'));

    $('member-tab-panel').hidden = wsTab !== 'member';
    $('admin-tab-panel').hidden = !(isAdmin && wsTab === 'admin');

    if (isAdmin && !admLoadedOnce) {
      admLoadedOnce = true;
      void loadAllAdminData();
    }
    if (isAdmin && wsTab === 'admin') {
      renderAdminPanel();
    }
  }

  // ── Admin Moderation Console ────────────────────────────────────────────
  function renderPhotoStrip(urls, labelText) {
    if (!Array.isArray(urls) || !urls.length) return null;
    const prefix = window.EBPAuth.AVATAR_CDN_PREFIX;
    const valid = urls.filter(src => typeof src === 'string' && src.startsWith(prefix));
    if (!valid.length) return null;
    const wrap = el('div');
    wrap.appendChild(el('p', 'adm-card-meta', labelText));
    const grid = el('div', 'adm-photos-grid');
    valid.forEach((src, i) => {
      const a = el('a', 'adm-photo-link');
      a.href = src;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      const img = document.createElement('img');
      img.src = src;
      img.alt = `${labelText} ${i + 1}`;
      img.loading = 'lazy';
      a.appendChild(img);
      grid.appendChild(a);
    });
    wrap.appendChild(grid);
    return wrap;
  }

  async function loadAllAdminData() {
    if (!window.EBPAuth?.isAdmin?.()) return;
    showAlert($('adm-status'), t().admLoading, '');
    try {
      const [ov, up, ch, rep, fb] = await Promise.all([
        window.EBPAuth.apiFetch('/mod/overview'),
        window.EBPAuth.apiFetch('/mod/church-updates'),
        window.EBPAuth.apiFetch('/mod/churches'),
        window.EBPAuth.apiFetch('/mod/reports?status=open'),
        window.EBPAuth.apiFetch('/mod/feedback'),
      ]);
      if ([ov, up, ch, rep, fb].some(r => r.status === 401 || r.status === 403)) {
        showAlert($('adm-status'), t().admLoadErr, 'warn');
        return;
      }
      admState.overview = ov.ok ? ov.data : null;
      admState.updates = up.ok && Array.isArray(up.data?.updates) ? up.data.updates : [];
      admState.churches = ch.ok && Array.isArray(ch.data?.churches) ? ch.data.churches : [];
      admState.reports = rep.ok && Array.isArray(rep.data?.reports) ? rep.data.reports : [];
      admState.feedback = fb.ok && Array.isArray(fb.data?.feedback) ? fb.data.feedback : [];
      showAlert($('adm-status'), '');
      if (admTab === 'comments' && cmtFilter !== 'reports') {
        await loadAdminComments();
      }
      renderAdminPanel();
    } catch {
      showAlert($('adm-status'), t().admLoadErr, 'warn');
    }
  }

  async function loadAdminComments() {
    if (!window.EBPAuth?.isAdmin?.()) return;
    if (cmtFilter === 'reports') {
      const rep = await window.EBPAuth.apiFetch('/mod/reports?status=open');
      if (rep.ok && Array.isArray(rep.data?.reports)) admState.reports = rep.data.reports;
      renderAdminComments();
      return;
    }
    const qs = new URLSearchParams({ filter: cmtFilter });
    if (cmtQuery.trim()) qs.set('q', cmtQuery.trim().slice(0, 100));
    const res = await window.EBPAuth.apiFetch(`/mod/comments?${qs.toString()}`);
    if (res.ok && Array.isArray(res.data?.comments)) {
      admState.comments = res.data.comments;
    }
    renderAdminComments();
  }

  async function runAdminMutation(path, method, buttons, afterFn) {
    buttons.forEach(b => { b.disabled = true; });
    try {
      const res = await window.EBPAuth.apiFetch(path, { method, body: method === 'POST' ? {} : undefined });
      if (!res.ok) throw new Error('err');
      showAlert($('adm-status'), t().admActionOk, 'success');
      await (afterFn ? afterFn() : loadAllAdminData());
    } catch {
      showAlert($('adm-status'), t().admActionErr, 'warn');
      buttons.forEach(b => { b.disabled = false; });
    }
  }

  function renderAdminPanel() {
    const d = t();
    const pendingUpdates = admState.updates.filter(u => u.status === 'pending');
    const pendingChurches = admState.churches.filter(c => c.status === 'pending');
    const openReports = admState.reports;
    const feedbackItems = admState.feedback;

    $('adm-cnt-updates').textContent = String(pendingUpdates.length);
    $('adm-cnt-churches').textContent = String(pendingChurches.length);
    $('adm-cnt-reports').textContent = String(openReports.length);
    $('adm-cnt-feedback').textContent = String(feedbackItems.length);

    const totalPending = pendingUpdates.length + pendingChurches.length + openReports.length + feedbackItems.length;
    const dot = $('ws-admin-pending-dot');
    dot.textContent = String(totalPending);
    dot.hidden = totalPending === 0;

    document.querySelectorAll('[data-adm-tab]').forEach(btn => {
      const on = btn.dataset.admTab === admTab;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    ['overview', 'updates', 'churches', 'comments', 'feedback'].forEach(k => {
      const pane = $(`adm-pane-${k}`);
      if (pane) pane.hidden = admTab !== k;
    });

    // 1. Overview KPIs
    const kpiGrid = $('adm-kpi-grid');
    if (kpiGrid) {
      kpiGrid.innerHTML = '';
      const ov = admState.overview || {};
      const cards = [
        [d.kpiPendingUpdates, pendingUpdates.length, pendingUpdates.length > 0],
        [d.kpiPendingChurches, pendingChurches.length, pendingChurches.length > 0],
        [d.kpiOpenReports, openReports.length, openReports.length > 0],
        [d.kpiFeedback, feedbackItems.length, feedbackItems.length > 0],
        [d.kpiMembers, ov.totalUsers ?? '—', false],
        [d.kpiVerified, ov.verifiedUsers ?? '—', false],
        [d.kpiNew7d, ov.newUsers7d ?? '—', false],
        [d.kpiApprovedChurches, ov.approvedChurches ?? '—', false],
        [d.kpiActiveComments, ov.totalComments ?? '—', false],
        [d.kpiOAuth, ov.oauthProviders ? `${ov.oauthProviders.apple || 0} / ${ov.oauthProviders.google || 0}` : '—', false],
      ];
      cards.forEach(([label, val, attn]) => {
        const c = el('div', 'adm-kpi' + (attn ? ' is-attention' : ''));
        c.append(el('span', '', label), el('strong', '', val));
        kpiGrid.appendChild(c);
      });
    }

    // 2. Church Updates
    const upList = $('adm-list-updates');
    if (upList) {
      upList.innerHTML = '';
      if (!pendingUpdates.length) {
        upList.appendChild(el('p', 'adm-empty', d.emptyUpdates));
      } else {
        pendingUpdates.forEach(item => {
          const card = el('article', 'adm-card');
          const cur = item.current || {};
          const head = el('div', 'adm-card-head');
          const left = el('div');
          left.appendChild(el('h3', 'adm-card-title', cur.name || item.churchId));
          left.appendChild(el('p', 'adm-card-meta', [[cur.city, cur.state, cur.country].filter(Boolean).join(', '), fmtDate(item.createdAt)].filter(Boolean).join(' · ')));
          const chips = el('div', 'adm-chips');
          (item.changeTypes || []).forEach(ct => chips.appendChild(el('span', 'adm-chip', d.changeTypes[ct] || ct)));
          if (item.photosMode && item.photosMode !== 'keep') {
            chips.appendChild(el('span', 'adm-chip', item.photosMode === 'replace' ? d.photosReplace : d.photosAdd));
          }
          head.append(left, chips);
          card.appendChild(head);

          const prop = item.proposed || {};
          const rows = [];
          ['name', 'pastorName', 'address', 'city', 'state', 'postalCode', 'country', 'serviceTimes'].forEach(k => {
            if (Object.hasOwn(prop, k)) rows.push([d.fields[k] || k, cur[k] || '—', prop[k] || '—']);
          });
          if (Object.hasOwn(prop, 'lat') || Object.hasOwn(prop, 'lng')) {
            rows.push([
              d.fields.coords,
              Number.isFinite(cur.lat) ? `${cur.lat.toFixed(5)}, ${cur.lng.toFixed(5)}` : '—',
              `${Number(prop.lat ?? cur.lat).toFixed(5)}, ${Number(prop.lng ?? cur.lng).toFixed(5)}`,
            ]);
          }
          if (rows.length) {
            const tbl = el('table', 'adm-diff-table');
            tbl.innerHTML = `<thead><tr><th></th><th></th><th></th></tr></thead><tbody></tbody>`;
            const ths = tbl.querySelectorAll('th');
            ths[0].textContent = d.fieldCol; ths[1].textContent = d.currentCol; ths[2].textContent = d.proposedCol;
            const tbody = tbl.querySelector('tbody');
            rows.forEach(([lbl, oldV, newV]) => {
              const tr = document.createElement('tr');
              tr.append(el('td', '', lbl), el('td', 'adm-diff-old', oldV), el('td', 'adm-diff-new', newV));
              tbody.appendChild(tr);
            });
            card.appendChild(tbl);
          }
          if (cur.photos?.length && item.proposedPhotos?.length) {
            const s1 = renderPhotoStrip(cur.photos, d.curPhotos);
            if (s1) card.appendChild(s1);
          }
          if (item.proposedPhotos?.length) {
            const s2 = renderPhotoStrip(item.proposedPhotos, d.propPhotos);
            if (s2) card.appendChild(s2);
          }
          if (item.reason) card.appendChild(el('p', 'adm-body-text', `${d.noteLbl} ${item.reason}`));
          if (item.submitterName || item.submitterContact) {
            card.appendChild(el('p', 'adm-card-meta', `${d.submittedBy}: ${[item.submitterName, item.submitterContact].filter(Boolean).join(' · ')}`));
          }

          const actions = el('div', 'adm-actions');
          const okBtn = el('button', 'adm-btn-approve', d.approveUpdate); okBtn.type = 'button';
          const noBtn = el('button', 'adm-btn-reject', d.rejectUpdate); noBtn.type = 'button';
          okBtn.addEventListener('click', () => runAdminMutation(`/mod/church-updates/${encodeURIComponent(item.id)}/approve`, 'POST', [okBtn, noBtn]));
          noBtn.addEventListener('click', () => runAdminMutation(`/mod/church-updates/${encodeURIComponent(item.id)}/reject`, 'POST', [okBtn, noBtn]));
          actions.append(okBtn, noBtn);
          card.appendChild(actions);
          upList.appendChild(card);
        });
      }
    }

    // 3. New Churches
    const chList = $('adm-list-churches');
    if (chList) {
      chList.innerHTML = '';
      if (!pendingChurches.length) {
        chList.appendChild(el('p', 'adm-empty', d.emptyChurches));
      } else {
        pendingChurches.forEach(c => {
          const card = el('article', 'adm-card');
          const head = el('div', 'adm-card-head');
          const left = el('div');
          left.appendChild(el('h3', 'adm-card-title', c.name));
          left.appendChild(el('p', 'adm-card-meta', [c.address, c.city, c.state, c.postalCode, c.country].filter(Boolean).join(', ')));
          head.appendChild(left);
          card.appendChild(head);

          const lines = [
            c.pastorName ? `${d.fields.pastorName}: ${c.pastorName}` : null,
            c.serviceTimes ? `${d.fields.serviceTimes}: ${c.serviceTimes}` : null,
            c.contactInfo ? `${d.submittedBy}: ${c.contactInfo}` : null,
          ].filter(Boolean);
          if (lines.length) card.appendChild(el('p', 'adm-body-text', lines.join('\n')));

          if (Number.isFinite(c.lat) && Number.isFinite(c.lng)) {
            const links = el('div', 'adm-map-links');
            const am = el('a', '', 'Apple Maps ↗'); am.href = `https://maps.apple.com/?ll=${c.lat},${c.lng}&q=${encodeURIComponent(c.name)}`; am.target = '_blank'; am.rel = 'noopener noreferrer';
            const gm = el('a', '', 'Google Maps ↗'); gm.href = `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`; gm.target = '_blank'; gm.rel = 'noopener noreferrer';
            const sv = el('a', '', 'Google Street View ↗'); sv.href = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${c.lat},${c.lng}`; sv.target = '_blank'; sv.rel = 'noopener noreferrer';
            links.append(am, gm, sv);
            card.appendChild(links);
          }

          const strip = renderPhotoStrip(c.photos, d.propPhotos);
          if (strip) card.appendChild(strip);

          const actions = el('div', 'adm-actions');
          const okBtn = el('button', 'adm-btn-approve', d.approveChurch); okBtn.type = 'button';
          const noBtn = el('button', 'adm-btn-reject', d.rejectChurch); noBtn.type = 'button';
          okBtn.addEventListener('click', () => runAdminMutation(`/mod/churches/${encodeURIComponent(c.id)}/approve`, 'POST', [okBtn, noBtn]));
          noBtn.addEventListener('click', () => runAdminMutation(`/mod/churches/${encodeURIComponent(c.id)}/reject`, 'POST', [okBtn, noBtn]));
          actions.append(okBtn, noBtn);
          card.appendChild(actions);
          chList.appendChild(card);
        });
      }
    }

    // 4. Comments & Reports
    renderAdminComments();

    // 5. Web Feedback Inbox
    const fbList = $('adm-list-feedback');
    if (fbList) {
      fbList.innerHTML = '';
      if (!feedbackItems.length) {
        fbList.appendChild(el('p', 'adm-empty', d.emptyFeedback));
      } else {
        feedbackItems.forEach(item => {
          const card = el('article', 'adm-card');
          const head = el('div', 'adm-card-head');
          const left = el('div');
          const catLbl = d.fbCats[item.category] || item.category;
          left.appendChild(el('h3', 'adm-card-title', item.hymnRef ? `${catLbl} · ${item.hymnRef}` : catLbl));
          left.appendChild(el('p', 'adm-card-meta', [fmtDate(item.createdAt), item.platform ? item.platform.toUpperCase() : '', item.contactEmail || ''].filter(Boolean).join(' · ')));
          const chips = el('div', 'adm-chips');
          chips.appendChild(el('span', 'adm-chip', item.emailSent ? d.emailDelivered : d.emailNotSent));
          head.append(left, chips);
          card.appendChild(head);

          card.appendChild(el('p', 'adm-body-text', item.message));

          const actions = el('div', 'adm-actions');
          if (item.contactEmail) {
            const reply = el('a', 'ws-pill-btn', d.replyEmail);
            reply.href = `mailto:${encodeURIComponent(item.contactEmail)}?subject=${encodeURIComponent('Himnario El Buen Pastor')}`;
            actions.appendChild(reply);
          }
          const delBtn = el('button', 'adm-btn-reject', d.archiveFeedback); delBtn.type = 'button';
          delBtn.addEventListener('click', () => runAdminMutation(`/mod/feedback/${encodeURIComponent(item.id)}`, 'DELETE', [delBtn]));
          actions.appendChild(delBtn);
          card.appendChild(actions);
          fbList.appendChild(card);
        });
      }
    }
  }

  function renderAdminComments() {
    const d = t();
    const list = $('adm-list-comments');
    if (!list) return;
    list.innerHTML = '';

    document.querySelectorAll('[data-cmt-filter]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.cmtFilter === cmtFilter);
    });
    const searchEl = $('adm-cmt-search');
    if (searchEl) {
      searchEl.placeholder = d.cmtSearchPh;
      searchEl.hidden = cmtFilter === 'reports';
    }

    if (cmtFilter === 'reports') {
      if (!admState.reports.length) {
        list.appendChild(el('p', 'adm-empty', d.emptyReports));
        return;
      }
      admState.reports.forEach(r => {
        const card = el('article', 'adm-card');
        const head = el('div', 'adm-card-head');
        const left = el('div');
        left.appendChild(el('h3', 'adm-card-title', r.name || 'Miembro'));
        left.appendChild(el('p', 'adm-card-meta', [r.verse_id, fmtDate(r.created_at)].filter(Boolean).join(' · ')));
        const chips = el('div', 'adm-chips');
        if (r.reason) chips.appendChild(el('span', 'adm-chip is-warn', `${d.reasonLbl} ${r.reason}`));
        head.append(left, chips);
        card.appendChild(head);
        card.appendChild(el('p', 'adm-body-text', r.body || ''));

        const actions = el('div', 'adm-actions');
        const hideBtn = el('button', 'adm-btn-reject', d.hideComment); hideBtn.type = 'button';
        const dismissBtn = el('button', 'adm-btn-neutral', d.dismissReport); dismissBtn.type = 'button';
        hideBtn.addEventListener('click', () => runAdminMutation(`/mod/comments/${encodeURIComponent(r.comment_id)}/hide`, 'POST', [hideBtn, dismissBtn]));
        dismissBtn.addEventListener('click', () => runAdminMutation(`/mod/reports/${encodeURIComponent(r.id)}/dismiss`, 'POST', [hideBtn, dismissBtn]));
        actions.append(hideBtn, dismissBtn);
        card.appendChild(actions);
        list.appendChild(card);
      });
      return;
    }

    if (!admState.comments.length) {
      list.appendChild(el('p', 'adm-empty', d.emptyComments));
      return;
    }
    admState.comments.forEach(c => {
      const card = el('article', 'adm-card');
      const head = el('div', 'adm-card-head');
      const left = el('div');
      left.appendChild(el('h3', 'adm-card-title', c.authorName || 'Miembro'));
      left.appendChild(el('p', 'adm-card-meta', [c.verseId, c.authorEmail, fmtDate(c.createdAt)].filter(Boolean).join(' · ')));
      const chips = el('div', 'adm-chips');
      if (c.reportsCount > 0) chips.appendChild(el('span', 'adm-chip is-warn', `${c.reportsCount} rep.`));
      if (c.hiddenAt) chips.appendChild(el('span', 'adm-chip', d.cmtFilterHidden));
      head.append(left, chips);
      card.appendChild(head);
      card.appendChild(el('p', 'adm-body-text', c.body || ''));

      const actions = el('div', 'adm-actions');
      const modBtn = el('button', c.hiddenAt ? 'adm-btn-approve' : 'adm-btn-reject', c.hiddenAt ? d.restoreComment : d.hideComment);
      modBtn.type = 'button';
      modBtn.addEventListener('click', () => runAdminMutation(
        `/mod/comments/${encodeURIComponent(c.id)}/${c.hiddenAt ? 'restore' : 'hide'}`,
        'POST',
        [modBtn],
        () => loadAdminComments(),
      ));
      actions.appendChild(modBtn);

      if (c.userId && c.userId !== window.EBPAuth.getUser()?.id) {
        const suspBtn = el('button', 'adm-btn-neutral', c.authorSuspended ? d.restoreUser : d.suspendUser);
        suspBtn.type = 'button';
        suspBtn.addEventListener('click', () => runAdminMutation(
          `/mod/users/${encodeURIComponent(c.userId)}/${c.authorSuspended ? 'restore' : 'suspend'}`,
          'POST',
          [suspBtn],
          () => loadAdminComments(),
        ));
        actions.appendChild(suspBtn);
      }
      card.appendChild(actions);
      list.appendChild(card);
    });
  }

  // ── Localization + Top-Level Render ─────────────────────────────────────
  function applyCopy() {
    const d = t();
    const signedIn = Boolean(window.EBPAuth?.isSignedIn?.());
    document.title = signedIn ? d.accountPageTitle : d.pageTitle;
    document.querySelectorAll('[data-auth-i18n]').forEach(node => {
      const key = node.getAttribute('data-auth-i18n');
      if (key && typeof d[key] === 'string') node.textContent = d[key];
    });
    syncGuestFormUI();
    if (signedIn) renderMemberWorkspace();
  }

  function renderAll() {
    const signedIn = Boolean(window.EBPAuth?.isSignedIn?.());
    $('auth-guest-view').hidden = signedIn;
    $('auth-member-view').hidden = !signedIn;
    if (!signedIn) admLoadedOnce = false;
    applyCopy();
  }

  // ── Event Binding ───────────────────────────────────────────────────────
  function init() {
    // Inline pill toggle (Sign In <-> Create Account / Reset -> Sign In)
    $('auth-mode-switch')?.addEventListener('click', () => {
      authMode = authMode === 'login' ? 'register' : 'login';
      showAlert($('auth-alert'), '');
      syncGuestFormUI();
    });

    $('auth-forgot-trigger')?.addEventListener('click', () => {
      authMode = 'forgot';
      showAlert($('auth-alert'), '');
      syncGuestFormUI();
      $('auth-email')?.focus();
    });

    $('apple-signin-btn')?.addEventListener('click', () => {
      void startAppleSignIn();
    });

    // Show/hide password
    $('auth-pass-toggle')?.addEventListener('click', () => {
      const inp = $('auth-password');
      const btn = $('auth-pass-toggle');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(show));
      btn.setAttribute('aria-label', show ? t().hidePass : t().showPass);
      btn.querySelector('.ico-eye').hidden = show;
      btn.querySelector('.ico-eye-off').hidden = !show;
    });

    // Form submit
    $('auth-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      if (!window.EBPAuth) return;
      const d = t();
      const email = ($('auth-email').value || '').trim().toLowerCase();
      const password = $('auth-password').value || '';
      const name = ($('auth-name').value || '').trim();
      const submitBtn = $('auth-submit');

      if ($('auth-website')?.value) return;
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showAlert($('auth-alert'), d.errInvalidEmail, 'warn');
        $('auth-email').focus();
        return;
      }

      if (authMode === 'forgot') {
        submitBtn.disabled = true;
        submitBtn.textContent = d.sendingBtn;
        const res = await window.EBPAuth.requestPasswordReset(email);
        submitBtn.disabled = false;
        submitBtn.textContent = d.forgotBtn;
        if (res.status === 429) showAlert($('auth-alert'), d.errRateLimit, 'warn');
        else if (!res.ok) showAlert($('auth-alert'), d.errNetwork, 'warn');
        else showAlert($('auth-alert'), d.forgotSent, 'success');
        return;
      }

      if (authMode === 'register' && name.length < 2) {
        showAlert($('auth-alert'), d.errInvalidName, 'warn');
        $('auth-name').focus();
        return;
      }
      if (!password) {
        showAlert($('auth-alert'), d.errMissingFields, 'warn');
        $('auth-password').focus();
        return;
      }
      if (authMode === 'register' && (password.length < 8 || password.length > 128)) {
        showAlert($('auth-alert'), d.errWeakPass, 'warn');
        $('auth-password').focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = authMode === 'register' ? d.registeringBtn : d.signingInBtn;
      showAlert($('auth-alert'), '');

      const res = authMode === 'register'
        ? await window.EBPAuth.registerEmail({ name, email, password })
        : await window.EBPAuth.loginEmail({ email, password });

      submitBtn.disabled = false;
      submitBtn.textContent = authMode === 'register' ? d.registerBtn : d.signInBtn;

      if (!res.ok) {
        showAlert($('auth-alert'), mapAuthError(res), 'warn');
        return;
      }
      $('auth-password').value = '';
      finishSignInRedirect(res.user);
    });

    // Member actions
    $('ws-sync-now')?.addEventListener('click', async () => {
      const btn = $('ws-sync-now');
      btn.disabled = true;
      const res = await window.EBPAuth.refreshSync(true);
      btn.disabled = false;
      showAlert($('ws-status'), res.ok ? t().syncDone : t().syncErr, res.ok ? 'success' : 'warn');
      renderMemberWorkspace();
    });

    $('ws-resend-verify')?.addEventListener('click', async () => {
      const btn = $('ws-resend-verify');
      btn.disabled = true;
      const res = await window.EBPAuth.resendVerification();
      btn.disabled = false;
      showAlert($('ws-status'), res.ok ? t().verifySent : t().verifyFailed, res.ok ? 'success' : 'warn');
    });

    $('ws-signout')?.addEventListener('click', async () => {
      await window.EBPAuth.signOut();
      showAlert($('ws-status'), '');
      showAlert($('auth-alert'), '');
      renderAll();
    });

    // Workspace tabs (Member | Admin)
    $('ws-tab-member')?.addEventListener('click', () => {
      wsTab = 'member';
      if (location.hash === '#admin') history.replaceState(null, '', '/login');
      renderMemberWorkspace();
    });
    $('ws-tab-admin')?.addEventListener('click', () => {
      if (!window.EBPAuth?.isAdmin?.()) return;
      wsTab = 'admin';
      history.replaceState(null, '', '/login#admin');
      renderMemberWorkspace();
    });

    // Admin tabs & filters
    $('adm-refresh-all')?.addEventListener('click', () => void loadAllAdminData());
    document.querySelectorAll('[data-adm-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        admTab = btn.dataset.admTab;
        renderAdminPanel();
        if (admTab === 'comments' && cmtFilter !== 'reports' && !admState.comments.length) {
          void loadAdminComments();
        }
      });
    });

    document.querySelectorAll('[data-cmt-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        cmtFilter = btn.dataset.cmtFilter;
        void loadAdminComments();
      });
    });

    let cmtDebounce = 0;
    $('adm-cmt-search')?.addEventListener('input', e => {
      cmtQuery = e.target.value || '';
      clearTimeout(cmtDebounce);
      cmtDebounce = window.setTimeout(() => void loadAdminComments(), 280);
    });

    // Sync listeners
    window.addEventListener('ebp:authchange', () => renderAll());
    window.addEventListener('ebp:sync-updated', () => {
      if (window.EBPAuth?.isSignedIn?.()) renderMemberWorkspace();
    });
    window.addEventListener('ebp:langchange', () => {
      applyCopy();
      renderGoogleButton();
    });
    window.addEventListener('hashchange', () => {
      if (location.hash === '#admin' && window.EBPAuth?.isAdmin?.()) {
        wsTab = 'admin';
        renderMemberWorkspace();
      }
    });

    // Re-render Google button if theme or viewport width changes
    new MutationObserver(() => {
      if (!window.EBPAuth?.isSignedIn?.()) renderGoogleButton();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    let gsiResizeTimer = 0;
    const scheduleGsiResize = () => {
      if (window.EBPAuth?.isSignedIn?.() || authMode === 'forgot') return;
      clearTimeout(gsiResizeTimer);
      gsiResizeTimer = window.setTimeout(() => {
        const nextW = computeGsiButtonWidth();
        if (Math.abs(nextW - lastGsiWidth) >= 2) renderGoogleButton();
      }, 110);
    };
    window.addEventListener('resize', scheduleGsiResize, { passive: true });
    if (typeof ResizeObserver === 'function' && $('auth-guest-view')) {
      new ResizeObserver(scheduleGsiResize).observe($('auth-guest-view'));
    }

    // Wait briefly for Google GIS script if still loading
    let gsiTries = 0;
    const pollGsi = () => {
      if (window.google?.accounts?.id) {
        renderGoogleButton();
      } else if (++gsiTries < 20) {
        setTimeout(pollGsi, 250);
      }
    };
    pollGsi();

    renderAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
