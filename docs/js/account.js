'use strict';
(() => {
  // Run in the head, before CSS or any other resources. Never persist token data.
  let fragment = window.location.hash.slice(1);
  let query = window.location.search;
  const hadFragment = fragment.length > 0;
  let adminRequested = false;
  let cleaned = false;
  try {
    const initialSearch = new URLSearchParams(query);
    adminRequested = !hadFragment && initialSearch.get('admin') === '1';
    if (adminRequested && !initialSearch.get('env')) {
      window.location.replace('/login#admin');
      return;
    }
    window.history.replaceState(null, '', adminRequested ? `${window.location.pathname}?admin=1` : window.location.pathname);
    cleaned = true;
  } catch {
    // Fail closed if this browser cannot remove the sensitive URL.
  }

  const endpoints = Object.freeze({
    production: 'https://ebp-himnario-sync.himnario.workers.dev',
    security: 'https://ebp-himnario-sync-security.himnario.workers.dev',
  });
  let token = null;
  let action = null;
  let language = 'es';
  let environment = 'production';
  let validLink = false;
  try {
    const params = new URLSearchParams(fragment);
    const search = new URLSearchParams(query);
    const languages = params.getAll('lang');
    if (languages.length === 1 && /^(es|en)$/.test(languages[0])) language = languages[0];
    else {
      const savedLang = localStorage.getItem('ebp_web_lang') || localStorage.getItem('ebp-lang');
      if (savedLang === 'en' || savedLang === 'es') language = savedLang;
    }
    const queryEnvs = search.getAll('env');
    const fragmentEnvs = params.getAll('env');
    const envValues = [...queryEnvs, ...fragmentEnvs];
    const validEnvironment = queryEnvs.length <= 1 && fragmentEnvs.length <= 1
      && envValues.every(value => Object.hasOwn(endpoints, value))
      && new Set(envValues).size <= 1;
    if (validEnvironment && envValues.length) {
      environment = envValues[0];
      if (cleaned) {
        const nextQuery = adminRequested ? `?admin=1&env=${environment}` : `?env=${environment}`;
        window.history.replaceState(null, '', `${window.location.pathname}${nextQuery}`);
      }
    }
    const keys = [...params.keys()];
    validLink = cleaned && validEnvironment && fragment.length <= 256
      && keys.length === (fragmentEnvs.length ? 4 : 3)
      && new Set(keys).size === keys.length
      && keys.every(key => ['action', 'token', 'lang', 'env'].includes(key))
      && /^(verify|reset)$/.test(params.get('action'))
      && /^[a-f0-9]{64}$/i.test(params.get('token'))
      && /^(es|en)$/.test(params.get('lang'));
    if (validLink) {
      token = params.get('token');
      action = params.get('action');
      adminRequested = false;
    }
  } catch {
    validLink = false;
    token = null;
    action = null;
  }
  fragment = '';
  query = '';

  const messages = {
    es: {
      skip: 'Ir al contenido', brand: 'HIMNARIO DIGITAL',
      securityEnvironment: 'Entorno de pruebas de seguridad',
      accountTitle: 'Tu cuenta', verifyTitle: 'Confirma tu correo', resetTitle: 'Restablece tu contraseña',
      accountLead: 'Gestiona tu cuenta desde la aplicación Himnario El Buen Pastor o abre el enlace que recibiste por correo.',
      verifyLead: 'Confirma que quieres verificar tu dirección de correo para tu cuenta del Himnario.',
      resetLead: 'Elige una nueva contraseña para tu cuenta del Himnario.',
      directVisit: 'Cuando solicites verificar tu correo o restablecer tu contraseña en la app, abre el enlace de ese mensaje para completar el proceso aquí.',
      invalid: 'El enlace no es válido o está incompleto. Solicita uno nuevo desde la aplicación.',
      readyVerify: 'Cuando estés listo, pulsa «Confirmar correo» para continuar.',
      readyReset: 'Escribe y confirma tu nueva contraseña. Solo se cambiará cuando pulses «Guardar contraseña».',
      busy: 'Procesando tu solicitud…',
      verifySuccess: 'Tu correo ha sido confirmado. Puedes volver a la aplicación.',
      resetSuccess: 'Tu contraseña se ha actualizado. Vuelve a la aplicación e inicia sesión con la nueva contraseña.',
      expired: 'El enlace ha vencido, ya se usó o no es válido. Solicita uno nuevo desde la aplicación.',
      unavailable: 'No pudimos completar la solicitud. El servicio puede no estar disponible. Inténtalo de nuevo o solicita un nuevo enlace desde la aplicación.',
      timeout: 'La solicitud tardó demasiado. No podemos confirmar si se completó. Puedes intentarlo de nuevo; si el enlace ya no es válido, vuelve a la aplicación o solicita uno nuevo.',
      passwordLength: 'La nueva contraseña debe tener entre 8 y 128 caracteres.',
      passwordMismatch: 'Las contraseñas no coinciden. Revisa la confirmación.',
      formLegend: 'Confirmar la acción de tu cuenta', newPassword: 'Nueva contraseña',
      confirmPassword: 'Confirmar nueva contraseña',
      passwordHelp: 'Usa entre 8 y 128 caracteres. Elige una contraseña que no uses en otros servicios.',
      showPasswords: 'Mostrar contraseñas', hidePasswords: 'Ocultar contraseñas',
      confirmEmail: 'Confirmar correo', savePassword: 'Guardar contraseña',
      privacy: 'Nada se confirma al abrir este enlace. La acción solo se envía cuando pulsas el botón.',
      returnApp: 'Abrir en la aplicación', downloadApp: 'Descargar la aplicación',
      home: '← Volver al inicio del sitio', supportLink: 'Soporte',
      privacyLink: 'Política de privacidad', termsLink: 'Términos',
      lightTheme: 'Activar modo claro', darkTheme: 'Activar modo oscuro',
      adminLink: 'Administración',
      adminEyebrow: 'DIRECTORIO DE IGLESIAS · REVISIÓN',
      adminTitle: 'Moderación de iglesias',
      adminLead: 'Inicia sesión con tu cuenta de administración para revisar solicitudes de actualización y nuevas iglesias pendientes.',
      adminLoginLegend: 'Acceso de administración',
      adminEmail: 'Correo de cuenta',
      adminPassword: 'Contraseña',
      adminSignIn: 'Iniciar sesión',
      adminSigningIn: 'Verificando acceso…',
      adminRefresh: 'Actualizar',
      adminSignOut: 'Cerrar sesión',
      adminSessionNote: 'Tu sesión se mantiene solo en memoria en esta pestaña y se borra automáticamente al salir.',
      adminTabUpdates: 'Actualizaciones',
      adminTabNew: 'Nuevas iglesias',
      adminNotAdmin: 'Esta sección está reservada para cuentas de administración.',
      adminBadCreds: 'Correo o contraseña incorrectos. Inténtalo de nuevo.',
      adminLoadErr: 'No se pudo cargar la cola de revisión. Intenta actualizar.',
      adminEmptyUpdates: 'No hay solicitudes de actualización pendientes.',
      adminEmptyNew: 'No hay nuevas iglesias pendientes de verificación.',
      adminApproveUpdate: 'Aprobar y publicar',
      adminRejectUpdate: 'Rechazar y eliminar fotos',
      adminApproveChurch: 'Aprobar iglesia',
      adminRejectChurch: 'Rechazar y eliminar fotos',
      adminApprovedOk: 'Cambios aprobados y publicados en el directorio.',
      adminRejectedOk: 'Solicitud rechazada y fotos temporales eliminadas.',
      adminField: 'Campo',
      adminCurrent: 'Actual',
      adminProposed: 'Propuesto',
      adminCurrentPhotos: 'Fotos actuales',
      adminProposedPhotos: 'Fotos propuestas',
      adminPhotosKeep: 'Sin cambios en fotos',
      adminPhotosAdd: 'Agregar a fotos existentes',
      adminPhotosReplace: 'Reemplazar fotos existentes',
      adminSubmittedBy: 'Enviado por',
      adminNoteLabel: 'Nota:',
      adminFields: {
        name: 'Nombre', pastorName: 'Encargado / Siervo', address: 'Dirección',
        city: 'Ciudad', state: 'Estado', postalCode: 'Código postal',
        country: 'País', serviceTimes: 'Horarios de culto', coords: 'Coordenadas',
      },
      adminTypes: {
        hours: 'Horarios', pastor: 'Encargado', address: 'Dirección', photos: 'Fotos', other: 'Otro',
      },
    },
    en: {
      skip: 'Skip to content', brand: 'DIGITAL HYMNAL',
      securityEnvironment: 'Security test environment',
      accountTitle: 'Your account', verifyTitle: 'Confirm your email', resetTitle: 'Reset your password',
      accountLead: 'Manage your account from the Himnario El Buen Pastor app, or open the verification link sent to your email.',
      verifyLead: 'Confirm that you want to verify your email address for your Hymnal account.',
      resetLead: 'Choose a new password for your Hymnal account.',
      directVisit: 'When you request email verification or a password reset in the app, open the link from that email to complete it here.',
      invalid: 'This link is invalid or incomplete. Request a new one from the app.',
      readyVerify: 'When you are ready, press “Confirm email” to continue.',
      readyReset: 'Enter and confirm your new password. It will only change when you press “Save password”.',
      busy: 'Processing your request…',
      verifySuccess: 'Your email has been confirmed. You can return to the app.',
      resetSuccess: 'Your password has been updated. Return to the app and sign in with your new password.',
      expired: 'This link has expired, has already been used, or is invalid. Request a new one from the app.',
      unavailable: 'We could not complete your request. The service may be unavailable. Try again or request a new link from the app.',
      timeout: 'The request took too long. We cannot confirm whether it completed. You can try again; if the link is no longer valid, return to the app or request a new one.',
      passwordLength: 'Your new password must contain between 8 and 128 characters.',
      passwordMismatch: 'The passwords do not match. Check the confirmation.',
      formLegend: 'Confirm your account action', newPassword: 'New password',
      confirmPassword: 'Confirm new password',
      passwordHelp: 'Use between 8 and 128 characters. Choose a password you do not use for other services.',
      showPasswords: 'Show passwords', hidePasswords: 'Hide passwords',
      confirmEmail: 'Confirm email', savePassword: 'Save password',
      privacy: 'Opening this link does not confirm anything. The action is only sent when you press the button.',
      returnApp: 'Open in the app', downloadApp: 'Download the app',
      home: '← Return to website home', supportLink: 'Support',
      privacyLink: 'Privacy policy', termsLink: 'Terms',
      lightTheme: 'Switch to light mode', darkTheme: 'Switch to dark mode',
      adminLink: 'Admin',
      adminEyebrow: 'CHURCH DIRECTORY · REVIEW QUEUE',
      adminTitle: 'Church moderation',
      adminLead: 'Sign in with your administrator account to review suggested live church updates and pending new church submissions.',
      adminLoginLegend: 'Administrator sign in',
      adminEmail: 'Account email',
      adminPassword: 'Password',
      adminSignIn: 'Sign in',
      adminSigningIn: 'Verifying access…',
      adminRefresh: 'Refresh',
      adminSignOut: 'Sign out',
      adminSessionNote: 'Your session is kept in memory for this tab only and cleared automatically when you leave.',
      adminTabUpdates: 'Updates',
      adminTabNew: 'New churches',
      adminNotAdmin: 'This section is restricted to administrator accounts.',
      adminBadCreds: 'Incorrect email or password. Please try again.',
      adminLoadErr: 'Could not load the moderation queue. Try refreshing.',
      adminEmptyUpdates: 'No pending update requests right now.',
      adminEmptyNew: 'No pending new church submissions right now.',
      adminApproveUpdate: 'Approve & publish',
      adminRejectUpdate: 'Reject & delete photos',
      adminApproveChurch: 'Approve church',
      adminRejectChurch: 'Reject & delete photos',
      adminApprovedOk: 'Changes approved and published to the live directory.',
      adminRejectedOk: 'Request rejected and pending photos deleted.',
      adminField: 'Field',
      adminCurrent: 'Current',
      adminProposed: 'Proposed',
      adminCurrentPhotos: 'Current photos',
      adminProposedPhotos: 'Proposed photos',
      adminPhotosKeep: 'Keep current photos',
      adminPhotosAdd: 'Add to existing photos',
      adminPhotosReplace: 'Replace existing photos',
      adminSubmittedBy: 'Submitted by',
      adminNoteLabel: 'Note:',
      adminFields: {
        name: 'Name', pastorName: 'Pastor / Servant', address: 'Address',
        city: 'City', state: 'State', postalCode: 'ZIP / Postal',
        country: 'Country', serviceTimes: 'Service times', coords: 'Coordinates',
      },
      adminTypes: {
        hours: 'Hours', pastor: 'Leader', address: 'Address', photos: 'Photos', other: 'Other',
      },
    },
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function initialize() {
    const get = id => document.getElementById(id);
    const mainEl = get('account-content');
    const accountPanel = get('account-panel');
    const adminPanel = get('admin-panel');
    const adminFooterLink = get('admin-footer-link');

    const form = get('account-form');
    const fields = get('account-fields');
    const password = get('new-password');
    const confirmation = get('confirm-password');
    const submit = get('account-submit');
    const status = get('account-status');
    const badge = get('account-badge');
    const visibility = get('password-visibility');
    const theme = get('account-theme');
    const downloadLink = get('account-download-link');

    // Admin controls (in-memory bearer token ONLY; never persisted)
    const adminLoginForm = get('admin-login-form');
    const adminLoginFields = get('admin-login-fields');
    const adminEmailInput = get('admin-email');
    const adminPassInput = get('admin-password');
    const adminLoginSubmit = get('admin-login-submit');
    const adminStatus = get('admin-status');
    const adminWorkspace = get('admin-workspace');
    const adminRefresh = get('admin-refresh');
    const adminSignout = get('admin-signout');
    const tabUpdates = get('admin-tab-updates');
    const tabNew = get('admin-tab-new');
    const countUpdates = get('admin-count-updates');
    const countNew = get('admin-count-new');
    const listUpdates = get('admin-list-updates');
    const listNew = get('admin-list-new');

    let statusKey = validLink
      ? (action === 'verify' ? 'readyVerify' : 'readyReset')
      : (hadFragment ? 'invalid' : 'directVisit');
    let busy = false;
    let succeeded = false;
    let visible = false;
    let controller = null;
    let disposed = false;

    let adminToken = null;
    let adminTab = 'updates';
    let cachedUpdates = [];
    let cachedChurches = [];
    let adminStatusMsg = '';
    let adminStatusKind = '';

    // Respect the visitor's existing theme preference without storing anything sensitive
    try {
      const pref = localStorage.getItem('ebp_theme_pref_v2');
      const isDark = pref === 'dark'
        || (pref === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches)
        || (!pref && (localStorage.getItem('ebp-theme') === 'dark' || localStorage.getItem('ebp-dark') === 'true'));
      if (isDark) document.body.classList.add('dark');
    } catch {}

    function setAdminStatus(msg, kind = '') {
      adminStatusMsg = msg || '';
      adminStatusKind = kind;
      if (!adminStatus) return;
      adminStatus.textContent = adminStatusMsg;
      adminStatus.hidden = !adminStatusMsg;
      adminStatus.classList.toggle('is-success', kind === 'success');
      adminStatus.classList.toggle('is-warn', kind === 'warn');
    }

    function renderPhotoStrip(urls, labelText) {
      if (!urls || !urls.length) return null;
      const wrap = el('div');
      wrap.appendChild(el('p', 'admin-card-meta', labelText));
      const grid = el('div', 'admin-photos-grid');
      urls.forEach((src, i) => {
        if (typeof src !== 'string' || !src.startsWith('https://audio.himnarioebp.com/')) return;
        const a = el('a', 'admin-photo-link');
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
      if (!grid.children.length) return null;
      wrap.appendChild(grid);
      return wrap;
    }

    function renderAdminLists() {
      const text = messages[language];
      const pendingUpdates = cachedUpdates.filter(u => u.status === 'pending');
      const pendingChurches = cachedChurches.filter(c => c.status === 'pending');
      if (countUpdates) countUpdates.textContent = String(pendingUpdates.length);
      if (countNew) countNew.textContent = String(pendingChurches.length);

      if (listUpdates) {
        listUpdates.innerHTML = '';
        if (!pendingUpdates.length) {
          listUpdates.appendChild(el('p', 'admin-empty', text.adminEmptyUpdates));
        } else {
          pendingUpdates.forEach(item => {
            const card = el('article', 'admin-card');
            const head = el('div', 'admin-card-head');
            const titleBlock = el('div');
            const cur = item.current || {};
            titleBlock.appendChild(el('h2', 'admin-card-title', cur.name || item.churchId));
            const subParts = [
              [cur.city, cur.state, cur.country].filter(Boolean).join(', '),
              item.createdAt ? new Date(item.createdAt).toLocaleString(language === 'en' ? 'en-US' : 'es-MX') : '',
            ].filter(Boolean);
            titleBlock.appendChild(el('p', 'admin-card-meta', subParts.join(' · ')));
            head.appendChild(titleBlock);

            const chips = el('div', 'admin-chips');
            (item.changeTypes || []).forEach(ct => {
              chips.appendChild(el('span', 'admin-chip', text.adminTypes[ct] || ct));
            });
            if (item.photosMode && item.photosMode !== 'keep') {
              const modeLbl = item.photosMode === 'replace' ? text.adminPhotosReplace : text.adminPhotosAdd;
              chips.appendChild(el('span', 'admin-chip', modeLbl));
            }
            head.appendChild(chips);
            card.appendChild(head);

            // Diff table
            const prop = item.proposed || {};
            const diffKeys = ['name', 'pastorName', 'address', 'city', 'state', 'postalCode', 'country', 'serviceTimes'];
            const diffRows = [];
            diffKeys.forEach(k => {
              if (Object.hasOwn(prop, k)) {
                diffRows.push([text.adminFields[k] || k, cur[k] || '—', prop[k] || '—']);
              }
            });
            if (Object.hasOwn(prop, 'lat') || Object.hasOwn(prop, 'lng')) {
              diffRows.push([
                text.adminFields.coords,
                Number.isFinite(cur.lat) ? `${cur.lat.toFixed(5)}, ${cur.lng.toFixed(5)}` : '—',
                `${Number(prop.lat ?? cur.lat).toFixed(5)}, ${Number(prop.lng ?? cur.lng).toFixed(5)}`,
              ]);
            }
            if (diffRows.length) {
              const tbl = el('table', 'admin-diff-table');
              const thead = document.createElement('thead');
              const hr = document.createElement('tr');
              hr.append(el('th', '', text.adminField), el('th', '', text.adminCurrent), el('th', '', text.adminProposed));
              thead.appendChild(hr);
              tbl.appendChild(thead);
              const tbody = document.createElement('tbody');
              diffRows.forEach(([lbl, oldV, newV]) => {
                const tr = document.createElement('tr');
                tr.append(el('td', '', lbl), el('td', 'admin-diff-old', oldV), el('td', 'admin-diff-new', newV));
                tbody.appendChild(tr);
              });
              tbl.appendChild(tbody);
              card.appendChild(tbl);
            }

            if (cur.photos?.length && item.proposedPhotos?.length) {
              const curStrip = renderPhotoStrip(cur.photos, text.adminCurrentPhotos);
              if (curStrip) card.appendChild(curStrip);
            }
            if (item.proposedPhotos?.length) {
              const modeSuffix = item.photosMode === 'replace' ? text.adminPhotosReplace : text.adminPhotosAdd;
              const propStrip = renderPhotoStrip(item.proposedPhotos, `${text.adminProposedPhotos} (${modeSuffix})`);
              if (propStrip) card.appendChild(propStrip);
            }

            if (item.reason) {
              card.appendChild(el('p', 'admin-note', `${text.adminNoteLabel} ${item.reason}`));
            }
            if (item.submitterName || item.submitterContact) {
              card.appendChild(el('p', 'admin-card-meta', `${text.adminSubmittedBy}: ${[item.submitterName, item.submitterContact].filter(Boolean).join(' · ')}`));
            }

            const actions = el('div', 'admin-card-actions');
            const approveBtn = el('button', 'admin-btn-approve', text.adminApproveUpdate);
            approveBtn.type = 'button';
            const rejectBtn = el('button', 'admin-btn-reject', text.adminRejectUpdate);
            rejectBtn.type = 'button';

            approveBtn.addEventListener('click', () => handleAdminAction(`/mod/church-updates/${encodeURIComponent(item.id)}/approve`, 'approve', [approveBtn, rejectBtn]));
            rejectBtn.addEventListener('click', () => handleAdminAction(`/mod/church-updates/${encodeURIComponent(item.id)}/reject`, 'reject', [approveBtn, rejectBtn]));
            actions.append(approveBtn, rejectBtn);
            card.appendChild(actions);
            listUpdates.appendChild(card);
          });
        }
      }

      if (listNew) {
        listNew.innerHTML = '';
        if (!pendingChurches.length) {
          listNew.appendChild(el('p', 'admin-empty', text.adminEmptyNew));
        } else {
          pendingChurches.forEach(c => {
            const card = el('article', 'admin-card');
            const head = el('div', 'admin-card-head');
            const titleBlock = el('div');
            titleBlock.appendChild(el('h2', 'admin-card-title', c.name));
            const addr = [c.address, c.city, c.state, c.postalCode, c.country].filter(Boolean).join(', ');
            titleBlock.appendChild(el('p', 'admin-card-meta', addr));
            head.appendChild(titleBlock);
            card.appendChild(head);

            const details = [
              c.pastorName ? `${text.adminFields.pastorName}: ${c.pastorName}` : null,
              c.serviceTimes ? `${text.adminFields.serviceTimes}: ${c.serviceTimes}` : null,
              c.contactInfo ? `${text.adminSubmittedBy}: ${c.contactInfo}` : null,
            ].filter(Boolean);
            if (details.length) {
              card.appendChild(el('p', 'admin-note', details.join('\n')));
            }

            if (Number.isFinite(c.lat) && Number.isFinite(c.lng)) {
              const mapLinks = el('div', 'admin-map-links');
              const am = el('a', '', 'Apple Maps ↗');
              am.href = `https://maps.apple.com/?ll=${c.lat},${c.lng}&q=${encodeURIComponent(c.name)}`;
              am.target = '_blank'; am.rel = 'noopener noreferrer';
              const gm = el('a', '', 'Google Maps ↗');
              gm.href = `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`;
              gm.target = '_blank'; gm.rel = 'noopener noreferrer';
              mapLinks.append(am, gm);
              card.appendChild(mapLinks);
            }

            const pStrip = renderPhotoStrip(c.photos, text.adminProposedPhotos);
            if (pStrip) card.appendChild(pStrip);

            const actions = el('div', 'admin-card-actions');
            const approveBtn = el('button', 'admin-btn-approve', text.adminApproveChurch);
            approveBtn.type = 'button';
            const rejectBtn = el('button', 'admin-btn-reject', text.adminRejectChurch);
            rejectBtn.type = 'button';

            approveBtn.addEventListener('click', () => handleAdminAction(`/mod/churches/${encodeURIComponent(c.id)}/approve`, 'approve', [approveBtn, rejectBtn]));
            rejectBtn.addEventListener('click', () => handleAdminAction(`/mod/churches/${encodeURIComponent(c.id)}/reject`, 'reject', [approveBtn, rejectBtn]));
            actions.append(approveBtn, rejectBtn);
            card.appendChild(actions);
            listNew.appendChild(card);
          });
        }
      }
    }

    async function loadAdminQueues() {
      if (!adminToken) return;
      const text = messages[language];
      try {
        const headers = { Authorization: `Bearer ${adminToken}`, Accept: 'application/json' };
        const [uRes, cRes] = await Promise.all([
          fetch(`${endpoints[environment]}/mod/church-updates`, { headers, credentials: 'omit', cache: 'no-store' }),
          fetch(`${endpoints[environment]}/mod/churches`, { headers, credentials: 'omit', cache: 'no-store' }),
        ]);
        if (uRes.status === 401 || uRes.status === 403 || cRes.status === 401 || cRes.status === 403) {
          adminToken = null;
          setAdminStatus(text.adminNotAdmin, 'warn');
          render();
          return;
        }
        const uData = uRes.ok ? await uRes.json().catch(() => ({})) : {};
        const cData = cRes.ok ? await cRes.json().catch(() => ({})) : {};
        cachedUpdates = Array.isArray(uData.updates) ? uData.updates : [];
        cachedChurches = Array.isArray(cData.churches) ? cData.churches : [];
        renderAdminLists();
      } catch {
        setAdminStatus(text.adminLoadErr, 'warn');
      }
    }

    async function handleAdminAction(endpointPath, kind, buttons) {
      if (!adminToken) return;
      const text = messages[language];
      buttons.forEach(b => { b.disabled = true; });
      try {
        const res = await fetch(`${endpoints[environment]}${endpointPath}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}`, Accept: 'application/json' },
          credentials: 'omit',
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('action_failed');
        setAdminStatus(kind === 'approve' ? text.adminApprovedOk : text.adminRejectedOk, 'success');
        await loadAdminQueues();
      } catch {
        setAdminStatus(text.adminLoadErr, 'warn');
        buttons.forEach(b => { b.disabled = false; });
      }
    }

    async function signOutAdmin() {
      const old = adminToken;
      adminToken = null;
      cachedUpdates = [];
      cachedChurches = [];
      setAdminStatus('');
      if (old) {
        fetch(`${endpoints[environment]}/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${old}` },
          credentials: 'omit',
        }).catch(() => {});
      }
      render();
    }

    function render() {
      const text = messages[language];
      document.documentElement.lang = language;
      get('account-language').value = language;
      document.querySelectorAll('[data-text]').forEach(element => {
        if (typeof text[element.dataset.text] === 'string') element.textContent = text[element.dataset.text];
      });

      const showAdmin = adminRequested && !token && !hadFragment;
      if (accountPanel) accountPanel.hidden = showAdmin;
      if (adminPanel) adminPanel.hidden = !showAdmin;
      if (adminFooterLink) adminFooterLink.hidden = showAdmin || !!token || hadFragment;
      if (mainEl) mainEl.classList.toggle('is-admin-wide', showAdmin && !!adminToken);

      if (showAdmin) {
        document.title = `${text.adminTitle} — Himnario El Buen Pastor`;
        const signedIn = !!adminToken;
        if (adminLoginForm) adminLoginForm.hidden = signedIn;
        if (adminWorkspace) adminWorkspace.hidden = !signedIn;
        if (adminRefresh) adminRefresh.hidden = !signedIn;
        if (adminSignout) adminSignout.hidden = !signedIn;
        if (tabUpdates) {
          tabUpdates.classList.toggle('is-active', adminTab === 'updates');
          tabUpdates.setAttribute('aria-selected', String(adminTab === 'updates'));
        }
        if (tabNew) {
          tabNew.classList.toggle('is-active', adminTab === 'new');
          tabNew.setAttribute('aria-selected', String(adminTab === 'new'));
        }
        if (listUpdates) listUpdates.hidden = adminTab !== 'updates';
        if (listNew) listNew.hidden = adminTab !== 'new';
        if (signedIn) renderAdminLists();
      } else {
        const titleKey = action === 'verify' ? 'verifyTitle' : action === 'reset' ? 'resetTitle' : 'accountTitle';
        const leadKey = action === 'verify' ? 'verifyLead' : action === 'reset' ? 'resetLead' : 'accountLead';
        get('account-title').textContent = text[titleKey];
        document.title = `${text[titleKey]} — Himnario El Buen Pastor`;
        get('account-lead').textContent = text[leadKey];
        get('account-environment').hidden = environment !== 'security';
        status.textContent = text[statusKey];

        const isWarn = ['invalid', 'expired', 'unavailable', 'timeout', 'passwordLength', 'passwordMismatch'].includes(statusKey);
        status.classList.toggle('is-success', succeeded);
        status.classList.toggle('is-warn', isWarn);
        if (badge) {
          badge.dataset.state = succeeded ? 'success' : isWarn ? 'warn' : action === 'verify' ? 'verify' : action === 'reset' ? 'reset' : 'info';
        }

        const showDirectCtas = !token && !succeeded && statusKey === 'directVisit';
        form.hidden = !token || succeeded;
        fields.disabled = busy || !token || succeeded;
        form.setAttribute('aria-busy', String(busy));
        get('password-fields').hidden = action !== 'reset';
        password.disabled = confirmation.disabled = action !== 'reset';
        submit.textContent = text[busy ? 'busy' : action === 'reset' ? 'savePassword' : 'confirmEmail'];
        visibility.textContent = text[visible ? 'hidePasswords' : 'showPasswords'];
        visibility.setAttribute('aria-pressed', String(visible));
        get('account-return').hidden = !(succeeded || showDirectCtas);
        if (downloadLink) downloadLink.hidden = !showDirectCtas;
        get('account-privacy').hidden = succeeded || !token;
      }

      const themeLabel = text[document.body.classList.contains('dark') ? 'lightTheme' : 'darkTheme'];
      theme.setAttribute('aria-label', themeLabel);
      theme.setAttribute('aria-pressed', String(document.body.classList.contains('dark')));
      theme.title = themeLabel;
    }

    function showStatus(key, focus = true) {
      statusKey = key;
      render();
      if (focus) status.focus();
    }

    function hidePasswords() {
      visible = false;
      password.type = confirmation.type = 'password';
    }

    function clearPasswords() {
      password.value = confirmation.value = '';
      if (adminPassInput) adminPassInput.value = '';
      hidePasswords();
    }

    visibility.addEventListener('click', () => {
      visible = !visible;
      password.type = confirmation.type = visible ? 'text' : 'password';
      render();
    });
    theme.addEventListener('click', () => {
      document.body.classList.toggle('dark');
      render();
    });
    get('account-language').addEventListener('change', event => {
      language = event.target.value === 'en' ? 'en' : 'es';
      try {
        localStorage.setItem('ebp_web_lang', language);
        localStorage.setItem('ebp-lang', language);
      } catch {}
      render();
    });
    [password, confirmation].forEach(input => input.addEventListener('input', () => {
      input.removeAttribute('aria-invalid');
      if (statusKey === 'passwordLength' || statusKey === 'passwordMismatch') showStatus('readyReset', false);
    }));

    tabUpdates?.addEventListener('click', () => { adminTab = 'updates'; render(); });
    tabNew?.addEventListener('click', () => { adminTab = 'new'; render(); });
    adminRefresh?.addEventListener('click', () => { setAdminStatus(''); loadAdminQueues(); });
    adminSignout?.addEventListener('click', signOutAdmin);

    adminLoginForm?.addEventListener('submit', async event => {
      event.preventDefault();
      const text = messages[language];
      const email = (adminEmailInput?.value || '').trim().toLowerCase();
      const pwd = adminPassInput?.value || '';
      if (!email || !pwd) {
        setAdminStatus(text.adminBadCreds, 'warn');
        return;
      }
      if (adminLoginFields) adminLoginFields.disabled = true;
      if (adminLoginSubmit) adminLoginSubmit.textContent = text.adminSigningIn;
      setAdminStatus('');
      try {
        const res = await fetch(`${endpoints[environment]}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ email, password: pwd }),
          credentials: 'omit',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.token) {
          setAdminStatus(text.adminBadCreds, 'warn');
          return;
        }
        if (data.user?.role !== 'admin') {
          fetch(`${endpoints[environment]}/auth/logout`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${data.token}` },
            credentials: 'omit',
          }).catch(() => {});
          setAdminStatus(text.adminNotAdmin, 'warn');
          return;
        }
        adminToken = data.token;
        if (adminPassInput) adminPassInput.value = '';
        render();
        await loadAdminQueues();
      } catch {
        setAdminStatus(text.adminLoadErr, 'warn');
      } finally {
        if (adminLoginFields) adminLoginFields.disabled = false;
        if (adminLoginSubmit) adminLoginSubmit.textContent = messages[language].adminSignIn;
      }
    });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (busy || !token || succeeded || disposed) return;
      password.removeAttribute('aria-invalid');
      confirmation.removeAttribute('aria-invalid');
      if (action === 'reset') {
        if (password.value.length < 8 || password.value.length > 128) {
          password.setAttribute('aria-invalid', 'true');
          showStatus('passwordLength', false);
          password.focus();
          return;
        }
        if (password.value !== confirmation.value) {
          confirmation.setAttribute('aria-invalid', 'true');
          showStatus('passwordMismatch', false);
          confirmation.focus();
          return;
        }
      }

      busy = true;
      hidePasswords();
      showStatus('busy', false);
      controller = new AbortController();
      let timedOut = false;
      const timeout = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 15000);
      let outcome = 'unavailable';
      try {
        const response = await fetch(`${endpoints[environment]}/auth/${action === 'verify' ? 'verification' : 'recovery'}/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(action === 'verify' ? { token } : { token, newPassword: password.value }),
          credentials: 'omit',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          redirect: 'error',
          signal: controller.signal,
        });
        const data = response.status === 204 ? null : await response.json().catch(() => null);
        if (timedOut) {
          outcome = 'timeout';
        } else if (response.ok && (response.status === 204 || data?.ok === true)) {
          succeeded = true;
          token = null;
          outcome = action === 'verify' ? 'verifySuccess' : 'resetSuccess';
        } else if (response.status === 410 || ([400, 401, 403, 404].includes(response.status)
          && ['invalid_token', 'expired_token', 'token_expired', 'token_invalid', 'token_used', 'invalid_or_expired_token'].includes(data?.error))) {
          token = null;
          outcome = 'expired';
        }
      } catch {
        outcome = timedOut ? 'timeout' : 'unavailable';
      } finally {
        window.clearTimeout(timeout);
        controller = null;
        busy = false;
        clearPasswords();
        if (!disposed) showStatus(outcome);
      }
    });

    // Do not retain credentials or a pending action in the back-forward cache.
    window.addEventListener('pagehide', () => {
      disposed = true;
      token = null;
      adminToken = null;
      if (controller) controller.abort();
      clearPasswords();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) {
        disposed = false;
        busy = false;
        if (!succeeded && !adminRequested) showStatus(hadFragment ? 'invalid' : 'directVisit', false);
        else render();
      }
    });
    render();
  }

  document.addEventListener('DOMContentLoaded', initialize, { once: true });
})();
