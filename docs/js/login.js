/* =========================================================================
   EBP Login, Member Profile & Admin Command Center (/login)
   - Guest Card: Google GIS + Sign in with Apple JS + Email/Password + ?next
   - Member Account: Full mobile app parity (Ministry, Choir, Church, Location,
     Privacy/Notifications editor, Friends, Notifications, Favorites & Lists)
   - Admin Console (strictly role === 'admin', sessionStorage-only):
     8 sections (Overview, Accounts & Logins, Updates, Churches, Choirs,
     Comments & Reports, Web Feedback, Hymn Reactions) with deep-link hashes.
   ========================================================================= */
(() => {
  'use strict';

  const MINISTRIES = {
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
    hermano: ['Hermano en Cristo', 'Brother in Christ'],
    hermana: ['Hermana en Cristo', 'Sister in Christ'],
  };

  const CHOIRS_BUILTIN = {
    esmirna: ['Coro Esmirna', 'Esmirna Choir'],
    maranatha: ['Coro Maranatha', 'Maranatha Choir'],
    filadelfia: ['Coro Filadelfia', 'Filadelfia Choir'],
    otro: ['Otro coro', 'Other choir'],
  };

  const VALID_ADMIN_TABS = [
    'overview', 'accounts', 'updates', 'churches', 'choirs', 'comments', 'feedback', 'reactions',
  ];

  const COPY = {
    es: {
      pageTitle: 'Iniciar sesión — Himnario El Buen Pastor',
      accountPageTitle: 'Mi cuenta — Himnario El Buen Pastor',
      eyebrow: 'HIMNARIO EL BUEN PASTOR',
      signInTitle: 'Iniciar sesión',
      signInLead: 'Sincroniza tus favoritos y listas.',
      registerTitle: 'Crear cuenta',
      registerLead: 'Guarda tus favoritos en la nube.',
      forgotTitle: 'Restablecer contraseña',
      forgotLead: 'Te enviaremos un enlace a tu correo.',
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
      supportPrefix: '¿Necesitas ayuda?',
      supportCta: 'Contáctanos',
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
      syncDone: 'Favoritos, listas y perfil sincronizados correctamente.',
      syncErr: 'No se pudo sincronizar ahora mismo. Intenta de nuevo.',
      profileSaved: 'Tu perfil se actualizó y sincronizó con la app.',
      profileSaveErr: 'No pudimos guardar los cambios de tu perfil.',
      ugcAcceptedOk: 'Normas de comunidad aceptadas. Ya puedes participar en Comunidad y Testimonios.',
      adminBadge: 'Admin',
      verifiedPill: 'Correo verificado',
      unverifiedPill: 'Sin verificar',
      resendVerify: 'Reenviar verificación',
      syncNow: 'Sincronizar',
      signOut: 'Cerrar sesión',
      wsMyAccount: 'Mi cuenta',
      wsAdmin: 'Administración',
      statFavorites: 'Favoritos',
      statLists: 'Listas',
      statFriends: 'Amistades',
      statNotifs: 'Notificaciones',
      openFavorites: 'Ver favoritos →',
      openLists: 'Ver listas →',
      viewCommunity: 'Ver comunidad →',
      pendingReqBadge: n => `+${n} pendiente${n === 1 ? '' : 's'}`,
      viewNotifs: 'Ver actividad →',
      churchProfileEyebrow: 'COMUNIDAD E IGLESIA',
      churchProfileTitle: 'Tu perfil en la app',
      editProfile: 'Editar perfil',
      cancelBtn: 'Cancelar',
      saveProfile: 'Guardar cambios',
      savingProfile: 'Guardando…',
      lblMinistry: 'Ministerio',
      lblChoir: 'Coro',
      lblChurch: 'Mi iglesia',
      lblLocation: 'Ubicación',
      lblUgc: 'Normas de comentarios',
      lblPrivacy: 'Privacidad y preferencias',
      notSet: 'No establecido',
      selectNone: 'Ninguno / No establecido',
      viewOnMap: 'Mapa ↗',
      ugcAcceptedLbl: 'Aceptadas',
      ugcPendingLbl: 'Pendiente de aceptar',
      acceptUgcBtn: 'Aceptar normas',
      swShowChurch: 'Mostrar iglesia y ubicación en mi perfil público',
      swShareFavs: 'Compartir mis favoritos con amistades',
      swShowFriends: 'Mostrar mi lista de amistades',
      swSuggestChurch: 'Sugerirme a miembros de mi misma iglesia',
      swDirVisible: 'Aparecer en el directorio de miembros',
      swNotifLikes: 'Avisos cuando dan me gusta a mis comentarios',
      swNotifReplies: 'Avisos cuando responden a mis comentarios',
      swNotifFriends: 'Avisos de solicitudes y amistades',
      chipPublicChurch: 'Iglesia pública',
      chipPrivateChurch: 'Iglesia privada',
      chipShareFavs: 'Favoritos a amigos',
      chipShowFriends: 'Lista de amigos visible',
      chipChurchSug: 'Sugerencias de iglesia',
      chipDirectory: 'Directorio activo',
      chipNotifsOn: 'Notificaciones activas',
      commActivityTitle: 'Actividad y amistades',
      emptyFriends: 'Aún no tienes amistades agregadas. Explora tu congregación en Iglesias para conectar con hermanos.',
      emptyNotifs: 'No tienes notificaciones recientes.',
      pendingIncomingNote: n => `Tienes ${n} solicitud${n === 1 ? '' : 'es'} de amistad pendiente${n === 1 ? '' : 's'}.`,
      secIncoming: 'Solicitudes recibidas',
      secOutgoing: 'Solicitudes enviadas',
      secFriends: 'Amistades',
      btnAccept: 'Aceptar',
      btnDecline: 'Rechazar',
      btnCancelReq: 'Cancelar',
      btnUnfriend: 'Quitar',
      confirmUnfriend: '¿Quitar?',
      confirmYes: 'Sí',
      confirmNo: 'No',
      browseChurchesCta: 'Ver hermanos en Iglesias →',
      friendErrVerify: 'Verifica tu correo electrónico para gestionar solicitudes de amistad.',
      friendErrRate: 'Has realizado demasiadas acciones. Intenta de nuevo más tarde.',
      friendErrGeneric: 'No se pudo completar la acción. Intenta de nuevo.',
      notifTypes: {
        comment_like: 'le gustó tu comentario',
        comment_reply: 'respondió a tu comentario',
        friend_request: 'te envió una solicitud de amistad',
        friend_accepted: 'aceptó tu solicitud de amistad',
        shared_playlist: 'compartió una lista contigo',
      },
      quickTitle: 'Tu himnario en todos tus dispositivos',
      quickDesc: 'Tus favoritos, listas, ministerio, coro y participación en Comunidad se sincronizan automáticamente con iOS y Android.',
      goHymns: 'Explorar himnario',
      goCommunity: 'Comunidad',
      goChurches: 'Iglesias',
      openApp: 'Abrir en la app',
      // Admin IA
      admEyebrow: 'PANEL DE ADMINISTRACIÓN',
      admSessionNote: 'Sesión protegida (se cierra al cerrar esta pestaña)',
      admUpdatedPrefix: '· Actualizado',
      admRefresh: 'Actualizar',
      admGrpGeneral: 'General',
      admGrpPeople: 'Personas y accesos',
      admGrpQueues: 'Moderación',
      admGrpContent: 'Contenido',
      admTabOverview: 'Resumen',
      admTabAccounts: 'Cuentas y accesos',
      admTabUpdates: 'Actualizaciones',
      admTabChurches: 'Iglesias',
      admTabChoirs: 'Coros',
      admTabComments: 'Comentarios',
      admTabFeedback: 'Buzón web',
      admTabReactions: 'Reacciones',
      admLoading: 'Cargando datos de administración…',
      admLoadErr: 'No se pudieron cargar los datos de administración.',
      admActionOk: 'Acción aplicada correctamente.',
      admActionErr: 'No se pudo completar la acción. Inténtalo de nuevo.',
      // Overview
      urgUpdates: 'Actualizaciones de iglesias',
      urgChurches: 'Nuevas iglesias pendientes',
      urgReports: 'Reportes de comentarios',
      urgObispo: 'Insignias de Obispo',
      urgChoirs: 'Coros por aprobar',
      urgFeedback: 'Mensajes en buzón web',
      kpiMembers: 'Cuentas totales',
      kpiActiveSessions: 'Sesiones activas',
      kpiActiveUsersSub: n => `${n} cuenta${n === 1 ? '' : 's'} conectada${n === 1 ? '' : 's'}`,
      kpiNew7d: 'Nuevas (7 días)',
      kpiVerified: 'Correos verificados',
      kpiSuspended: 'Suspendidas',
      kpiPush: 'Dispositivos Push',
      kpiApprovedChurches: 'Iglesias verificadas',
      kpiApprovedChoirs: 'Coros aprobados',
      kpiActiveComments: 'Comentarios activos',
      provTitle: 'Métodos de inicio de sesión',
      provApple: 'Apple',
      provGoogle: 'Google',
      provEmail: 'Correo / Contraseña',
      recentLoginsTitle: 'Accesos y cuentas recientes',
      viewAllAccounts: 'Ver todas →',
      // Accounts & Logins
      usrFilterRecent: 'Recientes',
      usrFilterActive: 'Sesiones activas',
      usrFilterAll: 'Todos A–Z',
      usrFilterObispo: 'Obispos pendientes',
      usrFilterSuspended: 'Suspendidos',
      usrSearchPh: 'Buscar nombre, correo, iglesia, ministerio o coro…',
      emptyAccounts: 'No se encontraron cuentas con este filtro.',
      activeSessBadge: n => n === 1 ? '1 sesión activa' : `${n} sesiones activas`,
      noSessBadge: 'Sin sesión activa',
      lblLastLogin: 'Último acceso',
      lblJoined: 'Registro',
      lblLastSync: 'Última sincr.',
      lblCommentsCnt: 'Comentarios',
      lblAuthVia: 'Acceso vía',
      provEmailChip: 'Correo',
      neverLbl: 'Sin registro',
      actVerifyEmail: 'Verificar correo',
      actVerifyObispo: 'Verificar Obispo',
      actRevokeObispo: 'Quitar insignia Obispo',
      actRevokeSessions: 'Cerrar sesiones',
      actClearAvatar: 'Quitar foto',
      confirmRevokeSessions: '¿Cerrar todas las sesiones activas de este usuario? Tendrá que volver a iniciar sesión.',
      confirmSuspend: '¿Suspender esta cuenta y ocultar sus comentarios?',
      // Churches & Choirs
      chFilterPending: 'Pendientes',
      chFilterApproved: 'Aprobadas',
      emptyUpdates: 'No hay solicitudes de actualización de iglesias pendientes.',
      emptyChurches: 'No hay iglesias en esta vista.',
      emptyChoirs: 'No hay coros registrados todavía.',
      choirPendingTag: 'Pendiente',
      choirApprovedTag: 'Aprobado',
      approveChoir: 'Aprobar coro',
      rejectChoir: 'Rechazar coro',
      // Comments & Feedback
      cmtFilterReports: 'Reportes abiertos',
      cmtFilterActive: 'Recientes',
      cmtFilterHidden: 'Ocultos',
      cmtSearchPh: 'Buscar comentario o miembro…',
      emptyReports: 'No hay reportes abiertos. ¡Todo está limpio!',
      emptyComments: 'No se encontraron comentarios con este filtro.',
      emptyFeedback: 'El buzón web está vacío.',
      emptyReactions: 'Aún no hay reacciones registradas en los himnos.',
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
      likesLbl: 'Me gusta',
      dislikesLbl: 'No me gusta',
      emailDelivered: 'Copia enviada a Gmail',
      emailNotSent: 'Solo respaldo D1',
      fields: {
        name: 'Nombre', pastorName: 'Encargado / Siervo', address: 'Dirección',
        city: 'Ciudad', state: 'Estado', postalCode: 'Código postal',
        country: 'País', serviceTimes: 'Horarios de culto', coords: 'Coordenadas',
        publicPhone: 'Teléfono público', publicWhatsapp: 'WhatsApp público',
        publicEmail: 'Correo público', publicWebsite: 'Sitio web / Redes',
      },
      changeTypes: {
        hours: 'Horarios', pastor: 'Encargado', address: 'Dirección', contact: 'Contacto', photos: 'Fotos', other: 'Otro',
      },
      fbCats: {
        lyrics_error: 'Error en letra', audio_error: 'Error en audio', missing_audio: 'Falta audio', submit_audio: 'Audio enviado',
        suggestion: 'Sugerencia', bug: 'Error técnico', projector: 'Proyector', other: 'Otro',
      },
      admSessionTrusted: 'Dispositivo de confianza (sesión activa por 90 días)',
      devTitle: 'Dispositivos de confianza (Admin)',
      devLead: 'Solo los dispositivos en esta lista mantienen tu sesión de administrador al cerrar la pestaña o reiniciar el navegador. En cualquier otra computadora la sesión se cierra automáticamente.',
      devTrustPlaceholder: 'Ej. Mi PC · Edge, Mi Laptop, Mi iPhone',
      devTrustBtn: 'Confiar en este dispositivo (90 días)',
      devTrusting: 'Guardando…',
      devMultiHint: 'Para agregar tu teléfono o laptop, abre himnarioebp.com/login en ese dispositivo y toca «Confiar en este dispositivo».',
      devCurrentBadge: 'Este dispositivo',
      devLastSeen: 'Último acceso',
      devExpires: 'Expira',
      devRename: 'Renombrar',
      devRevoke: 'Revocar',
      devRevokeOthers: 'Revocar los demás',
      devEmpty: 'Ningún dispositivo guardado aún. Tu sesión actual se cerrará al cerrar la pestaña.',
      devMaxReached: 'Alcanzaste el límite de 5 dispositivos de confianza. Revoca uno para agregar otro.',
      devRenamePrompt: 'Nuevo nombre para este dispositivo:',
      devRevokeConfirm: '¿Revocar este dispositivo? Su sesión de administrador se cerrará de inmediato.',
      devRevokeOthersConfirm: '¿Revocar todos los demás dispositivos de confianza y cerrar sus sesiones?',
      devTrustedToast: 'Dispositivo de confianza guardado por 90 días.',
      devRevokedToast: 'Dispositivo revocado y sesión cerrada.',
      devTypes: { desktop: 'PC', laptop: 'Laptop', phone: 'Teléfono', tablet: 'Tablet', other: 'Otro' },
      // Phase 1 Admin Facilitation
      trustBannerTitle: 'Mantén tu sesión de Admin activa en este navegador',
      trustBannerSub: 'Sin guardar este dispositivo, tu sesión se cierra automáticamente al cerrar la pestaña.',
      trustBannerBtn: 'Confiar (90 días)',
      trustBannerDismiss: 'Ocultar por ahora',
      viewCards: 'Tarjetas',
      viewTable: 'Tabla',
      colMember: 'Miembro',
      colAuth: 'Acceso',
      colStatus: 'Estado',
      colMinistry: 'Ministerio / Iglesia',
      colActions: 'Acciones',
      actViewComments: 'Ver comentarios',
      actViewProfile: 'Perfil ↗',
      cmtFilteredBy: name => `Filtrando comentarios de: ${name}`,
      chSearchPh: 'Buscar iglesia, ciudad, estado o encargado…',
      newChurchBtn: '+ Nueva iglesia',
      editBtn: 'Editar',
      editAndApprove: 'Editar y aprobar',
      editAndPublish: 'Editar y publicar',
      viewOnMapShort: 'Ver en mapa ↗',
      deleteChurchBtn: 'Eliminar iglesia',
      confirmDeleteChurch: '¿Eliminar permanentemente esta iglesia y sus fotos del directorio?',
      drawerCreateChurch: 'Nueva iglesia verificada',
      drawerEditChurch: 'Editar iglesia',
      drawerApproveChurch: 'Revisar y aprobar iglesia',
      drawerApproveUpdate: 'Editar y publicar actualización',
      drawerChurchSub: 'Los horarios se guardan automáticamente en el formato estándar de la app.',
      drawerSaveChurch: 'Guardar cambios',
      drawerCreateBtn: 'Crear y publicar',
      drawerSaving: 'Guardando…',
      drawerInvalidChurch: 'Completa nombre, dirección, ciudad, país y coordenadas válidas.',
      lblContactInfo: 'Información de contacto (opcional)',
      lblLat: 'Latitud',
      lblLng: 'Longitud',
      lblPhotosCurrent: 'Fotos actuales (toca × para quitar)',
      schedTitle: 'Horarios de culto',
      schedAddBtn: '+ Agregar horario',
      schedNotePh: 'Nota (ej. Jóvenes)',
      schedRawLabel: 'Texto de horario (avanzado)',
      schedEmptyHint: 'Agrega uno o más horarios de culto (opcional).',
      choirBuiltinTag: 'Oficial',
      choirRenameBtn: 'Renombrar',
      choirRepertoireBtn: 'Repertorio',
      choirDeleteBtn: 'Eliminar',
      confirmDeleteChoir: '¿Eliminar este coro y su repertorio? Los miembros con este coro quedarán sin coro asignado.',
      drawerEditChoir: 'Renombrar coro',
      drawerApproveChoir: 'Revisar y aprobar coro',
      lblChoirEs: 'Nombre en español',
      lblChoirEn: 'Nombre en inglés',
      drawerRepTitle: 'Repertorio del coro',
      lblRepTitle: 'Título del repertorio',
      lblRepNotes: 'Notas o indicaciones (opcional)',
      lblRepHymns: 'Himnos y estribillos (separados por coma o espacio)',
      repHymnsHint: 'Ejemplo: 1, 24, 364, E12 (máximo 100 alabanzas)',
      repInvalid: 'Escribe un título y al menos un número de himno válido (ej. 1, 364, E12).',
      fbFilterAll: 'Todos',
      fbFilterLyrics: 'Letras',
      fbFilterAudio: 'Audio',
      fbFilterSug: 'Sugerencias',
      fbFilterOther: 'Soporte / Otro',
      fbSearchPh: 'Buscar mensaje, himno o correo…',
      openHymnRef: id => `Abrir ${id} ↗`,
      reactSortDislikes: 'Más «No me gusta»',
      reactSortLikes: 'Más «Me gusta»',
      reactSortRecent: 'Recientes',
      reactSearchPh: 'Buscar por número o título de himno…',
      selectAllVisible: n => `Seleccionar los ${n} visibles`,
      bulkSelected: n => `${n} seleccionado${n === 1 ? '' : 's'}`,
      bulkHide: 'Ocultar',
      bulkRestore: 'Restaurar',
      bulkDismiss: 'Descartar',
      bulkArchive: 'Archivar',
      bulkClear: 'Deseleccionar',
      bulkConfirmArchive: n => `¿Archivar y eliminar ${n} mensaje${n === 1 ? '' : 's'} del buzón?`,
      bulkDone: n => `${n} elemento${n === 1 ? '' : 's'} actualizado${n === 1 ? '' : 's'}.`,
      undoBtn: 'Deshacer',
      undoneToast: 'Cambio deshecho.',
      toastHiddenCmt: 'Comentario oculto.',
      toastRestoredCmt: 'Comentario restaurado.',
      toastDismissedRep: 'Reporte descartado.',
      toastArchivedFb: 'Mensaje archivado.',
      toastApproved: 'Aprobado y publicado.',
      toastRejected: 'Rechazado correctamente.',
      toastSaved: 'Cambios guardados.',
      toastDeleted: 'Eliminado correctamente.',
      kbdTitle: 'Atajos de teclado (Admin)',
      kbdRows: [
        [['J', 'K'], 'Moverse por los elementos de la cola'],
        [['A'], 'Aprobar o restaurar el elemento enfocado'],
        [['R'], 'Rechazar, ocultar o archivar el enfocado'],
        [['E'], 'Abrir editor del elemento enfocado'],
        [['?'], 'Mostrar u ocultar esta ayuda'],
        [['Esc'], 'Limpiar selección o cerrar panel'],
      ],
    },
    en: {
      pageTitle: 'Sign in — Himnario El Buen Pastor',
      accountPageTitle: 'My account — Himnario El Buen Pastor',
      eyebrow: 'HIMNARIO EL BUEN PASTOR',
      signInTitle: 'Sign in',
      signInLead: 'Sync your favorites and playlists.',
      registerTitle: 'Create account',
      registerLead: 'Save your favorites in the cloud.',
      forgotTitle: 'Reset password',
      forgotLead: 'We’ll email you a reset link.',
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
      supportPrefix: 'Need help?',
      supportCta: 'Contact us',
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
      syncDone: 'Favorites, playlists, and profile synced successfully.',
      syncErr: 'Could not sync right now. Please try again.',
      profileSaved: 'Your profile was updated and synced with the app.',
      profileSaveErr: 'Could not save your profile changes right now.',
      ugcAcceptedOk: 'Community guidelines accepted. You can now post in Community & Testimonies.',
      adminBadge: 'Admin',
      verifiedPill: 'Verified email',
      unverifiedPill: 'Unverified',
      resendVerify: 'Resend verification',
      syncNow: 'Sync now',
      signOut: 'Sign out',
      wsMyAccount: 'My account',
      wsAdmin: 'Admin',
      statFavorites: 'Favorites',
      statLists: 'Playlists',
      statFriends: 'Friends',
      statNotifs: 'Notifications',
      openFavorites: 'Open favorites →',
      openLists: 'Open playlists →',
      viewCommunity: 'View community →',
      pendingReqBadge: n => `+${n} pending`,
      viewNotifs: 'View activity →',
      churchProfileEyebrow: 'COMMUNITY & CHURCH',
      churchProfileTitle: 'Your app profile',
      editProfile: 'Edit profile',
      cancelBtn: 'Cancel',
      saveProfile: 'Save changes',
      savingProfile: 'Saving…',
      lblMinistry: 'Ministry',
      lblChoir: 'Choir',
      lblChurch: 'My church',
      lblLocation: 'Location',
      lblUgc: 'Comment guidelines',
      lblPrivacy: 'Privacy & preferences',
      notSet: 'Not set',
      selectNone: 'None / Not set',
      viewOnMap: 'Map ↗',
      ugcAcceptedLbl: 'Accepted',
      ugcPendingLbl: 'Pending acceptance',
      acceptUgcBtn: 'Accept guidelines',
      swShowChurch: 'Show church & location on my public profile',
      swShareFavs: 'Share my favorites with friends',
      swShowFriends: 'Show my friends list',
      swSuggestChurch: 'Suggest me to members of my church',
      swDirVisible: 'Appear in the church members directory',
      swNotifLikes: 'Notify when someone likes my comment',
      swNotifReplies: 'Notify when someone replies to my comment',
      swNotifFriends: 'Notify for friend requests & friends',
      chipPublicChurch: 'Public church',
      chipPrivateChurch: 'Private church',
      chipShareFavs: 'Favorites shared',
      chipShowFriends: 'Friends visible',
      chipChurchSug: 'Church suggestions',
      chipDirectory: 'In directory',
      chipNotifsOn: 'Notifications on',
      commActivityTitle: 'Activity & friends',
      emptyFriends: 'No friends added yet. Browse your congregation in Churches to connect with members.',
      emptyNotifs: 'No recent notifications.',
      pendingIncomingNote: n => `You have ${n} pending friend request${n === 1 ? '' : 's'}.`,
      secIncoming: 'Incoming requests',
      secOutgoing: 'Sent requests',
      secFriends: 'Friends',
      btnAccept: 'Accept',
      btnDecline: 'Decline',
      btnCancelReq: 'Cancel',
      btnUnfriend: 'Remove',
      confirmUnfriend: 'Remove?',
      confirmYes: 'Yes',
      confirmNo: 'No',
      browseChurchesCta: 'Browse members in Churches →',
      friendErrVerify: 'Please verify your email address before managing friend requests.',
      friendErrRate: 'Too many requests. Please try again later.',
      friendErrGeneric: 'Could not complete that action. Please try again.',
      notifTypes: {
        comment_like: 'liked your comment',
        comment_reply: 'replied to your comment',
        friend_request: 'sent you a friend request',
        friend_accepted: 'accepted your friend request',
        shared_playlist: 'shared a playlist with you',
      },
      quickTitle: 'Your hymnal on every device',
      quickDesc: 'Your favorites, playlists, ministry, choir, and Community activity stay automatically synced across iOS and Android.',
      goHymns: 'Browse hymnal',
      goCommunity: 'Community',
      goChurches: 'Churches',
      openApp: 'Open in app',
      // Admin IA
      admEyebrow: 'ADMIN COMMAND CENTER',
      admSessionNote: 'Protected session (auto-clears on tab close)',
      admUpdatedPrefix: '· Updated',
      admRefresh: 'Refresh',
      admGrpGeneral: 'General',
      admGrpPeople: 'People & logins',
      admGrpQueues: 'Moderation',
      admGrpContent: 'Content',
      admTabOverview: 'Overview',
      admTabAccounts: 'Accounts & logins',
      admTabUpdates: 'Updates',
      admTabChurches: 'Churches',
      admTabChoirs: 'Choirs',
      admTabComments: 'Comments',
      admTabFeedback: 'Web inbox',
      admTabReactions: 'Reactions',
      admLoading: 'Loading admin data…',
      admLoadErr: 'Could not load admin data.',
      admActionOk: 'Action applied successfully.',
      admActionErr: 'Could not complete that action. Please try again.',
      // Overview
      urgUpdates: 'Church updates',
      urgChurches: 'Pending new churches',
      urgReports: 'Open comment reports',
      urgObispo: 'Pending Obispo badges',
      urgChoirs: 'Pending choirs',
      urgFeedback: 'Web inbox messages',
      kpiMembers: 'Total accounts',
      kpiActiveSessions: 'Active sessions',
      kpiActiveUsersSub: n => `${n} signed-in account${n === 1 ? '' : 's'}`,
      kpiNew7d: 'New (7 days)',
      kpiVerified: 'Verified emails',
      kpiSuspended: 'Suspended',
      kpiPush: 'Push devices',
      kpiApprovedChurches: 'Verified churches',
      kpiApprovedChoirs: 'Approved choirs',
      kpiActiveComments: 'Active comments',
      provTitle: 'Sign-in methods',
      provApple: 'Apple',
      provGoogle: 'Google',
      provEmail: 'Email / Password',
      recentLoginsTitle: 'Recent logins & accounts',
      viewAllAccounts: 'View all →',
      // Accounts & Logins
      usrFilterRecent: 'Recent',
      usrFilterActive: 'Active sessions',
      usrFilterAll: 'All A–Z',
      usrFilterObispo: 'Pending Obispo',
      usrFilterSuspended: 'Suspended',
      usrSearchPh: 'Search name, email, church, ministry, or choir…',
      emptyAccounts: 'No accounts matched this filter.',
      activeSessBadge: n => `${n} active session${n === 1 ? '' : 's'}`,
      noSessBadge: 'No active session',
      lblLastLogin: 'Last login',
      lblJoined: 'Joined',
      lblLastSync: 'Last sync',
      lblCommentsCnt: 'Comments',
      lblAuthVia: 'Sign-in via',
      provEmailChip: 'Email',
      neverLbl: 'None recorded',
      actVerifyEmail: 'Verify email',
      actVerifyObispo: 'Verify Obispo',
      actRevokeObispo: 'Revoke Obispo',
      actRevokeSessions: 'Sign out devices',
      actClearAvatar: 'Clear photo',
      confirmRevokeSessions: 'Sign out all active sessions for this user? They will need to sign in again.',
      confirmSuspend: 'Suspend this account and hide its comments?',
      // Churches & Choirs
      chFilterPending: 'Pending',
      chFilterApproved: 'Approved',
      emptyUpdates: 'No pending church update requests.',
      emptyChurches: 'No churches in this view.',
      emptyChoirs: 'No choirs registered yet.',
      choirPendingTag: 'Pending',
      choirApprovedTag: 'Approved',
      approveChoir: 'Approve choir',
      rejectChoir: 'Reject choir',
      // Comments & Feedback
      cmtFilterReports: 'Open reports',
      cmtFilterActive: 'Recent',
      cmtFilterHidden: 'Hidden',
      cmtSearchPh: 'Search comment or member…',
      emptyReports: 'No open reports. Everything looks clean!',
      emptyComments: 'No comments matched this filter.',
      emptyFeedback: 'The web feedback inbox is empty.',
      emptyReactions: 'No hymn reactions recorded yet.',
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
      likesLbl: 'Likes',
      dislikesLbl: 'Dislikes',
      emailDelivered: 'Emailed copy sent',
      emailNotSent: 'D1 backup only',
      fields: {
        name: 'Name', pastorName: 'Pastor / Servant', address: 'Address',
        city: 'City', state: 'State', postalCode: 'ZIP / Postal',
        country: 'Country', serviceTimes: 'Service times', coords: 'Coordinates',
        publicPhone: 'Public phone', publicWhatsapp: 'Public WhatsApp',
        publicEmail: 'Public email', publicWebsite: 'Website / Social',
      },
      changeTypes: {
        hours: 'Hours', pastor: 'Leader', address: 'Address', contact: 'Contact', photos: 'Photos', other: 'Other',
      },
      fbCats: {
        lyrics_error: 'Lyrics typo', audio_error: 'Audio error', missing_audio: 'Missing audio', submit_audio: 'Audio submitted',
        suggestion: 'Suggestion', bug: 'Technical bug', projector: 'Projector', other: 'Other',
      },
      admSessionTrusted: 'Trusted device (stays signed in for 90 days)',
      devTitle: 'Trusted Admin Devices',
      devLead: 'Only devices on this list keep your Admin login cached across tabs and browser restarts. Every other computer automatically clears your session when closed.',
      devTrustPlaceholder: 'e.g. My Desktop · Edge, My Laptop, My iPhone',
      devTrustBtn: 'Trust this device (90 days)',
      devTrusting: 'Saving…',
      devMultiHint: 'To add your phone or laptop, open himnarioebp.com/login on that device and tap “Trust this device”.',
      devCurrentBadge: 'This device',
      devLastSeen: 'Last active',
      devExpires: 'Expires',
      devRename: 'Rename',
      devRevoke: 'Revoke',
      devRevokeOthers: 'Revoke others',
      devEmpty: 'No trusted devices yet. Your current session will clear when you close this tab.',
      devMaxReached: 'You reached the limit of 5 trusted devices. Revoke one to add another.',
      devRenamePrompt: 'New name for this device:',
      devRevokeConfirm: 'Revoke this device? Its Admin session will be signed out immediately.',
      devRevokeOthersConfirm: 'Revoke all other trusted devices and sign out their sessions?',
      devTrustedToast: 'Trusted device saved for 90 days.',
      devRevokedToast: 'Device revoked and signed out.',
      devTypes: { desktop: 'PC', laptop: 'Laptop', phone: 'Phone', tablet: 'Tablet', other: 'Other' },
      // Phase 1 Admin Facilitation
      trustBannerTitle: 'Keep your Admin session active in this browser',
      trustBannerSub: 'Without trusting this device, your Admin login automatically clears when you close this tab.',
      trustBannerBtn: 'Trust (90 days)',
      trustBannerDismiss: 'Dismiss for now',
      viewCards: 'Cards',
      viewTable: 'Table',
      colMember: 'Member',
      colAuth: 'Sign-in',
      colStatus: 'Status',
      colMinistry: 'Ministry / Church',
      colActions: 'Actions',
      actViewComments: 'View comments',
      actViewProfile: 'Profile ↗',
      cmtFilteredBy: name => `Filtering comments by: ${name}`,
      chSearchPh: 'Search church, city, state, or leader…',
      newChurchBtn: '+ New church',
      editBtn: 'Edit',
      editAndApprove: 'Edit & approve',
      editAndPublish: 'Edit & publish',
      viewOnMapShort: 'View on map ↗',
      deleteChurchBtn: 'Delete church',
      confirmDeleteChurch: 'Permanently delete this church and its photos from the directory?',
      drawerCreateChurch: 'New verified church',
      drawerEditChurch: 'Edit church',
      drawerApproveChurch: 'Review & approve church',
      drawerApproveUpdate: 'Edit & publish update',
      drawerChurchSub: 'Service times are serialized in the app’s standard format automatically.',
      drawerSaveChurch: 'Save changes',
      drawerCreateBtn: 'Create & publish',
      drawerSaving: 'Saving…',
      drawerInvalidChurch: 'Please fill in name, address, city, country, and valid coordinates.',
      lblContactInfo: 'Contact info (optional)',
      lblLat: 'Latitude',
      lblLng: 'Longitude',
      lblPhotosCurrent: 'Current photos (click × to remove)',
      schedTitle: 'Service times',
      schedAddBtn: '+ Add service time',
      schedNotePh: 'Note (e.g. Youth)',
      schedRawLabel: 'Schedule text (advanced)',
      schedEmptyHint: 'Add one or more weekly service times (optional).',
      choirBuiltinTag: 'Built-in',
      choirRenameBtn: 'Rename',
      choirRepertoireBtn: 'Repertoire',
      choirDeleteBtn: 'Delete',
      confirmDeleteChoir: 'Delete this choir and its repertoire? Members assigned to it will be cleared.',
      drawerEditChoir: 'Rename choir',
      drawerApproveChoir: 'Review & approve choir',
      lblChoirEs: 'Spanish name',
      lblChoirEn: 'English name',
      drawerRepTitle: 'Choir repertoire',
      lblRepTitle: 'Repertoire title',
      lblRepNotes: 'Notes or instructions (optional)',
      lblRepHymns: 'Hymns & choruses (comma or space separated)',
      repHymnsHint: 'Example: 1, 24, 364, E12 (up to 100 hymns)',
      repInvalid: 'Enter a title and at least one valid hymn ID (e.g. 1, 364, E12).',
      fbFilterAll: 'All',
      fbFilterLyrics: 'Lyrics',
      fbFilterAudio: 'Audio',
      fbFilterSug: 'Suggestions',
      fbFilterOther: 'Support / Other',
      fbSearchPh: 'Search message, hymn, or email…',
      openHymnRef: id => `Open ${id} ↗`,
      reactSortDislikes: 'Most dislikes',
      reactSortLikes: 'Most likes',
      reactSortRecent: 'Recent',
      reactSearchPh: 'Search by hymn number or title…',
      selectAllVisible: n => `Select all ${n} visible`,
      bulkSelected: n => `${n} selected`,
      bulkHide: 'Hide',
      bulkRestore: 'Restore',
      bulkDismiss: 'Dismiss',
      bulkArchive: 'Archive',
      bulkClear: 'Deselect',
      bulkConfirmArchive: n => `Archive and delete ${n} inbox message${n === 1 ? '' : 's'}?`,
      bulkDone: n => `Updated ${n} item${n === 1 ? '' : 's'}.`,
      undoBtn: 'Undo',
      undoneToast: 'Change undone.',
      toastHiddenCmt: 'Comment hidden.',
      toastRestoredCmt: 'Comment restored.',
      toastDismissedRep: 'Report dismissed.',
      toastArchivedFb: 'Message archived.',
      toastApproved: 'Approved and published.',
      toastRejected: 'Rejected successfully.',
      toastSaved: 'Changes saved.',
      toastDeleted: 'Deleted successfully.',
      kbdTitle: 'Keyboard shortcuts (Admin)',
      kbdRows: [
        [['J', 'K'], 'Move focus down / up queue items'],
        [['A'], 'Approve or restore focused item'],
        [['R'], 'Reject, hide, or archive focused item'],
        [['E'], 'Open editor for focused item'],
        [['?'], 'Toggle this cheat sheet'],
        [['Esc'], 'Clear selection or close drawer'],
      ],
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

  function churchDisplayName(rawName, city = '') {
    const clean = String(rawName || '').trim();
    if (!clean) return String(city || '').trim();
    const stripped = clean
      .replace(/^(?:IDDV|I\.D\.D\.V\.?|Iglesia del Dios Vivo(?:,? Columna y Apoyo de la Verdad)?)\s*(?:El Buen Pastor)?\s*[-–—·:,]?\s*/i, '')
      .replace(/^El Buen Pastor\s*[-–—·:,]?\s*/i, '')
      .trim();
    return stripped || String(city || '').trim() || clean;
  }

  function ministryLabel(slug) {
    if (!slug) return '';
    const pair = MINISTRIES[slug];
    if (!pair) return String(slug);
    return pair[getLang() === 'en' ? 1 : 0];
  }

  function choirLabel(slug) {
    if (!slug) return '';
    const es = getLang() !== 'en';
    const dyn = memberState.choirsBySlug[slug];
    if (dyn) return (es ? dyn.nameEs : dyn.nameEn) || dyn.nameEs || dyn.nameEn || slug;
    if (Object.hasOwn(CHOIRS_BUILTIN, slug)) return CHOIRS_BUILTIN[slug][es ? 0 : 1];
    const pretty = String(slug)
      .replace(/^coro[_-]+/i, '')
      .split(/[_-]+/)
      .filter(Boolean)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    return pretty ? (es ? `Coro ${pretty}` : `${pretty} Choir`) : String(slug);
  }

  function parseRouteHash() {
    const raw = String(location.hash || '').replace(/^#/, '');
    const qsAdmin = new URLSearchParams(location.search).get('admin') === '1';
    if (raw === 'admin' || raw.startsWith('admin/') || qsAdmin) {
      const sub = raw.startsWith('admin/') ? raw.slice(6) : '';
      return {
        ws: 'admin',
        tab: VALID_ADMIN_TABS.includes(sub) ? sub : 'overview',
      };
    }
    return { ws: 'member', tab: 'overview' };
  }

  const initialRoute = parseRouteHash();
  let authMode = 'login';
  let wsTab = initialRoute.ws;
  let admTab = initialRoute.tab;
  let commTab = 'friends';
  let editingProfile = false;
  let usrFilter = 'recent';
  let usrQuery = '';
  let usrView = 'cards';
  let chFilter = 'pending';
  let chQuery = '';
  let cmtFilter = 'reports';
  let cmtQuery = '';
  let cmtUserFilter = null;
  let fbFilter = 'all';
  let fbQuery = '';
  let reactSort = 'dislikes';
  let reactQuery = '';
  let trustBannerDismissed = false;
  let bulkScope = '';
  const bulkSelection = new Set();
  let kbFocusIndex = -1;
  let toastTimer = 0;
  let memberLoadedOnce = false;
  let admLoadedOnce = false;
  let admLastUpdatedTs = 0;
  let hymnLookupMap = null;

  function getHymnMap() {
    if (hymnLookupMap) return hymnLookupMap;
    const list = window.HYMNS_DB?.hymns;
    if (!Array.isArray(list) || !list.length) return null;
    hymnLookupMap = new Map();
    for (const h of list) {
      if (!h || !h.id) continue;
      hymnLookupMap.set(String(h.id).toUpperCase(), h);
    }
    return hymnLookupMap;
  }

  function normalizeHymnTitle(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function lookupHymn(rawRef) {
    if (!rawRef) return null;
    const raw = String(rawRef).trim();
    if (!raw) return null;
    const explicitChorusWord = /^(?:estribillo|est\.?|corito|chorus)\b/i.test(raw);
    const s = raw
      .replace(/^(?:hymn|himno|estribillo|est\.?|corito|chorus)\s*[:#-]?\s*/i, '')
      .replace(/^#/, '')
      .trim();
    const m = s.match(/^(E)?\s*(\d{1,4})(?:\s*[- ]?\s*([AB]))?\b(.*)$/i);
    if (!m) return null;
    const numPart = `${Number(m[2])}${m[3] ? ` ${m[3].toUpperCase()}` : ''}`;
    let isChorus = Boolean(m[1]) || explicitChorusWord;
    const map = getHymnMap();

    // Legacy v2.0.0 mobile reports formatted estribillos without the "E" prefix
    // (e.g. "#18 · El Espíritu De Dios Está En Este Lugar"). When a trailing title
    // is present, disambiguate between Hymn #N and Estribillo EN by title match.
    const trailingTitle = normalizeHymnTitle((m[4] || '').replace(/^[\s·—–:\-]+/, ''));
    if (!isChorus && trailingTitle.length >= 4 && map) {
      const hymnCandidate = map.get(numPart.toUpperCase()) || null;
      const chorusCandidate = map.get(`E${numPart}`.toUpperCase()) || null;
      if (chorusCandidate) {
        const hymnNorm = normalizeHymnTitle(hymnCandidate?.title);
        const chorusNorm = normalizeHymnTitle(chorusCandidate.title);
        const matchesChorus =
          Boolean(chorusNorm) &&
          (chorusNorm.includes(trailingTitle) || trailingTitle.includes(chorusNorm));
        const matchesHymn =
          Boolean(hymnNorm) &&
          (hymnNorm.includes(trailingTitle) || trailingTitle.includes(hymnNorm));
        if (matchesChorus && !matchesHymn) {
          isChorus = true;
        }
      }
    }

    const id = `${isChorus ? 'E' : ''}${numPart}`;
    const h = map?.get(id.toUpperCase()) || null;
    const numStr = isChorus ? id.slice(1) : id;
    const prefix = getLang() === 'en' ? (isChorus ? 'Chorus' : 'Hymn') : (isChorus ? 'Estribillo' : 'Himno');
    return {
      id,
      number: numStr,
      isChorus,
      title: h?.title || '',
      shortTag: isChorus ? `E${numStr}` : `#${numStr}`,
      label: h?.title ? `${prefix} ${numStr} · ${h.title}` : `${prefix} ${numStr}`,
      url: `/himnos/${encodeURIComponent(id)}`,
    };
  }

  // Exact JS parity with himnario/utils/churchSchedule.ts
  const SCHED_DAYS_ES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const SCHED_DAY_MAP = {
    domingo: 0, domingos: 0, sunday: 0, sundays: 0,
    lunes: 1, monday: 1, mondays: 1,
    martes: 2, tuesday: 2, tuesdays: 2,
    miercoles: 3, wednesday: 3, wednesdays: 3,
    jueves: 4, thursday: 4, thursdays: 4,
    viernes: 5, friday: 5, fridays: 5,
    sabado: 6, sabados: 6, saturday: 6, saturdays: 6,
  };
  const SCHED_TIME_RE = '(\\d{1,2})(?::(\\d{2}))?\\s*([AaPp])\\.?\\s*[Mm]\\.?';
  const SCHED_SEG_RE = new RegExp(`^(\\S+)\\s+${SCHED_TIME_RE}(?:\\s*[–—-]\\s*${SCHED_TIME_RE})?\\s*(?:\\((.+)\\))?$`);

  function schedToMin(h, m, p) {
    return ((Number(h) % 12) + (String(p).toLowerCase() === 'p' ? 12 : 0)) * 60 + Number(m ?? '0');
  }
  function schedFormatClock(minutes) {
    const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
    const h24 = Math.floor(total / 60);
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(total % 60).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`;
  }
  function schedMinToInputVal(minutes) {
    if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) return '';
    const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }
  function schedInputValToMin(str) {
    const m = String(str || '').match(/^(\d{2}):(\d{2})$/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  }
  function parseScheduleEntries(text) {
    if (!text || !String(text).trim()) return [];
    const segs = String(text).split(/\s*[·•;\n|]\s*/).map(s => s.trim()).filter(Boolean);
    if (!segs.length) return [];
    const out = [];
    for (const seg of segs) {
      const m = SCHED_SEG_RE.exec(seg);
      if (!m) return null;
      const [, day, h1, m1, p1, h2, m2, p2, note] = m;
      const folded = day.replace(/[:,]$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const dayIndex = SCHED_DAY_MAP[folded];
      if (dayIndex === undefined) return null;
      out.push({
        dayIndex,
        start: schedToMin(h1, m1, p1),
        end: h2 && p2 ? schedToMin(h2, m2, p2) : null,
        note: note ? note.trim() : '',
      });
    }
    return out;
  }
  function serializeScheduleEntries(entries) {
    return [...entries]
      .filter(e => Number.isInteger(e.dayIndex) && Number.isFinite(e.start))
      .sort((a, b) => ((a.dayIndex + 6) % 7) - ((b.dayIndex + 6) % 7) || a.start - b.start)
      .map(e => {
        const note = String(e.note || '').replace(/[()·•;|\n]/g, ' ').replace(/\s+/g, ' ').trim();
        const range = e.end === null || !Number.isFinite(e.end)
          ? schedFormatClock(e.start)
          : `${schedFormatClock(e.start)}–${schedFormatClock(e.end)}`;
        return `${SCHED_DAYS_ES[e.dayIndex]} ${range}${note ? ` (${note})` : ''}`;
      })
      .join(' · ');
  }

  const VALID_USER_ID_RE = /^[a-z0-9-]{8,64}$/i;

  const memberState = {
    choirs: [],
    choirsBySlug: {},
    churches: [],
    friends: [],
    incoming: [],
    outgoing: [],
    pendingIncoming: 0,
    friendBusy: new Set(),
    confirmUnfriendId: null,
    friendNotice: '',
    notifications: [],
    unreadNotifs: 0,
  };

  const admState = {
    overview: null,
    users: [],
    recentUsers: [],
    updates: [],
    churches: [],
    choirs: [],
    reports: [],
    comments: [],
    feedback: [],
    reactions: [],
    trustedDevices: [],
    maxTrustedDevices: 5,
  };

  function getSafeNextPath() {
    try {
      const raw = new URLSearchParams(location.search).get('next');
      if (!raw || typeof raw !== 'string') return null;
      const trimmed = raw.trim();
      if (
        !trimmed.startsWith('/') ||
        trimmed.startsWith('//') ||
        trimmed.startsWith('/\\') ||
        /[\u0000-\u001F\u007F]/.test(trimmed)
      ) {
        return null;
      }
      const resolved = new URL(trimmed, location.origin);
      if (resolved.origin !== location.origin) return null;
      if (/^\/login(?:[/?#]|$)/i.test(resolved.pathname)) return null;
      return resolved.pathname + resolved.search + resolved.hash;
    } catch {
      return null;
    }
  }

  function finishSignInRedirect(user) {
    if (user?.role === 'admin' && (location.hash.startsWith('#admin') || new URLSearchParams(location.search).get('admin') === '1')) {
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

  function fmtRelative(ts) {
    if (!ts) return t().neverLbl;
    const diff = Math.max(0, Math.floor((Date.now() - Number(ts)) / 1000));
    const en = getLang() === 'en';
    if (diff < 60) return en ? 'just now' : 'ahora';
    if (diff < 3600) {
      const m = Math.floor(diff / 60);
      return en ? `${m}m ago` : `hace ${m} min`;
    }
    if (diff < 86400) {
      const h = Math.floor(diff / 3600);
      return en ? `${h}h ago` : `hace ${h} h`;
    }
    if (diff < 86400 * 7) {
      const days = Math.floor(diff / 86400);
      return en ? `${days}d ago` : `hace ${days} d`;
    }
    return fmtDate(ts);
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

  // ── Member Community Data (Choirs, Churches, Friends, Notifications) ────
  async function loadMemberDirectoryData() {
    if (!window.EBPAuth?.isSignedIn?.()) return;
    const [choirsRes, churchesRes, friendsRes, notifsRes] = await Promise.all([
      window.EBPAuth.apiFetch('/choirs', { auth: false }),
      window.EBPAuth.apiFetch('/churches', { auth: false }),
      window.EBPAuth.apiFetch('/friends'),
      window.EBPAuth.apiFetch('/notifications'),
    ]);
    if (choirsRes.ok && Array.isArray(choirsRes.data?.choirs)) {
      memberState.choirs = choirsRes.data.choirs;
      memberState.choirsBySlug = {};
      choirsRes.data.choirs.forEach(c => {
        if (c?.slug) memberState.choirsBySlug[c.slug] = c;
      });
    }
    if (churchesRes.ok && Array.isArray(churchesRes.data?.churches)) {
      memberState.churches = churchesRes.data.churches;
    }
    if (friendsRes.ok && friendsRes.data) {
      const accepted = Array.isArray(friendsRes.data.friends) ? friendsRes.data.friends : [];
      const incoming = Array.isArray(friendsRes.data.incoming) ? friendsRes.data.incoming : [];
      const outgoing = Array.isArray(friendsRes.data.outgoing) ? friendsRes.data.outgoing : [];
      memberState.friends = accepted;
      memberState.incoming = incoming;
      memberState.outgoing = outgoing;
      memberState.pendingIncoming = incoming.length;
      memberState.confirmUnfriendId = null;
      memberState.friendNotice = '';
    }
    if (notifsRes.ok && notifsRes.data) {
      memberState.notifications = Array.isArray(notifsRes.data.notifications) ? notifsRes.data.notifications : [];
      memberState.unreadNotifs = Number(notifsRes.data.unreadCount || 0);
    }
    renderMemberWorkspace();
    if (editingProfile) populateProfileForm();
    if (window.EBPAuth.isAdmin() && wsTab === 'admin') renderAdminPanel();
  }

  function populateProfileForm() {
    const u = window.EBPAuth?.getUser?.();
    if (!u) return;
    const d = t();
    const es = getLang() !== 'en';

    $('prof-name').value = u.name || '';
    $('prof-location').value = u.location || '';

    const minSel = $('prof-ministry');
    minSel.innerHTML = '';
    const minNone = document.createElement('option');
    minNone.value = '';
    minNone.textContent = d.selectNone;
    minSel.appendChild(minNone);
    Object.entries(MINISTRIES).forEach(([slug, pair]) => {
      const opt = document.createElement('option');
      opt.value = slug;
      opt.textContent = pair[es ? 0 : 1];
      minSel.appendChild(opt);
    });
    minSel.value = u.ministry || '';

    const chSel = $('prof-choir');
    chSel.innerHTML = '';
    const chNone = document.createElement('option');
    chNone.value = '';
    chNone.textContent = d.selectNone;
    chSel.appendChild(chNone);
    const seenChoirs = new Set();
    const listChoirs = memberState.choirs.length
      ? memberState.choirs
      : Object.entries(CHOIRS_BUILTIN).filter(([k]) => k !== 'otro').map(([slug, pair]) => ({ slug, nameEs: pair[0], nameEn: pair[1] }));
    listChoirs.forEach(c => {
      if (!c?.slug || seenChoirs.has(c.slug)) return;
      seenChoirs.add(c.slug);
      const opt = document.createElement('option');
      opt.value = c.slug;
      opt.textContent = (es ? c.nameEs : c.nameEn) || c.nameEs || c.slug;
      chSel.appendChild(opt);
    });
    const otroOpt = document.createElement('option');
    otroOpt.value = 'otro';
    otroOpt.textContent = CHOIRS_BUILTIN.otro[es ? 0 : 1];
    chSel.appendChild(otroOpt);
    if (u.choir && !seenChoirs.has(u.choir) && u.choir !== 'otro') {
      const curOpt = document.createElement('option');
      curOpt.value = u.choir;
      curOpt.textContent = choirLabel(u.choir);
      chSel.appendChild(curOpt);
    }
    chSel.value = u.choir || '';

    const chuSel = $('prof-church');
    chuSel.innerHTML = '';
    const chuNone = document.createElement('option');
    chuNone.value = '';
    chuNone.textContent = d.selectNone;
    chuSel.appendChild(chuNone);
    const seenChurches = new Set();
    let matchedByNameId = '';
    const normCurrent = u.churchName ? churchDisplayName(u.churchName).toLowerCase() : '';
    memberState.churches.forEach(c => {
      if (!c?.id || seenChurches.has(c.id)) return;
      seenChurches.add(c.id);
      const opt = document.createElement('option');
      opt.value = c.id;
      const loc = [c.city, c.state].filter(Boolean).join(', ');
      const disp = churchDisplayName(c.name, c.city);
      opt.textContent = loc && !disp.toLowerCase().includes(String(c.city || '').toLowerCase()) ? `${disp} (${loc})` : disp;
      opt.dataset.churchName = c.name || disp;
      if (!matchedByNameId && normCurrent && (String(c.name || '').toLowerCase() === String(u.churchName || '').toLowerCase() || disp.toLowerCase() === normCurrent)) {
        matchedByNameId = c.id;
      }
      chuSel.appendChild(opt);
    });
    if (u.churchId && !seenChurches.has(u.churchId)) {
      const curChu = document.createElement('option');
      curChu.value = u.churchId;
      curChu.textContent = churchDisplayName(u.churchName || u.churchId);
      curChu.dataset.churchName = u.churchName || '';
      chuSel.appendChild(curChu);
      chuSel.value = u.churchId;
    } else if (u.churchId && seenChurches.has(u.churchId)) {
      chuSel.value = u.churchId;
    } else if (matchedByNameId) {
      chuSel.value = matchedByNameId;
    } else if (u.churchName) {
      const keepChu = document.createElement('option');
      keepChu.value = '__keep_church__';
      keepChu.textContent = churchDisplayName(u.churchName);
      keepChu.dataset.churchName = u.churchName;
      chuSel.appendChild(keepChu);
      chuSel.value = '__keep_church__';
    } else {
      chuSel.value = '';
    }

    $('prof-show-church').checked = Boolean(u.showChurchLocation);
    $('prof-share-favs').checked = u.shareFavoritesWithFriends !== false;
    $('prof-show-friends').checked = u.showFriendsList !== false;
    $('prof-suggest-church').checked = Boolean(u.suggestToChurchMembers);
    $('prof-dir-visible').checked = Boolean(u.directoryVisibleToAll);
    $('prof-notif-likes').checked = u.notifyCommentLikes !== false;
    $('prof-notif-replies').checked = u.notifyCommentReplies !== false;
    $('prof-notif-friends').checked = u.notifyFriends !== false;
  }

  function safeAvatarUrl(raw) {
    const prefix = window.EBPAuth?.AVATAR_CDN_PREFIX || 'https://audio.himnarioebp.com/';
    return typeof raw === 'string' && raw.startsWith(prefix) ? raw : null;
  }

  function makeMiniAvatar(avatarUrl, initialsOrName) {
    const av = el('div', 'ws-mini-av');
    const safeUrl = safeAvatarUrl(avatarUrl);
    const fallback = String(initialsOrName || 'U').trim().slice(0, 2).toUpperCase() || 'U';
    if (safeUrl) {
      const img = document.createElement('img');
      img.src = safeUrl;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.onerror = () => { av.textContent = fallback; };
      av.appendChild(img);
    } else {
      av.textContent = fallback;
    }
    return av;
  }

  function mapFriendError(res) {
    const d = t();
    if (!res) return d.friendErrGeneric;
    if (res.status === 429 || res.data?.error === 'rate_limited') return d.friendErrRate;
    if (res.status === 403 || res.data?.error === 'email_not_verified') return d.friendErrVerify;
    return d.friendErrGeneric;
  }

  async function handleDesktopFriendAction(kind, person) {
    if (!window.EBPAuth?.isSignedIn?.() || !person || !VALID_USER_ID_RE.test(String(person.id || ''))) return;
    const id = String(person.id);
    if (memberState.friendBusy.has(id)) return;
    memberState.friendBusy.add(id);
    memberState.friendNotice = '';
    renderMemberCommunityCard();
    try {
      let res;
      if (kind === 'accept') {
        res = await window.EBPAuth.apiFetch(`/friends/requests/${encodeURIComponent(id)}/accept`, { method: 'POST' });
      } else {
        res = await window.EBPAuth.apiFetch(`/friends/${encodeURIComponent(id)}`, { method: 'DELETE' });
      }
      if (!res?.ok) {
        memberState.friendNotice = mapFriendError(res);
      } else if (kind === 'accept') {
        memberState.incoming = memberState.incoming.filter(x => x.id !== id);
        if (!memberState.friends.some(x => x.id === id)) {
          memberState.friends = [...memberState.friends, person].sort((a, b) =>
            String(a.name || '').localeCompare(String(b.name || '')),
          );
        }
        memberState.pendingIncoming = memberState.incoming.length;
      } else if (kind === 'decline') {
        memberState.incoming = memberState.incoming.filter(x => x.id !== id);
        memberState.pendingIncoming = memberState.incoming.length;
      } else if (kind === 'cancel') {
        memberState.outgoing = memberState.outgoing.filter(x => x.id !== id);
      } else if (kind === 'unfriend') {
        memberState.friends = memberState.friends.filter(x => x.id !== id);
        if (memberState.confirmUnfriendId === id) memberState.confirmUnfriendId = null;
      }
    } catch {
      memberState.friendNotice = t().friendErrGeneric;
    } finally {
      memberState.friendBusy.delete(id);
      renderMemberWorkspace();
    }
  }

  function buildFriendRow(f, kind) {
    const d = t();
    const validId = VALID_USER_ID_RE.test(String(f?.id || ''));
    const busy = validId && memberState.friendBusy.has(f.id);
    const row = el('div', 'ws-mini-row ws-friend-row' + (kind === 'incoming' ? ' is-unread' : ''));

    const link = el(validId ? 'a' : 'div', 'ws-friend-link');
    if (validId) link.href = `/member/?id=${encodeURIComponent(f.id)}`;
    link.appendChild(makeMiniAvatar(f.avatarUrl, f.initials || f.name));
    const body = el('div', 'ws-mini-body');
    body.appendChild(el('strong', '', f.name || 'Miembro'));
    const sub = [
      f.ministry ? ministryLabel(f.ministry) : null,
      f.choir ? choirLabel(f.choir) : null,
      f.churchName ? churchDisplayName(f.churchName) : null,
    ].filter(Boolean).join(' · ');
    if (sub) body.appendChild(el('small', '', sub));
    link.appendChild(body);
    row.appendChild(link);

    if (!validId) return row;

    const actions = el('div', 'ws-friend-actions');
    if (kind === 'incoming') {
      const acceptBtn = el('button', 'ws-friend-btn is-primary', d.btnAccept);
      acceptBtn.type = 'button';
      acceptBtn.disabled = busy;
      acceptBtn.addEventListener('click', () => void handleDesktopFriendAction('accept', f));
      const declineBtn = el('button', 'ws-friend-btn', d.btnDecline);
      declineBtn.type = 'button';
      declineBtn.disabled = busy;
      declineBtn.addEventListener('click', () => void handleDesktopFriendAction('decline', f));
      actions.append(acceptBtn, declineBtn);
    } else if (kind === 'outgoing') {
      const cancelBtn = el('button', 'ws-friend-btn', d.btnCancelReq);
      cancelBtn.type = 'button';
      cancelBtn.disabled = busy;
      cancelBtn.addEventListener('click', () => void handleDesktopFriendAction('cancel', f));
      actions.appendChild(cancelBtn);
    } else if (memberState.confirmUnfriendId === f.id) {
      actions.appendChild(el('span', 'ws-friend-confirm-lbl', d.confirmUnfriend));
      const yesBtn = el('button', 'ws-friend-btn is-danger', d.confirmYes);
      yesBtn.type = 'button';
      yesBtn.disabled = busy;
      yesBtn.addEventListener('click', () => void handleDesktopFriendAction('unfriend', f));
      const noBtn = el('button', 'ws-friend-btn', d.confirmNo);
      noBtn.type = 'button';
      noBtn.disabled = busy;
      noBtn.addEventListener('click', () => { memberState.confirmUnfriendId = null; renderMemberCommunityCard(); });
      actions.append(yesBtn, noBtn);
    } else {
      const rmBtn = el('button', 'ws-friend-btn is-subtle', d.btnUnfriend);
      rmBtn.type = 'button';
      rmBtn.disabled = busy;
      rmBtn.addEventListener('click', () => { memberState.confirmUnfriendId = f.id; renderMemberCommunityCard(); });
      actions.appendChild(rmBtn);
    }
    row.appendChild(actions);
    return row;
  }

  function renderMemberCommunityCard() {
    const d = t();
    document.querySelectorAll('[data-comm-tab]').forEach(btn => {
      const on = btn.dataset.commTab === commTab;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    const fList = $('ws-comm-friends-list');
    const nList = $('ws-comm-notifs-list');
    if (fList) fList.hidden = commTab !== 'friends';
    if (nList) nList.hidden = commTab !== 'notifs';

    if (fList) {
      fList.innerHTML = '';
      if (memberState.friendNotice) {
        const err = el('p', 'ws-friend-notice', memberState.friendNotice);
        err.setAttribute('role', 'status');
        fList.appendChild(err);
      }
      const hasAny = memberState.incoming.length > 0 || memberState.outgoing.length > 0 || memberState.friends.length > 0;
      if (!hasAny) {
        const emptyWrap = el('div', 'ws-mini-empty-wrap');
        emptyWrap.appendChild(el('p', 'ws-mini-empty', d.emptyFriends));
        const chCta = el('a', 'ws-inline-link', d.browseChurchesCta);
        chCta.href = '/churches/';
        emptyWrap.appendChild(chCta);
        fList.appendChild(emptyWrap);
      } else {
        if (memberState.incoming.length > 0) {
          fList.appendChild(el('p', 'ws-mini-sec-label', `${d.secIncoming} (${memberState.incoming.length})`));
          memberState.incoming.slice(0, 20).forEach(f => fList.appendChild(buildFriendRow(f, 'incoming')));
        }
        if (memberState.outgoing.length > 0) {
          fList.appendChild(el('p', 'ws-mini-sec-label', `${d.secOutgoing} (${memberState.outgoing.length})`));
          memberState.outgoing.slice(0, 20).forEach(f => fList.appendChild(buildFriendRow(f, 'outgoing')));
        }
        if (memberState.friends.length > 0) {
          if (memberState.incoming.length > 0 || memberState.outgoing.length > 0) {
            fList.appendChild(el('p', 'ws-mini-sec-label', `${d.secFriends} (${memberState.friends.length})`));
          }
          memberState.friends.slice(0, 30).forEach(f => fList.appendChild(buildFriendRow(f, 'friend')));
        }
      }
    }

    if (nList) {
      nList.innerHTML = '';
      if (!memberState.notifications.length) {
        nList.appendChild(el('p', 'ws-mini-empty', d.emptyNotifs));
      } else {
        memberState.notifications.slice(0, 15).forEach(n => {
          const row = el('div', 'ws-mini-row' + (!n.readAt ? ' is-unread' : ''));
          const av = makeMiniAvatar(n.actorAvatarUrl, n.actorName || 'E');
          const body = el('div', 'ws-mini-body');
          const verb = d.notifTypes[n.type] || n.type;
          body.appendChild(el('strong', '', `${n.actorName || 'Miembro'} ${verb}`));
          const meta = [n.preview ? `“${n.preview}”` : null, fmtRelative(n.createdAt)].filter(Boolean).join(' · ');
          body.appendChild(el('small', '', meta));
          row.append(av, body);
          nList.appendChild(row);
        });
      }
    }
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
    $('ws-obispo-badge').hidden = !(u.badgeVerified && u.ministry === 'obispo');
    $('ws-admin-badge').hidden = !isAdmin;

    const verPill = $('ws-verified-pill');
    verPill.textContent = u.emailVerified ? d.verifiedPill : d.unverifiedPill;
    verPill.classList.toggle('is-verified', !!u.emailVerified);
    $('ws-resend-verify').hidden = !!u.emailVerified;

    const minText = u.ministry ? ministryLabel(u.ministry) : '';
    const minPill = $('ws-ministry-pill');
    minPill.textContent = minText;
    minPill.hidden = !minText;

    const choText = u.choir ? choirLabel(u.choir) : '';
    const choPill = $('ws-choir-pill');
    choPill.textContent = choText;
    choPill.hidden = !choText;

    const chText = u.churchName ? churchDisplayName(u.churchName) : '';
    const chPill = $('ws-church-pill');
    chPill.textContent = chText;
    chPill.hidden = !chText;

    // 4-Card Stats Bento
    $('ws-fav-count').textContent = String(window.EBPAuth.readLocalFavorites().length);
    $('ws-list-count').textContent = String(window.EBPAuth.readLocalPlaylists().length);
    $('ws-friends-count').textContent = memberLoadedOnce ? String(memberState.friends.length) : '—';
    $('ws-friends-sub').textContent = memberState.pendingIncoming > 0 ? d.pendingReqBadge(memberState.pendingIncoming) : d.viewCommunity;
    $('ws-notifs-count').textContent = memberLoadedOnce ? String(memberState.unreadNotifs) : '—';

    // Church Identity Read Rows
    const setKv = (id, val) => {
      const node = $(id);
      if (!node) return;
      node.textContent = val || d.notSet;
      node.classList.toggle('is-empty', !val);
    };
    setKv('ws-val-ministry', minText ? (u.badgeVerified && u.ministry === 'obispo' ? `${minText} ✓` : minText) : '');
    setKv('ws-val-choir', choText);
    setKv('ws-val-church', chText);
    const chLink = $('ws-val-church-link');
    if (chLink) {
      chLink.hidden = !u.churchId;
      if (u.churchId) chLink.href = `/churches/?id=${encodeURIComponent(u.churchId)}`;
    }
    setKv('ws-val-location', u.location || '');

    const ugcVal = $('ws-val-ugc');
    if (ugcVal) {
      ugcVal.textContent = u.ugcTermsAccepted ? `${d.ugcAcceptedLbl} ✓` : d.ugcPendingLbl;
      ugcVal.classList.toggle('is-empty', !u.ugcTermsAccepted);
    }
    const ugcBtn = $('ws-accept-ugc-btn');
    if (ugcBtn) ugcBtn.hidden = Boolean(u.ugcTermsAccepted || !u.emailVerified);

    const chipsWrap = $('ws-val-privacy-chips');
    if (chipsWrap) {
      chipsWrap.innerHTML = '';
      const chips = [
        [u.showChurchLocation ? d.chipPublicChurch : d.chipPrivateChurch, !!u.showChurchLocation],
        [d.chipShareFavs, u.shareFavoritesWithFriends !== false],
        [d.chipShowFriends, u.showFriendsList !== false],
        [d.chipChurchSug, !!u.suggestToChurchMembers],
        [d.chipDirectory, !!u.directoryVisibleToAll],
        [d.chipNotifsOn, u.notifyCommentLikes !== false || u.notifyCommentReplies !== false || u.notifyFriends !== false],
      ];
      chips.forEach(([lbl, on]) => {
        chipsWrap.appendChild(el('span', 'ws-pref-chip' + (on ? '' : ' is-off'), lbl));
      });
    }

    $('ws-profile-read').hidden = editingProfile;
    $('ws-profile-form').hidden = !editingProfile;
    $('ws-edit-profile-btn').textContent = editingProfile ? d.cancelBtn : d.editProfile;

    renderMemberCommunityCard();

    $('ws-mode-switch').hidden = !isAdmin;
    $('ws-tab-member').classList.toggle('is-active', wsTab === 'member');
    $('ws-tab-member').setAttribute('aria-selected', String(wsTab === 'member'));
    $('ws-tab-admin').classList.toggle('is-active', wsTab === 'admin');
    $('ws-tab-admin').setAttribute('aria-selected', String(wsTab === 'admin'));

    $('member-tab-panel').hidden = wsTab !== 'member';
    $('admin-tab-panel').hidden = !(isAdmin && wsTab === 'admin');

    if (!memberLoadedOnce) {
      memberLoadedOnce = true;
      void loadMemberDirectoryData();
    }
    if (isAdmin && !admLoadedOnce) {
      admLoadedOnce = true;
      void loadAllAdminData();
    }
    if (isAdmin && wsTab === 'admin') {
      renderAdminPanel();
    }
  }

  // ── Admin Command Center ────────────────────────────────────────────────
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

  function setAdminSection(tabKey, pushHash = true) {
    if (!VALID_ADMIN_TABS.includes(tabKey)) tabKey = 'overview';
    admTab = tabKey;
    kbFocusIndex = -1;
    clearBulkSelection(false);
    if (pushHash) {
      const nextHash = tabKey === 'overview' ? '#admin' : `#admin/${tabKey}`;
      if (location.hash !== nextHash) history.replaceState(null, '', `/login${nextHash}`);
    }
    renderAdminPanel();
    if (tabKey === 'accounts' && !admState.users.length) void loadAdminUsers();
    if (tabKey === 'comments' && cmtFilter !== 'reports' && !admState.comments.length) void loadAdminComments();
  }

  function showAdminToast(msg, opts = {}) {
    const box = $('adm-toast');
    if (!box) return;
    clearTimeout(toastTimer);
    if (!msg) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.innerHTML = '';
    box.className = 'adm-toast' + (opts.kind === 'warn' ? ' is-warn' : '');
    box.appendChild(el('span', '', msg));
    if (opts.undoLabel && typeof opts.onUndo === 'function') {
      const uBtn = el('button', 'adm-toast-undo', opts.undoLabel);
      uBtn.type = 'button';
      uBtn.addEventListener('click', async () => {
        clearTimeout(toastTimer);
        uBtn.disabled = true;
        await opts.onUndo();
      });
      box.appendChild(uBtn);
    }
    box.hidden = false;
    toastTimer = window.setTimeout(() => { box.hidden = true; }, opts.durationMs || 5200);
  }

  async function refreshOverviewQuietly() {
    if (!window.EBPAuth?.isAdmin?.()) return;
    try {
      const ov = await window.EBPAuth.apiFetch('/mod/overview');
      if (ov.ok && ov.data) {
        admState.overview = ov.data;
        admLastUpdatedTs = Date.now();
        renderAdminPanel();
      }
    } catch {}
  }

  function clearBulkSelection(rerender = true) {
    bulkSelection.clear();
    bulkScope = '';
    if (rerender) {
      renderBulkBar();
      if (admTab === 'comments') renderAdminComments();
      else if (admTab === 'feedback') renderAdminPanel();
    } else {
      renderBulkBar();
    }
  }

  function toggleBulkItem(scope, id, checked) {
    if (bulkScope && bulkScope !== scope) bulkSelection.clear();
    bulkScope = scope;
    if (checked) bulkSelection.add(id);
    else bulkSelection.delete(id);
    if (!bulkSelection.size) bulkScope = '';
    renderBulkBar();
  }

  function renderBulkBar() {
    const bar = $('adm-bulk-bar');
    if (!bar) return;
    if (wsTab !== 'admin' || !bulkSelection.size || !bulkScope) {
      bar.hidden = true;
      bar.innerHTML = '';
      return;
    }
    const d = t();
    const ids = [...bulkSelection];
    bar.innerHTML = '';
    bar.appendChild(el('span', 'adm-bulk-count', d.bulkSelected(ids.length)));

    const runBatch = async (label, fn, confirmMsg) => {
      if (confirmMsg && !window.confirm(confirmMsg)) return;
      const btns = [...bar.querySelectorAll('button')];
      btns.forEach(b => { b.disabled = true; });
      let okCount = 0;
      for (const id of ids) {
        try {
          const ok = await fn(id);
          if (ok) okCount++;
        } catch {}
      }
      clearBulkSelection(false);
      showAdminToast(okCount ? d.bulkDone(okCount) : d.admActionErr, { kind: okCount ? '' : 'warn' });
      await loadAllAdminData();
    };

    if (bulkScope === 'feedback') {
      const archBtn = el('button', 'adm-bulk-btn is-danger', d.bulkArchive);
      archBtn.type = 'button';
      archBtn.addEventListener('click', () => runBatch(
        'archive',
        async id => (await window.EBPAuth.apiFetch(`/mod/feedback/${encodeURIComponent(id)}`, { method: 'DELETE' })).ok,
        d.bulkConfirmArchive(ids.length),
      ));
      bar.appendChild(archBtn);
    } else if (bulkScope === 'reports') {
      const hideBtn = el('button', 'adm-bulk-btn is-danger', d.bulkHide);
      hideBtn.type = 'button';
      hideBtn.addEventListener('click', () => runBatch(
        'hide-rep',
        async repId => {
          const r = admState.reports.find(x => x.id === repId);
          if (!r?.comment_id) return false;
          return (await window.EBPAuth.apiFetch(`/mod/comments/${encodeURIComponent(r.comment_id)}/hide`, { method: 'POST', body: {} })).ok;
        },
      ));
      const dismBtn = el('button', 'adm-bulk-btn', d.bulkDismiss);
      dismBtn.type = 'button';
      dismBtn.addEventListener('click', () => runBatch(
        'dismiss-rep',
        async repId => (await window.EBPAuth.apiFetch(`/mod/reports/${encodeURIComponent(repId)}/dismiss`, { method: 'POST', body: {} })).ok,
      ));
      bar.append(hideBtn, dismBtn);
    } else if (bulkScope === 'comments-active') {
      const hideBtn = el('button', 'adm-bulk-btn is-danger', d.bulkHide);
      hideBtn.type = 'button';
      hideBtn.addEventListener('click', () => runBatch(
        'hide-cmt',
        async id => (await window.EBPAuth.apiFetch(`/mod/comments/${encodeURIComponent(id)}/hide`, { method: 'POST', body: {} })).ok,
      ));
      bar.appendChild(hideBtn);
    } else if (bulkScope === 'comments-hidden') {
      const restBtn = el('button', 'adm-bulk-btn', d.bulkRestore);
      restBtn.type = 'button';
      restBtn.addEventListener('click', () => runBatch(
        'restore-cmt',
        async id => (await window.EBPAuth.apiFetch(`/mod/comments/${encodeURIComponent(id)}/restore`, { method: 'POST', body: {} })).ok,
      ));
      bar.appendChild(restBtn);
    }

    const clrBtn = el('button', 'adm-bulk-btn is-clear', d.bulkClear);
    clrBtn.type = 'button';
    clrBtn.addEventListener('click', () => clearBulkSelection(true));
    bar.appendChild(clrBtn);
    bar.hidden = false;
  }

  function renderAdminTrustBanner() {
    const banner = $('adm-trust-banner');
    if (!banner) return;
    const isAdminUser = Boolean(window.EBPAuth?.isAdmin?.());
    const devices = Array.isArray(admState.trustedDevices) ? admState.trustedDevices : [];
    const maxDev = admState.maxTrustedDevices || 5;
    const currentTrusted = Boolean(window.EBPAuth?.isTrustedAdminDevice?.() || devices.some(x => x.isCurrent));
    if (!isAdminUser || currentTrusted || trustBannerDismissed || devices.length >= maxDev) {
      banner.hidden = true;
      banner.innerHTML = '';
      return;
    }
    const d = t();
    const defaults = window.EBPAuth.detectDeviceDefaults?.() || { label: 'Mi PC', deviceType: 'desktop' };
    banner.innerHTML = '';

    const left = el('div', 'adm-trust-banner-left');
    const ico = el('div', 'adm-trust-banner-ico');
    ico.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 6v6c0 5 3.5 8.5 7 9 3.5-.5 7-4 7-9V6l-7-3Z"/><path d="m9.5 12 1.8 1.8 3.6-3.8"/></svg>';
    const copy = el('div', 'adm-trust-banner-copy');
    copy.append(el('strong', '', d.trustBannerTitle), el('span', '', d.trustBannerSub));
    left.append(ico, copy);

    const form = el('div', 'adm-trust-banner-form');
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'adm-trust-banner-input';
    inp.maxLength = 60;
    inp.value = defaults.label || '';
    inp.placeholder = d.devTrustPlaceholder;
    inp.setAttribute('aria-label', d.devTrustPlaceholder);

    const btn = el('button', 'adm-btn-primary', d.trustBannerBtn);
    btn.type = 'button';
    btn.addEventListener('click', async () => {
      const cleanLbl = inp.value.trim();
      if (cleanLbl.length < 2) { inp.focus(); return; }
      btn.disabled = true;
      btn.textContent = d.devTrusting;
      const res = await window.EBPAuth.trustCurrentDevice({ label: cleanLbl, deviceType: defaults.deviceType || 'desktop' });
      if (res?.ok) {
        banner.hidden = true;
        showAdminToast(d.devTrustedToast);
        await loadAllAdminData();
      } else {
        showAdminToast(res?.error === 'max_trusted_devices' ? d.devMaxReached : d.admActionErr, { kind: 'warn' });
        btn.disabled = false;
        btn.textContent = d.trustBannerBtn;
      }
    });

    const dismiss = el('button', 'adm-trust-banner-dismiss', '×');
    dismiss.type = 'button';
    dismiss.setAttribute('aria-label', d.trustBannerDismiss);
    dismiss.title = d.trustBannerDismiss;
    dismiss.addEventListener('click', () => {
      trustBannerDismissed = true;
      banner.hidden = true;
    });

    form.append(inp, btn, dismiss);
    banner.append(left, form);
    banner.hidden = false;
  }

  function openShortcutsDialog() {
    const dlg = $('adm-shortcuts-dialog');
    if (!dlg) return;
    if (dlg.open) { dlg.close(); return; }
    const d = t();
    dlg.innerHTML = '';
    const wrap = el('div', 'adm-shortcuts-wrap');
    const head = el('div', 'adm-shortcuts-head');
    const title = el('h3', '', d.kbdTitle);
    title.id = 'adm-shortcuts-title';
    const closeBtn = el('button', 'adm-drawer-close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', d.cancelBtn);
    closeBtn.addEventListener('click', () => dlg.close());
    head.append(title, closeBtn);

    const list = el('div', 'adm-kbd-list');
    (d.kbdRows || []).forEach(([keys, desc]) => {
      const row = el('div', 'adm-kbd-row');
      row.appendChild(el('span', '', desc));
      const ks = el('span', 'adm-kbd-keys');
      keys.forEach(k => ks.appendChild(el('kbd', 'adm-kbd-key', k)));
      row.appendChild(ks);
      list.appendChild(row);
    });
    wrap.append(head, list);
    dlg.appendChild(wrap);
    dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
    dlg.showModal();
  }

  function closeAdminDrawer() {
    const dlg = $('adm-drawer');
    if (dlg && dlg.open) dlg.close();
  }

  function openChurchDrawer(mode, sourceItem = null) {
    const dlg = $('adm-drawer');
    if (!dlg) return;
    const d = t();
    const isUpdate = mode === 'approve_update';
    const isCreate = mode === 'create';
    const isApproveNew = mode === 'approve_church';
    const cur = isUpdate ? (sourceItem?.current || {}) : (sourceItem || {});
    const prop = isUpdate ? (sourceItem?.proposed || {}) : {};

    const initialPhotos = (() => {
      if (isUpdate) {
        const curP = Array.isArray(cur.photos) ? cur.photos : [];
        const propP = Array.isArray(sourceItem?.proposedPhotos) ? sourceItem.proposedPhotos : [];
        if (sourceItem?.photosMode === 'replace' && propP.length) return [...new Set(propP)].slice(0, 10);
        if (sourceItem?.photosMode === 'add' && propP.length) return [...new Set([...curP, ...propP])].slice(0, 10);
        return [...curP];
      }
      return Array.isArray(cur.photos) ? [...cur.photos] : [];
    })();

    const init = {
      name: (isUpdate && Object.hasOwn(prop, 'name') ? prop.name : cur.name) || '',
      pastorName: (isUpdate && Object.hasOwn(prop, 'pastorName') ? prop.pastorName : cur.pastorName) || '',
      address: (isUpdate && Object.hasOwn(prop, 'address') ? prop.address : cur.address) || '',
      city: (isUpdate && Object.hasOwn(prop, 'city') ? prop.city : cur.city) || '',
      state: (isUpdate && Object.hasOwn(prop, 'state') ? prop.state : cur.state) || '',
      postalCode: (isUpdate && Object.hasOwn(prop, 'postalCode') ? prop.postalCode : cur.postalCode) || '',
      country: (isUpdate && Object.hasOwn(prop, 'country') ? prop.country : cur.country) || 'USA',
      lat: (isUpdate && Object.hasOwn(prop, 'lat') ? prop.lat : cur.lat) ?? '',
      lng: (isUpdate && Object.hasOwn(prop, 'lng') ? prop.lng : cur.lng) ?? '',
      serviceTimes: (isUpdate && Object.hasOwn(prop, 'serviceTimes') ? prop.serviceTimes : cur.serviceTimes) || '',
      publicPhone: (isUpdate && Object.hasOwn(prop, 'publicPhone') ? prop.publicPhone : cur.publicPhone) || '',
      publicWhatsapp: (isUpdate && Object.hasOwn(prop, 'publicWhatsapp') ? prop.publicWhatsapp : cur.publicWhatsapp) || '',
      publicEmail: (isUpdate && Object.hasOwn(prop, 'publicEmail') ? prop.publicEmail : cur.publicEmail) || '',
      publicWebsite: (isUpdate && Object.hasOwn(prop, 'publicWebsite') ? prop.publicWebsite : cur.publicWebsite) || '',
      contactInfo: cur.contactInfo || '',
    };

    let activePhotos = [...initialPhotos];
    const parsedSched = parseScheduleEntries(init.serviceTimes);
    let useRawSched = parsedSched === null;
    let schedEntries = parsedSched ? [...parsedSched] : [];

    const titleText = isCreate ? d.drawerCreateChurch
      : isApproveNew ? d.drawerApproveChurch
      : isUpdate ? d.drawerApproveUpdate
      : d.drawerEditChurch;

    dlg.innerHTML = '';
    const shell = el('form', 'adm-drawer-shell');
    shell.noValidate = true;

    const head = el('div', 'adm-drawer-head');
    const headCopy = el('div');
    const h2 = el('h2', '', titleText);
    h2.id = 'adm-drawer-title';
    headCopy.append(h2, el('p', '', d.drawerChurchSub));
    const closeBtn = el('button', 'adm-drawer-close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', d.cancelBtn);
    closeBtn.addEventListener('click', closeAdminDrawer);
    head.append(headCopy, closeBtn);

    const body = el('div', 'adm-drawer-body');
    const errAlert = el('p', 'auth-alert is-warn');
    errAlert.hidden = true;
    body.appendChild(errAlert);

    const grid = el('div', 'adm-field-grid');
    const addField = (id, label, val, opts = {}) => {
      const wrap = el('div', 'adm-field' + (opts.full ? ' is-full' : ''));
      const lbl = el('label', '', label);
      lbl.htmlFor = id;
      const inp = document.createElement('input');
      inp.id = id;
      inp.type = opts.type || 'text';
      if (opts.step) inp.step = opts.step;
      if (opts.maxLength) inp.maxLength = opts.maxLength;
      if (opts.required) inp.required = true;
      inp.value = val !== null && val !== undefined ? String(val) : '';
      wrap.append(lbl, inp);
      grid.appendChild(wrap);
      return inp;
    };

    const fName = addField('dr-ch-name', `${d.fields.name} *`, init.name, { full: true, maxLength: 100, required: true });
    const fPastor = addField('dr-ch-pastor', d.fields.pastorName, init.pastorName, { full: true, maxLength: 80 });
    const fAddr = addField('dr-ch-addr', `${d.fields.address} *`, init.address, { full: true, maxLength: 140, required: true });
    const fCity = addField('dr-ch-city', `${d.fields.city} *`, init.city, { maxLength: 80, required: true });
    const fState = addField('dr-ch-state', d.fields.state, init.state, { maxLength: 60 });
    const fZip = addField('dr-ch-zip', d.fields.postalCode, init.postalCode, { maxLength: 24 });
    const fCountry = addField('dr-ch-country', `${d.fields.country} *`, init.country, { maxLength: 60, required: true });
    const fLat = addField('dr-ch-lat', `${d.lblLat} *`, init.lat, { type: 'number', step: 'any', required: true });
    const fLng = addField('dr-ch-lng', `${d.lblLng} *`, init.lng, { type: 'number', step: 'any', required: true });
    const fPubPhone = addField('dr-ch-pub-phone', d.fields.publicPhone, init.publicPhone, { type: 'tel', maxLength: 40 });
    const fPubWa = addField('dr-ch-pub-wa', d.fields.publicWhatsapp, init.publicWhatsapp, { type: 'tel', maxLength: 40 });
    const fPubEmail = addField('dr-ch-pub-email', d.fields.publicEmail, init.publicEmail, { type: 'email', maxLength: 120 });
    const fPubWeb = addField('dr-ch-pub-web', d.fields.publicWebsite, init.publicWebsite, { type: 'url', maxLength: 240 });
    const fContact = addField('dr-ch-contact', d.lblContactInfo, init.contactInfo, { full: true, maxLength: 160 });
    body.appendChild(grid);

    const mapPreview = el('div', 'adm-map-links');
    const syncMapLinks = () => {
      mapPreview.innerHTML = '';
      const la = Number(fLat.value), ln = Number(fLng.value);
      if (!Number.isFinite(la) || !Number.isFinite(ln) || !fLat.value.trim() || !fLng.value.trim()) return;
      const am = el('a', '', 'Apple Maps ↗'); am.href = `https://maps.apple.com/?ll=${la},${ln}&q=${encodeURIComponent(fName.value || 'Iglesia')}`; am.target = '_blank'; am.rel = 'noopener noreferrer';
      const gm = el('a', '', 'Google Maps ↗'); gm.href = `https://www.google.com/maps/search/?api=1&query=${la},${ln}`; gm.target = '_blank'; gm.rel = 'noopener noreferrer';
      const sv = el('a', '', 'Street View ↗'); sv.href = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${la},${ln}`; sv.target = '_blank'; sv.rel = 'noopener noreferrer';
      mapPreview.append(am, gm, sv);
    };
    fLat.addEventListener('input', syncMapLinks);
    fLng.addEventListener('input', syncMapLinks);
    syncMapLinks();
    body.appendChild(mapPreview);

    // Structured Service Times Builder (exact serializeSchedule parity)
    const schedBox = el('div', 'adm-sched-box');
    const schedHead = el('div', 'adm-sched-head');
    schedHead.appendChild(el('strong', '', d.schedTitle));
    const addSchedBtn = el('button', 'adm-tbl-btn', d.schedAddBtn);
    addSchedBtn.type = 'button';
    schedHead.appendChild(addSchedBtn);
    const schedRowsWrap = el('div', 'adm-list');
    const schedPreview = el('div', 'adm-sched-preview');
    const rawSchedWrap = el('div', 'adm-field');
    const rawSchedLbl = el('label', '', d.schedRawLabel);
    const rawSchedInp = document.createElement('input');
    rawSchedInp.type = 'text';
    rawSchedInp.maxLength = 240;
    rawSchedInp.value = init.serviceTimes;
    rawSchedWrap.append(rawSchedLbl, rawSchedInp);
    rawSchedWrap.hidden = !useRawSched;

    const renderSchedBuilder = () => {
      schedRowsWrap.innerHTML = '';
      if (useRawSched) {
        schedPreview.hidden = true;
        addSchedBtn.hidden = true;
        rawSchedWrap.hidden = false;
        return;
      }
      rawSchedWrap.hidden = true;
      addSchedBtn.hidden = false;
      schedPreview.hidden = false;
      if (!schedEntries.length) {
        schedRowsWrap.appendChild(el('p', 'adm-field-hint', d.schedEmptyHint));
        schedPreview.textContent = '—';
        return;
      }
      schedEntries.forEach((entry, idx) => {
        const r = el('div', 'adm-sched-row');
        const sel = document.createElement('select');
        SCHED_DAYS_ES.forEach((dn, di) => sel.add(new Option(dn, String(di), false, entry.dayIndex === di)));
        sel.addEventListener('change', () => { entry.dayIndex = Number(sel.value); schedPreview.textContent = serializeScheduleEntries(schedEntries) || '—'; });

        const st = document.createElement('input');
        st.type = 'time';
        st.value = schedMinToInputVal(entry.start);
        st.addEventListener('change', () => {
          const m = schedInputValToMin(st.value);
          if (m !== null) entry.start = m;
          schedPreview.textContent = serializeScheduleEntries(schedEntries) || '—';
        });

        const en = document.createElement('input');
        en.type = 'time';
        en.value = schedMinToInputVal(entry.end);
        en.addEventListener('change', () => {
          entry.end = en.value ? schedInputValToMin(en.value) : null;
          schedPreview.textContent = serializeScheduleEntries(schedEntries) || '—';
        });

        const note = document.createElement('input');
        note.type = 'text';
        note.placeholder = d.schedNotePh;
        note.maxLength = 60;
        note.value = entry.note || '';
        note.addEventListener('input', () => {
          entry.note = note.value;
          schedPreview.textContent = serializeScheduleEntries(schedEntries) || '—';
        });

        const rm = el('button', 'adm-sched-rm', '×');
        rm.type = 'button';
        rm.addEventListener('click', () => {
          schedEntries.splice(idx, 1);
          renderSchedBuilder();
        });
        r.append(sel, st, en, note, rm);
        schedRowsWrap.appendChild(r);
      });
      schedPreview.textContent = serializeScheduleEntries(schedEntries) || '—';
    };
    addSchedBtn.addEventListener('click', () => {
      schedEntries.push({ dayIndex: 0, start: 600, end: 720, note: '' });
      renderSchedBuilder();
    });
    schedBox.append(schedHead, schedRowsWrap, schedPreview, rawSchedWrap);
    renderSchedBuilder();
    body.appendChild(schedBox);

    // Editable photos list with drag-and-drop reordering, ← ★ → controls & direct Admin upload
    const photosBox = el('div');
    let dragPhotoIdx = -1;
    const moveAdminPhoto = (from, to) => {
      if (from === to || from < 0 || to < 0 || from >= activePhotos.length || to >= activePhotos.length) return;
      const [picked] = activePhotos.splice(from, 1);
      activePhotos.splice(to, 0, picked);
      renderEditPhotos();
    };
    const renderEditPhotos = () => {
      photosBox.innerHTML = '';
      const headRow = el('div', 'adm-sched-head');
      headRow.appendChild(el('strong', '', `${d.lblPhotosCurrent} (${activePhotos.length}/10)`));
      if (activePhotos.length < 10) {
        const upLabel = document.createElement('label');
        upLabel.className = 'adm-btn-neutral';
        upLabel.style.cursor = 'pointer';
        upLabel.textContent = lang === 'en' ? '+ Add photo' : '+ Subir foto';
        const upInp = document.createElement('input');
        upInp.type = 'file';
        upInp.accept = 'image/jpeg,image/png,image/webp';
        upInp.multiple = true;
        upInp.hidden = true;
        upInp.addEventListener('change', async () => {
          const files = [...(upInp.files || [])].slice(0, 10 - activePhotos.length);
          if (!files.length) return;
          upLabel.textContent = lang === 'en' ? 'Uploading…' : 'Subiendo…';
          try {
            for (const f of files) {
              const b64 = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result || ''));
                reader.onerror = () => reject(new Error('read_err'));
                reader.readAsDataURL(f);
              });
              const r = await window.EBPAuth.apiFetch('/churches/photos/upload', {
                method: 'POST',
                body: { base64: b64 },
              });
              if (r?.ok && r.data?.url && !activePhotos.includes(r.data.url)) {
                activePhotos.push(r.data.url);
              }
            }
          } finally {
            renderEditPhotos();
          }
        });
        upLabel.appendChild(upInp);
        headRow.appendChild(upLabel);
      }
      photosBox.appendChild(headRow);
      if (!activePhotos.length) return;
      const pGrid = el('div', 'adm-photo-edit-grid');
      activePhotos.forEach((url, idx) => {
        if (typeof url !== 'string' || !url.startsWith('https://')) return;
        const item = el('div', 'adm-photo-edit-item');
        item.draggable = activePhotos.length > 1;
        item.style.cursor = activePhotos.length > 1 ? 'grab' : 'default';
        if (idx === 0) item.style.outline = '2px solid #6e1619';
        item.addEventListener('dragstart', e => {
          dragPhotoIdx = idx;
          item.style.opacity = '0.45';
          try { e.dataTransfer.effectAllowed = 'move'; } catch {}
        });
        item.addEventListener('dragend', () => {
          dragPhotoIdx = -1;
          item.style.opacity = '1';
        });
        item.addEventListener('dragover', e => {
          if (dragPhotoIdx >= 0 && dragPhotoIdx !== idx) e.preventDefault();
        });
        item.addEventListener('drop', e => {
          if (dragPhotoIdx >= 0 && dragPhotoIdx !== idx) {
            e.preventDefault();
            const from = dragPhotoIdx;
            dragPhotoIdx = -1;
            moveAdminPhoto(from, idx);
          }
        });
        const img = document.createElement('img');
        img.src = url;
        img.alt = '';
        img.loading = 'lazy';
        img.style.pointerEvents = 'none';
        const num = document.createElement('span');
        num.textContent = idx === 0 ? '★ 1' : String(idx + 1);
        num.style.cssText = `position:absolute;top:5px;left:5px;padding:2px 6px;border-radius:999px;font-size:10.5px;font-weight:700;color:#fff;background:${idx === 0 ? '#6e1619' : 'rgba(0,0,0,0.72)'};`;
        const rm = el('button', 'adm-photo-edit-rm', '×');
        rm.type = 'button';
        rm.addEventListener('click', () => {
          activePhotos.splice(idx, 1);
          renderEditPhotos();
        });
        const bar = document.createElement('div');
        bar.style.cssText = 'position:absolute;left:4px;right:4px;bottom:4px;display:flex;gap:3px;justify-content:center;';
        const mkCtrl = (txt, fn) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = txt;
          b.style.cssText = 'border:0;border-radius:6px;background:rgba(0,0,0,0.74);color:#fff;font-size:11px;font-weight:700;padding:2px 6px;cursor:pointer;';
          b.addEventListener('click', fn);
          return b;
        };
        if (activePhotos.length > 1 && idx > 0) bar.appendChild(mkCtrl('‹', () => moveAdminPhoto(idx, idx - 1)));
        if (idx > 0) bar.appendChild(mkCtrl('★', () => moveAdminPhoto(idx, 0)));
        if (activePhotos.length > 1 && idx < activePhotos.length - 1) bar.appendChild(mkCtrl('›', () => moveAdminPhoto(idx, idx + 1)));
        item.append(img, num, rm, bar);
        pGrid.appendChild(item);
      });
      photosBox.appendChild(pGrid);
    };
    renderEditPhotos();
    body.appendChild(photosBox);

    const foot = el('div', 'adm-drawer-foot');
    if (mode === 'edit' && sourceItem?.id) {
      const delBtn = el('button', 'adm-btn-reject', d.deleteChurchBtn);
      delBtn.type = 'button';
      delBtn.addEventListener('click', async () => {
        if (!window.confirm(d.confirmDeleteChurch)) return;
        delBtn.disabled = true;
        const res = await window.EBPAuth.apiFetch(`/mod/churches/${encodeURIComponent(sourceItem.id)}`, { method: 'DELETE' });
        if (res.ok) {
          closeAdminDrawer();
          admState.churches = admState.churches.filter(x => x.id !== sourceItem.id);
          renderAdminPanel();
          showAdminToast(d.toastDeleted);
          void refreshOverviewQuietly();
        } else {
          errAlert.textContent = d.admActionErr;
          errAlert.hidden = false;
          delBtn.disabled = false;
        }
      });
      foot.appendChild(delBtn);
    }

    const footRight = el('div', 'adm-drawer-foot-right');
    const cancelBtn = el('button', 'adm-btn-neutral', d.cancelBtn);
    cancelBtn.type = 'button';
    cancelBtn.addEventListener('click', closeAdminDrawer);
    const saveLbl = isCreate ? d.drawerCreateBtn : isApproveNew ? d.approveChurch : isUpdate ? d.approveUpdate : d.drawerSaveChurch;
    const saveBtn = el('button', 'adm-btn-primary', saveLbl);
    saveBtn.type = 'submit';
    footRight.append(cancelBtn, saveBtn);
    foot.appendChild(footRight);

    shell.append(head, body, foot);
    shell.addEventListener('submit', async e => {
      e.preventDefault();
      errAlert.hidden = true;
      const latNum = Number(fLat.value);
      const lngNum = Number(fLng.value);
      const cleanName = fName.value.trim();
      const cleanAddr = fAddr.value.trim();
      const cleanCity = fCity.value.trim();
      const cleanCountry = fCountry.value.trim();
      if (!cleanName || !cleanAddr || !cleanCity || !cleanCountry || !Number.isFinite(latNum) || !Number.isFinite(lngNum) || latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) {
        errAlert.textContent = d.drawerInvalidChurch;
        errAlert.hidden = false;
        return;
      }
      const finalServiceTimes = useRawSched ? rawSchedInp.value.trim() : serializeScheduleEntries(schedEntries);
      const payload = {
        name: cleanName,
        pastorName: fPastor.value.trim() || null,
        address: cleanAddr,
        city: cleanCity,
        state: fState.value.trim() || null,
        postalCode: fZip.value.trim() || null,
        country: cleanCountry,
        lat: latNum,
        lng: lngNum,
        serviceTimes: finalServiceTimes || null,
        publicPhone: fPubPhone.value.trim() || null,
        publicWhatsapp: fPubWa.value.trim() || null,
        publicEmail: fPubEmail.value.trim() || null,
        publicWebsite: fPubWeb.value.trim() || null,
        contactInfo: fContact.value.trim() || null,
        photos: activePhotos,
      };
      saveBtn.disabled = true;
      saveBtn.textContent = d.drawerSaving;
      try {
        let res;
        if (isCreate) {
          res = await window.EBPAuth.apiFetch('/mod/churches', { method: 'POST', body: payload });
        } else if (isApproveNew) {
          res = await window.EBPAuth.apiFetch(`/mod/churches/${encodeURIComponent(sourceItem.id)}`, { method: 'PUT', body: { ...payload, approve: true } });
        } else if (isUpdate) {
          const apRes = await window.EBPAuth.apiFetch(`/mod/church-updates/${encodeURIComponent(sourceItem.id)}/approve`, { method: 'POST', body: {} });
          if (!apRes.ok) throw new Error('approve_err');
          res = await window.EBPAuth.apiFetch(`/mod/churches/${encodeURIComponent(sourceItem.churchId)}`, { method: 'PUT', body: payload });
        } else {
          res = await window.EBPAuth.apiFetch(`/mod/churches/${encodeURIComponent(sourceItem.id)}`, { method: 'PUT', body: payload });
        }
        if (!res?.ok) throw new Error('save_err');
        closeAdminDrawer();
        showAdminToast(isCreate || isApproveNew || isUpdate ? d.toastApproved : d.toastSaved);
        await loadAllAdminData();
      } catch {
        errAlert.textContent = d.admActionErr;
        errAlert.hidden = false;
        saveBtn.disabled = false;
        saveBtn.textContent = saveLbl;
      }
    });

    dlg.appendChild(shell);
    dlg.onclick = e => { if (e.target === dlg) closeAdminDrawer(); };
    dlg.showModal();
  }

  function openChoirEditDrawer(choir, mode = 'rename') {
    const dlg = $('adm-drawer');
    if (!dlg || !choir?.slug) return;
    const d = t();
    const isApprove = mode === 'approve';
    dlg.innerHTML = '';
    const shell = el('form', 'adm-drawer-shell');

    const head = el('div', 'adm-drawer-head');
    const headCopy = el('div');
    const h2 = el('h2', '', isApprove ? d.drawerApproveChoir : d.drawerEditChoir);
    h2.id = 'adm-drawer-title';
    headCopy.append(h2, el('p', '', choir.slug));
    const closeBtn = el('button', 'adm-drawer-close', '×');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', closeAdminDrawer);
    head.append(headCopy, closeBtn);

    const body = el('div', 'adm-drawer-body');
    const errAlert = el('p', 'auth-alert is-warn'); errAlert.hidden = true;
    body.appendChild(errAlert);

    const fEsWrap = el('div', 'adm-field');
    fEsWrap.appendChild(el('label', '', d.lblChoirEs));
    const fEs = document.createElement('input');
    fEs.type = 'text'; fEs.maxLength = 60; fEs.required = true; fEs.value = choir.nameEs || '';
    fEsWrap.appendChild(fEs);

    const fEnWrap = el('div', 'adm-field');
    fEnWrap.appendChild(el('label', '', d.lblChoirEn));
    const fEn = document.createElement('input');
    fEn.type = 'text'; fEn.maxLength = 60; fEn.required = true; fEn.value = choir.nameEn || choir.nameEs || '';
    fEnWrap.appendChild(fEn);
    body.append(fEsWrap, fEnWrap);

    const foot = el('div', 'adm-drawer-foot');
    const footRight = el('div', 'adm-drawer-foot-right');
    const cancelBtn = el('button', 'adm-btn-neutral', d.cancelBtn); cancelBtn.type = 'button'; cancelBtn.addEventListener('click', closeAdminDrawer);
    const saveLbl = isApprove ? d.approveChoir : d.drawerSaveChurch;
    const saveBtn = el('button', 'adm-btn-primary', saveLbl); saveBtn.type = 'submit';
    footRight.append(cancelBtn, saveBtn);
    foot.appendChild(footRight);

    shell.append(head, body, foot);
    shell.addEventListener('submit', async e => {
      e.preventDefault();
      const nameEs = fEs.value.trim(), nameEn = fEn.value.trim();
      if (nameEs.length < 2 || nameEn.length < 2) {
        errAlert.textContent = d.admActionErr; errAlert.hidden = false; return;
      }
      saveBtn.disabled = true; saveBtn.textContent = d.drawerSaving;
      const endpoint = isApprove
        ? `/mod/choirs/${encodeURIComponent(choir.slug)}/approve`
        : `/mod/choirs/${encodeURIComponent(choir.slug)}`;
      const res = await window.EBPAuth.apiFetch(endpoint, {
        method: isApprove ? 'POST' : 'PUT',
        body: { nameEs, nameEn },
      });
      if (res.ok) {
        closeAdminDrawer();
        showAdminToast(isApprove ? d.toastApproved : d.toastSaved);
        await loadAllAdminData();
      } else {
        errAlert.textContent = d.admActionErr; errAlert.hidden = false;
        saveBtn.disabled = false; saveBtn.textContent = saveLbl;
      }
    });

    dlg.appendChild(shell);
    dlg.onclick = e => { if (e.target === dlg) closeAdminDrawer(); };
    dlg.showModal();
  }

  async function openRepertoireDrawer(choir) {
    const dlg = $('adm-drawer');
    if (!dlg || !choir?.slug) return;
    const d = t();
    dlg.innerHTML = '';
    const shell = el('form', 'adm-drawer-shell');

    const head = el('div', 'adm-drawer-head');
    const headCopy = el('div');
    const h2 = el('h2', '', `${d.drawerRepTitle} · ${choir.nameEs || choir.slug}`);
    h2.id = 'adm-drawer-title';
    headCopy.append(h2, el('p', '', choir.slug));
    const closeBtn = el('button', 'adm-drawer-close', '×');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', closeAdminDrawer);
    head.append(headCopy, closeBtn);

    const body = el('div', 'adm-drawer-body');
    const errAlert = el('p', 'auth-alert is-warn'); errAlert.hidden = true;
    body.appendChild(errAlert);

    const fTitleWrap = el('div', 'adm-field');
    fTitleWrap.appendChild(el('label', '', d.lblRepTitle));
    const fTitle = document.createElement('input');
    fTitle.type = 'text'; fTitle.maxLength = 100; fTitle.required = true;
    fTitleWrap.appendChild(fTitle);

    const fNotesWrap = el('div', 'adm-field');
    fNotesWrap.appendChild(el('label', '', d.lblRepNotes));
    const fNotes = document.createElement('textarea');
    fNotes.maxLength = 1000;
    fNotesWrap.appendChild(fNotes);

    const fHymnsWrap = el('div', 'adm-field');
    fHymnsWrap.appendChild(el('label', '', d.lblRepHymns));
    const fHymns = document.createElement('textarea');
    fHymns.placeholder = '1, 24, 364, E12';
    fHymnsWrap.append(fHymns, el('p', 'adm-field-hint', d.repHymnsHint));

    const previewChips = el('div', 'adm-rep-hymns-preview');
    const parseRepIds = raw => {
      const tokens = String(raw || '').split(/[\n,;]+/).flatMap(part => {
        const trimmed = part.trim();
        if (!trimmed) return [];
        if (/^(E)?\d{1,4}\s+[AB]$/i.test(trimmed)) return [trimmed.replace(/\s+/g, ' ').toUpperCase()];
        return trimmed.split(/\s+/).filter(Boolean);
      });
      const out = [];
      for (const tok of tokens) {
        const clean = tok.replace(/^#/, '').trim().toUpperCase();
        if (/^(E)?\d{1,4}( [AB])?$/.test(clean) && !out.includes(clean)) out.push(clean);
      }
      return out.slice(0, 100);
    };
    const renderPreview = () => {
      previewChips.innerHTML = '';
      parseRepIds(fHymns.value).forEach(id => {
        const info = lookupHymn(id);
        previewChips.appendChild(el('span', 'adm-chip', info?.title ? `${id} · ${info.title}` : id));
      });
    };
    fHymns.addEventListener('input', renderPreview);
    body.append(fTitleWrap, fNotesWrap, fHymnsWrap, previewChips);

    const foot = el('div', 'adm-drawer-foot');
    const footRight = el('div', 'adm-drawer-foot-right');
    const cancelBtn = el('button', 'adm-btn-neutral', d.cancelBtn); cancelBtn.type = 'button'; cancelBtn.addEventListener('click', closeAdminDrawer);
    const saveBtn = el('button', 'adm-btn-primary', d.drawerSaveChurch); saveBtn.type = 'submit';
    footRight.append(cancelBtn, saveBtn);
    foot.appendChild(footRight);

    shell.append(head, body, foot);
    shell.addEventListener('submit', async e => {
      e.preventDefault();
      errAlert.hidden = true;
      const title = fTitle.value.trim();
      const hymnIds = parseRepIds(fHymns.value);
      if (!title || !hymnIds.length) {
        errAlert.textContent = d.repInvalid; errAlert.hidden = false; return;
      }
      saveBtn.disabled = true; saveBtn.textContent = d.drawerSaving;
      const res = await window.EBPAuth.apiFetch('/mod/choirs/repertoire', {
        method: 'PUT',
        body: { choir: choir.slug, title, notes: fNotes.value.trim(), hymnIds },
      });
      if (res.ok) {
        closeAdminDrawer();
        showAdminToast(d.toastSaved);
      } else {
        errAlert.textContent = d.admActionErr; errAlert.hidden = false;
        saveBtn.disabled = false; saveBtn.textContent = d.drawerSaveChurch;
      }
    });

    dlg.appendChild(shell);
    dlg.onclick = e => { if (e.target === dlg) closeAdminDrawer(); };
    dlg.showModal();

    // Load current repertoire if any
    try {
      const res = await window.EBPAuth.apiFetch(`/choirs/repertoire?choir=${encodeURIComponent(choir.slug)}`);
      const curRep = res.ok && Array.isArray(res.data?.repertoires) ? res.data.repertoires[0] : null;
      if (curRep) {
        fTitle.value = curRep.title || '';
        fNotes.value = curRep.notes || '';
        fHymns.value = Array.isArray(curRep.hymnIds) ? curRep.hymnIds.join(', ') : '';
        renderPreview();
      }
    } catch {}
  }

  function getActiveKbItems() {
    const pane = $(`adm-pane-${admTab}`);
    if (!pane || pane.hidden) return [];
    return [...pane.querySelectorAll('.adm-card, .adm-reaction-row')];
  }

  function applyKbFocus(idx) {
    const items = getActiveKbItems();
    items.forEach(elNode => elNode.classList.remove('is-kb-focus'));
    if (!items.length || idx < 0) { kbFocusIndex = -1; return; }
    kbFocusIndex = Math.max(0, Math.min(items.length - 1, idx));
    const target = items[kbFocusIndex];
    target.classList.add('is-kb-focus');
    target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function handleAdminKeydown(e) {
    if (wsTab !== 'admin' || !window.EBPAuth?.isAdmin?.()) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const key = e.key;
    if (key === '?') {
      e.preventDefault();
      openShortcutsDialog();
      return;
    }
    if (key === 'Escape') {
      if (bulkSelection.size) { e.preventDefault(); clearBulkSelection(true); return; }
      if (kbFocusIndex >= 0) { e.preventDefault(); applyKbFocus(-1); return; }
      return;
    }
    const items = getActiveKbItems();
    if (!items.length) return;
    if (key === 'j' || key === 'J' || key === 'ArrowDown') {
      e.preventDefault();
      applyKbFocus(kbFocusIndex < 0 ? 0 : kbFocusIndex + 1);
    } else if (key === 'k' || key === 'K' || key === 'ArrowUp') {
      e.preventDefault();
      applyKbFocus(kbFocusIndex <= 0 ? 0 : kbFocusIndex - 1);
    } else if (kbFocusIndex >= 0 && items[kbFocusIndex]) {
      const activeCard = items[kbFocusIndex];
      if (key === 'a' || key === 'A') {
        const b = activeCard.querySelector('[data-kb-approve]');
        if (b && !b.disabled) { e.preventDefault(); b.click(); }
      } else if (key === 'r' || key === 'R') {
        const b = activeCard.querySelector('[data-kb-reject]');
        if (b && !b.disabled) { e.preventDefault(); b.click(); }
      } else if (key === 'e' || key === 'E') {
        const b = activeCard.querySelector('[data-kb-edit]');
        if (b && !b.disabled) { e.preventDefault(); b.click(); }
      }
    }
  }

  async function loadAllAdminData() {
    if (!window.EBPAuth?.isAdmin?.()) return;
    showAlert($('adm-status'), t().admLoading, '');
    try {
      const [ov, recentU, up, ch, cho, rep, fb, react, devRes] = await Promise.all([
        window.EBPAuth.apiFetch('/mod/overview'),
        window.EBPAuth.apiFetch('/mod/users?filter=recent'),
        window.EBPAuth.apiFetch('/mod/church-updates'),
        window.EBPAuth.apiFetch('/mod/churches'),
        window.EBPAuth.apiFetch('/mod/choirs'),
        window.EBPAuth.apiFetch('/mod/reports?status=open'),
        window.EBPAuth.apiFetch('/mod/feedback'),
        window.EBPAuth.apiFetch('/mod/hymns/reactions'),
        window.EBPAuth.listTrustedDevices ? window.EBPAuth.listTrustedDevices() : Promise.resolve({ ok: false, devices: [] }),
      ]);
      if ([ov, recentU, up, ch, cho, rep, fb, react].some(r => r.status === 401 || r.status === 403)) {
        showAlert($('adm-status'), t().admLoadErr, 'warn');
        return;
      }
      admState.overview = ov.ok ? ov.data : null;
      admState.recentUsers = recentU.ok && Array.isArray(recentU.data?.users) ? recentU.data.users : [];
      if (usrFilter === 'recent' && !usrQuery.trim()) {
        admState.users = admState.recentUsers;
      }
      admState.updates = up.ok && Array.isArray(up.data?.updates) ? up.data.updates : [];
      admState.churches = ch.ok && Array.isArray(ch.data?.churches) ? ch.data.churches : [];
      admState.choirs = cho.ok && Array.isArray(cho.data?.choirs) ? cho.data.choirs : [];
      admState.reports = rep.ok && Array.isArray(rep.data?.reports) ? rep.data.reports : [];
      admState.feedback = fb.ok && Array.isArray(fb.data?.feedback) ? fb.data.feedback : [];
      admState.reactions = react.ok && Array.isArray(react.data?.hymns) ? react.data.hymns : [];
      admState.trustedDevices = devRes?.ok && Array.isArray(devRes.devices) ? devRes.devices : [];
      if (devRes?.maxDevices) admState.maxTrustedDevices = devRes.maxDevices;
      admLastUpdatedTs = Date.now();
      showAlert($('adm-status'), '');
      if (admTab === 'accounts' && (usrFilter !== 'recent' || usrQuery.trim())) {
        await loadAdminUsers();
      }
      if (admTab === 'comments' && cmtFilter !== 'reports') {
        await loadAdminComments();
      }
      renderAdminPanel();
    } catch {
      showAlert($('adm-status'), t().admLoadErr, 'warn');
    }
  }

  async function loadAdminUsers() {
    if (!window.EBPAuth?.isAdmin?.()) return;
    const qs = new URLSearchParams({ filter: usrFilter });
    if (usrQuery.trim()) qs.set('q', usrQuery.trim().slice(0, 100));
    const res = await window.EBPAuth.apiFetch(`/mod/users?${qs.toString()}`);
    if (res.ok && Array.isArray(res.data?.users)) {
      admState.users = res.data.users;
    }
    renderAdminAccounts();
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
    if (cmtUserFilter?.id) qs.set('userId', cmtUserFilter.id);
    const res = await window.EBPAuth.apiFetch(`/mod/comments?${qs.toString()}`);
    if (res.ok && Array.isArray(res.data?.comments)) {
      admState.comments = res.data.comments;
    }
    renderAdminComments();
  }

  async function runAdminMutation(path, method, buttons, afterFn, bodyOverride, toastOpts = null) {
    buttons.forEach(b => { b.disabled = true; });
    try {
      const res = await window.EBPAuth.apiFetch(path, {
        method,
        body: bodyOverride !== undefined ? bodyOverride : (method === 'POST' ? {} : undefined),
      });
      if (!res.ok) throw new Error('err');
      showAdminToast(toastOpts?.msg || t().admActionOk, toastOpts || {});
      await (afterFn ? afterFn() : loadAllAdminData());
    } catch {
      showAdminToast(t().admActionErr, { kind: 'warn' });
      buttons.forEach(b => { b.disabled = false; });
    }
  }

  function trustedDeviceIconSvg(deviceType) {
    if (deviceType === 'phone') {
      return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg>';
    }
    if (deviceType === 'tablet') {
      return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2.5"/><path d="M11 18h2"/></svg>';
    }
    if (deviceType === 'laptop') {
      return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>';
  }

  function renderAdminTrustedDevices() {
    const card = $('adm-trusted-devices-card');
    if (!card || !window.EBPAuth?.isAdmin?.()) return;
    const d = t();
    const devices = Array.isArray(admState.trustedDevices) ? admState.trustedDevices : [];
    const maxDev = admState.maxTrustedDevices || 5;
    const currentTrusted = Boolean(window.EBPAuth.isTrustedAdminDevice?.() || devices.some(x => x.isCurrent));

    card.innerHTML = '';
    const head = el('div', 'adm-surface-head');
    head.appendChild(el('h3', '', `${d.devTitle} (${devices.length}/${maxDev})`));
    if (devices.filter(x => !x.isCurrent).length > 0) {
      const revOthers = el('button', 'adm-btn-neutral', d.devRevokeOthers);
      revOthers.type = 'button';
      revOthers.addEventListener('click', async () => {
        if (!window.confirm(d.devRevokeOthersConfirm)) return;
        revOthers.disabled = true;
        const r = await window.EBPAuth.revokeOtherTrustedDevices();
        if (r?.ok) {
          showAlert($('adm-status'), d.devRevokedToast, 'success');
          await loadAllAdminData();
        } else {
          showAlert($('adm-status'), d.admActionErr, 'warn');
          revOthers.disabled = false;
        }
      });
      head.appendChild(revOthers);
    }
    card.appendChild(head);
    card.appendChild(el('p', 'adm-dev-lead', d.devLead));

    // Inline "Trust this device" box when current browser is not yet trusted
    if (!currentTrusted) {
      const box = el('div', 'adm-dev-trust-box');
      if (devices.length >= maxDev) {
        box.appendChild(el('p', 'adm-dev-hint', d.devMaxReached));
      } else {
        const defaults = window.EBPAuth.detectDeviceDefaults?.() || { label: 'Mi PC', deviceType: 'desktop' };
        let chosenType = defaults.deviceType || 'desktop';

        const row1 = el('div', 'adm-dev-trust-row');
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'adm-dev-input';
        input.maxLength = 60;
        input.value = defaults.label || '';
        input.placeholder = d.devTrustPlaceholder;
        input.setAttribute('aria-label', d.devTrustPlaceholder);

        const trustBtn = el('button', 'adm-btn-approve', d.devTrustBtn);
        trustBtn.type = 'button';
        row1.append(input, trustBtn);

        const typeGroup = el('div', 'adm-dev-type-group');
        ['desktop', 'laptop', 'phone', 'tablet'].forEach(tk => {
          const tb = el('button', 'adm-dev-type-btn' + (tk === chosenType ? ' is-active' : ''), d.devTypes[tk] || tk);
          tb.type = 'button';
          tb.addEventListener('click', () => {
            chosenType = tk;
            typeGroup.querySelectorAll('.adm-dev-type-btn').forEach(b => b.classList.remove('is-active'));
            tb.classList.add('is-active');
          });
          typeGroup.appendChild(tb);
        });

        trustBtn.addEventListener('click', async () => {
          const cleanLbl = input.value.trim();
          if (cleanLbl.length < 2) {
            input.focus();
            return;
          }
          trustBtn.disabled = true;
          trustBtn.textContent = d.devTrusting;
          const res = await window.EBPAuth.trustCurrentDevice({ label: cleanLbl, deviceType: chosenType });
          if (res?.ok) {
            showAlert($('adm-status'), d.devTrustedToast, 'success');
            await loadAllAdminData();
          } else {
            showAlert($('adm-status'), res?.error === 'max_trusted_devices' ? d.devMaxReached : d.admActionErr, 'warn');
            trustBtn.disabled = false;
            trustBtn.textContent = d.devTrustBtn;
          }
        });

        box.append(row1, typeGroup, el('p', 'adm-dev-hint', d.devMultiHint));
      }
      card.appendChild(box);
    } else {
      card.appendChild(el('p', 'adm-dev-hint', d.devMultiHint));
    }

    const list = el('div', 'adm-dev-list');
    if (currentTrusted) list.style.marginTop = '12px';

    if (!devices.length) {
      list.appendChild(el('p', 'adm-empty', d.devEmpty));
    } else {
      devices.forEach(dev => {
        const row = el('div', 'adm-dev-row' + (dev.isCurrent ? ' is-current' : ''));
        const main = el('div', 'adm-dev-main');
        const ico = el('div', 'adm-dev-ico');
        ico.innerHTML = trustedDeviceIconSvg(dev.deviceType);

        const info = el('div', 'adm-dev-info');
        const titleLine = el('div', 'adm-dev-title-line');
        titleLine.appendChild(el('strong', '', dev.label));
        titleLine.appendChild(el('span', 'adm-chip', d.devTypes[dev.deviceType] || dev.deviceType));
        if (dev.isCurrent) {
          const curChip = el('span', 'adm-chip is-green');
          curChip.append(el('span', 'adm-live-dot'), document.createTextNode(d.devCurrentBadge));
          titleLine.appendChild(curChip);
        }
        const metaParts = [
          dev.browserHint || null,
          dev.lastSeenAt ? `${d.devLastSeen}: ${fmtRelative(dev.lastSeenAt)}` : null,
          dev.expiresAt ? `${d.devExpires}: ${new Date(dev.expiresAt).toLocaleDateString(getLang() === 'en' ? 'en-US' : 'es-MX', { month: 'short', day: 'numeric', year: 'numeric' })}` : null,
        ].filter(Boolean);
        info.append(titleLine, el('div', 'adm-dev-meta', metaParts.join(' · ')));
        main.append(ico, info);

        const actions = el('div', 'adm-dev-actions');
        const renBtn = el('button', 'adm-btn-neutral', d.devRename);
        renBtn.type = 'button';
        renBtn.addEventListener('click', async () => {
          const next = window.prompt(d.devRenamePrompt, dev.label);
          if (!next || next.trim().length < 2 || next.trim() === dev.label) return;
          renBtn.disabled = true;
          const r = await window.EBPAuth.renameTrustedDevice(dev.id, { label: next.trim() });
          if (r?.ok) {
            showAlert($('adm-status'), d.admActionOk, 'success');
            await loadAllAdminData();
          } else {
            showAlert($('adm-status'), d.admActionErr, 'warn');
            renBtn.disabled = false;
          }
        });

        const revBtn = el('button', 'adm-btn-reject', d.devRevoke);
        revBtn.type = 'button';
        revBtn.addEventListener('click', async () => {
          if (!window.confirm(d.devRevokeConfirm)) return;
          revBtn.disabled = true;
          const r = await window.EBPAuth.revokeTrustedDevice(dev.id);
          if (r?.ok) {
            if (r.revokedCurrent) {
              render();
              return;
            }
            showAlert($('adm-status'), d.devRevokedToast, 'success');
            await loadAllAdminData();
          } else {
            showAlert($('adm-status'), d.admActionErr, 'warn');
            revBtn.disabled = false;
          }
        });

        actions.append(renBtn, revBtn);
        row.append(main, actions);
        list.appendChild(row);
      });
    }
    card.appendChild(list);
  }

  function renderAdminAccounts() {
    const d = t();
    const list = $('adm-list-accounts');
    if (!list) return;
    list.innerHTML = '';

    document.querySelectorAll('[data-usr-filter]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.usrFilter === usrFilter);
    });
    document.querySelectorAll('[data-usr-view]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.usrView === usrView);
    });
    const searchEl = $('adm-usr-search');
    if (searchEl) searchEl.placeholder = d.usrSearchPh;

    if (!admState.users.length) {
      list.appendChild(el('p', 'adm-empty', d.emptyAccounts));
      return;
    }

    const meId = window.EBPAuth.getUser()?.id;
    const openMemberComments = u => {
      if (!u?.id) return;
      cmtUserFilter = { id: u.id, name: u.name || u.email || 'Miembro' };
      cmtFilter = 'active';
      cmtQuery = '';
      if ($('adm-cmt-search')) $('adm-cmt-search').value = '';
      setAdminSection('comments');
      void loadAdminComments();
    };

    if (usrView === 'table') {
      const wrap = el('div', 'adm-table-wrap');
      const tbl = el('table', 'adm-table');
      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      [d.colMember, d.colAuth, d.colStatus, d.colMinistry, d.colActions].forEach(lbl => hr.appendChild(el('th', '', lbl)));
      thead.appendChild(hr);
      tbl.appendChild(thead);
      const tbody = document.createElement('tbody');
      admState.users.forEach(u => {
        const tr = document.createElement('tr');
        const tdUser = document.createElement('td');
        const uCell = el('div', 'adm-tbl-user');
        const av = el('div', 'adm-tbl-av');
        if (typeof u.avatarUrl === 'string' && u.avatarUrl.startsWith(window.EBPAuth.AVATAR_CDN_PREFIX)) {
          const img = document.createElement('img');
          img.src = u.avatarUrl;
          img.alt = '';
          img.referrerPolicy = 'no-referrer';
          av.appendChild(img);
        } else {
          av.textContent = (u.initials || 'U').slice(0, 2).toUpperCase();
        }
        const uInfo = el('div');
        uInfo.append(el('span', 'adm-tbl-name', u.name || u.email), el('span', 'adm-tbl-sub', u.email || ''));
        uCell.append(av, uInfo);
        tdUser.appendChild(uCell);

        const authParts = [];
        if (Array.isArray(u.providers)) {
          if (u.providers.includes('apple')) authParts.push('Apple');
          if (u.providers.includes('google')) authParts.push('Google');
        }
        if (u.hasPassword || !authParts.length) authParts.push(d.provEmailChip);
        const tdAuth = document.createElement('td');
        tdAuth.append(el('span', 'adm-tbl-name', authParts.join(' · ')), el('span', 'adm-tbl-sub', fmtRelative(u.lastLoginAt)));

        const tdStatus = document.createElement('td');
        const sChips = el('div', 'adm-chips');
        if (u.suspended_at) sChips.appendChild(el('span', 'adm-chip is-warn', d.usrFilterSuspended));
        if (u.activeSessions > 0) {
          const sc = el('span', 'adm-chip is-green');
          sc.append(el('span', 'adm-live-dot'), document.createTextNode(String(u.activeSessions)));
          sChips.appendChild(sc);
        }
        sChips.appendChild(el('span', 'adm-chip' + (u.emailVerified ? ' is-green' : ''), u.emailVerified ? '✓' : '—'));
        tdStatus.appendChild(sChips);

        const tdMin = document.createElement('td');
        const minLine = [u.ministry ? ministryLabel(u.ministry) : null, u.choir ? choirLabel(u.choir) : null].filter(Boolean).join(' · ') || '—';
        const chLine = u.churchName ? churchDisplayName(u.churchName) : (u.location || '—');
        tdMin.append(el('span', 'adm-tbl-name', minLine), el('span', 'adm-tbl-sub', `${chLine} · ${u.commentsCount || 0} cmt`));

        const tdActs = document.createElement('td');
        const acts = el('div', 'adm-tbl-acts');
        if (u.id) {
          const cBtn = el('button', 'adm-tbl-btn', d.actViewComments); cBtn.type = 'button';
          cBtn.addEventListener('click', () => openMemberComments(u));
          acts.appendChild(cBtn);
          if (VALID_USER_ID_RE.test(u.id)) {
            const pLink = el('a', 'adm-tbl-btn', d.actViewProfile);
            pLink.href = `/member/?id=${encodeURIComponent(u.id)}`;
            pLink.target = '_blank'; pLink.rel = 'noopener noreferrer';
            acts.appendChild(pLink);
          }
        }
        if (u.id && u.id !== meId) {
          if (u.ministry === 'obispo') {
            const obBtn = el('button', 'adm-tbl-btn', u.badgeVerified ? d.actRevokeObispo : d.actVerifyObispo); obBtn.type = 'button';
            obBtn.addEventListener('click', () => runAdminMutation(`/mod/users/${encodeURIComponent(u.id)}/verify-obispo`, 'POST', [obBtn], () => Promise.all([loadAdminUsers(), refreshOverviewQuietly()]), { verified: !u.badgeVerified }));
            acts.appendChild(obBtn);
          }
          const suspBtn = el('button', 'adm-tbl-btn' + (u.suspended_at ? '' : ' is-danger'), u.suspended_at ? d.restoreUser : d.suspendUser);
          suspBtn.type = 'button';
          suspBtn.addEventListener('click', () => {
            if (!u.suspended_at && !window.confirm(d.confirmSuspend)) return;
            void runAdminMutation(`/mod/users/${encodeURIComponent(u.id)}/${u.suspended_at ? 'restore' : 'suspend'}`, 'POST', [suspBtn], () => Promise.all([loadAdminUsers(), refreshOverviewQuietly()]));
          });
          acts.appendChild(suspBtn);
        }
        tdActs.appendChild(acts);

        tr.append(tdUser, tdAuth, tdStatus, tdMin, tdActs);
        tbody.appendChild(tr);
      });
      tbl.appendChild(tbody);
      wrap.appendChild(tbl);
      list.appendChild(wrap);
      return;
    }

    admState.users.forEach(u => {
      const card = el('article', 'adm-card');
      const head = el('div', 'adm-card-head');

      const left = el('div', 'adm-user-head-left');
      const av = el('div', 'adm-user-av');
      if (typeof u.avatarUrl === 'string' && u.avatarUrl.startsWith(window.EBPAuth.AVATAR_CDN_PREFIX)) {
        const img = document.createElement('img');
        img.src = u.avatarUrl;
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        av.appendChild(img);
      } else {
        av.textContent = (u.initials || 'U').slice(0, 2).toUpperCase();
      }
      const meta = el('div');
      meta.appendChild(el('h3', 'adm-card-title', u.name || u.email));
      meta.appendChild(el('p', 'adm-card-meta', u.email || ''));
      left.append(av, meta);

      const chips = el('div', 'adm-chips');
      if (u.role === 'admin') chips.appendChild(el('span', 'adm-chip is-warn', d.adminBadge));
      if (u.suspended_at) chips.appendChild(el('span', 'adm-chip is-warn', d.usrFilterSuspended));
      if (u.badgeVerified) chips.appendChild(el('span', 'adm-chip is-green', `${ministryLabel('obispo')} ✓`));
      else if (u.ministry === 'obispo') chips.appendChild(el('span', 'adm-chip is-warn', d.usrFilterObispo));

      if (u.activeSessions > 0) {
        const sc = el('span', 'adm-chip is-green');
        sc.append(el('span', 'adm-live-dot'), document.createTextNode(d.activeSessBadge(u.activeSessions)));
        chips.appendChild(sc);
      } else {
        chips.appendChild(el('span', 'adm-chip', d.noSessBadge));
      }

      chips.appendChild(el('span', 'adm-chip' + (u.emailVerified ? ' is-green' : ''), u.emailVerified ? d.verifiedPill : d.unverifiedPill));

      head.append(left, chips);
      card.appendChild(head);

      // Login methods & profile facts grid
      const facts = el('div', 'adm-user-facts');
      const authParts = [];
      if (Array.isArray(u.providers)) {
        if (u.providers.includes('apple')) authParts.push('Apple');
        if (u.providers.includes('google')) authParts.push('Google');
      }
      if (u.hasPassword || !authParts.length) authParts.push(d.provEmailChip);

      const factItems = [
        [d.lblAuthVia, authParts.join(' · ')],
        [d.lblLastLogin, fmtRelative(u.lastLoginAt)],
        [d.lblJoined, fmtDate(u.createdAt) || '—'],
        [d.lblLastSync, u.lastSyncAt ? fmtRelative(u.lastSyncAt) : d.neverLbl],
        [d.lblMinistry, u.ministry ? ministryLabel(u.ministry) : '—'],
        [d.lblChoir, u.choir ? choirLabel(u.choir) : '—'],
        [d.lblChurch, u.churchName ? churchDisplayName(u.churchName) : (u.location || '—')],
        [d.lblCommentsCnt, `${u.commentsCount || 0} · UGC ${u.ugcTermsAccepted ? '✓' : '—'}`],
      ];
      factItems.forEach(([lbl, val]) => {
        const cell = el('div', 'adm-fact-cell');
        cell.append(el('span', '', lbl), el('strong', '', val));
        facts.appendChild(cell);
      });
      card.appendChild(facts);

      const actions = el('div', 'adm-actions');
      if (u.id) {
        const viewCmtBtn = el('button', 'adm-btn-neutral', `${d.actViewComments}${u.commentsCount ? ` (${u.commentsCount})` : ''}`);
        viewCmtBtn.type = 'button';
        viewCmtBtn.addEventListener('click', () => openMemberComments(u));
        actions.appendChild(viewCmtBtn);
        if (VALID_USER_ID_RE.test(u.id)) {
          const profLink = el('a', 'adm-btn-neutral', d.actViewProfile);
          profLink.href = `/member/?id=${encodeURIComponent(u.id)}`;
          profLink.target = '_blank'; profLink.rel = 'noopener noreferrer';
          actions.appendChild(profLink);
        }
      }
      if (u.id && u.id !== meId) {
        if (!u.emailVerified) {
          const vBtn = el('button', 'adm-btn-approve', d.actVerifyEmail); vBtn.type = 'button';
          vBtn.addEventListener('click', () => runAdminMutation(`/mod/users/${encodeURIComponent(u.id)}/verify-email`, 'POST', [vBtn], () => Promise.all([loadAdminUsers(), refreshOverviewQuietly()])));
          actions.appendChild(vBtn);
        }
        if (u.ministry === 'obispo') {
          const obBtn = el('button', u.badgeVerified ? 'adm-btn-neutral' : 'adm-btn-approve', u.badgeVerified ? d.actRevokeObispo : d.actVerifyObispo);
          obBtn.type = 'button';
          obBtn.addEventListener('click', () => runAdminMutation(`/mod/users/${encodeURIComponent(u.id)}/verify-obispo`, 'POST', [obBtn], () => Promise.all([loadAdminUsers(), refreshOverviewQuietly()]), { verified: !u.badgeVerified }));
          actions.appendChild(obBtn);
        }
        if (u.activeSessions > 0) {
          const revBtn = el('button', 'adm-btn-neutral', d.actRevokeSessions); revBtn.type = 'button';
          revBtn.addEventListener('click', () => {
            if (!window.confirm(d.confirmRevokeSessions)) return;
            void runAdminMutation(`/mod/users/${encodeURIComponent(u.id)}/revoke-sessions`, 'POST', [revBtn], () => Promise.all([loadAdminUsers(), refreshOverviewQuietly()]));
          });
          actions.appendChild(revBtn);
        }
        if (u.avatarUrl) {
          const avBtn = el('button', 'adm-btn-neutral', d.actClearAvatar); avBtn.type = 'button';
          avBtn.addEventListener('click', () => runAdminMutation(`/mod/users/${encodeURIComponent(u.id)}/clear-avatar`, 'POST', [avBtn], () => loadAdminUsers()));
          actions.appendChild(avBtn);
        }
        const suspBtn = el('button', u.suspended_at ? 'adm-btn-approve' : 'adm-btn-reject', u.suspended_at ? d.restoreUser : d.suspendUser);
        suspBtn.type = 'button';
        suspBtn.addEventListener('click', () => {
          if (!u.suspended_at && !window.confirm(d.confirmSuspend)) return;
          void runAdminMutation(`/mod/users/${encodeURIComponent(u.id)}/${u.suspended_at ? 'restore' : 'suspend'}`, 'POST', [suspBtn], () => Promise.all([loadAdminUsers(), refreshOverviewQuietly()]));
        });
        actions.appendChild(suspBtn);
      }
      if (actions.children.length) card.appendChild(actions);

      list.appendChild(card);
    });
  }

  function renderAdminPanel() {
    const d = t();
    const ov = admState.overview || {};
    const pendingUpdates = admState.updates.filter(u => u.status === 'pending');
    const pendingChurches = admState.churches.filter(c => c.status === 'pending');
    const approvedChurchesList = admState.churches.filter(c => c.status === 'approved');
    const pendingChoirs = admState.choirs.filter(c => c.status === 'pending');
    const openReports = admState.reports;
    const feedbackItems = admState.feedback;
    const pendingObispo = Number(ov.pendingObispo || 0);

    const setBadge = (id, count, muted = false) => {
      const node = $(id);
      if (!node) return;
      node.textContent = String(count);
      node.classList.toggle('is-zero', count === 0);
      node.classList.toggle('is-muted', muted);
    };
    setBadge('adm-cnt-accounts', ov.totalUsers ?? admState.recentUsers.length, true);
    setBadge('adm-cnt-updates', pendingUpdates.length, false);
    setBadge('adm-cnt-churches', pendingChurches.length, false);
    setBadge('adm-cnt-choirs', pendingChoirs.length, false);
    setBadge('adm-cnt-reports', openReports.length, false);
    setBadge('adm-cnt-feedback', feedbackItems.length, false);
    setBadge('adm-cnt-reactions', admState.reactions.length, true);

    const totalPending = pendingUpdates.length + pendingChurches.length + pendingChoirs.length + openReports.length + feedbackItems.length + pendingObispo;
    const dot = $('ws-admin-pending-dot');
    dot.textContent = String(totalPending);
    dot.hidden = totalPending === 0;

    const titles = {
      overview: d.admTabOverview,
      accounts: d.admTabAccounts,
      updates: d.admTabUpdates,
      churches: d.admTabChurches,
      choirs: d.admTabChoirs,
      comments: d.admTabComments,
      feedback: d.admTabFeedback,
      reactions: d.admTabReactions,
    };
    if ($('adm-section-title')) $('adm-section-title').textContent = titles[admTab] || d.admTabOverview;
    if ($('adm-session-note')) {
      $('adm-session-note').textContent = window.EBPAuth?.isTrustedAdminDevice?.()
        ? d.admSessionTrusted
        : d.admSessionNote;
    }
    if ($('adm-last-updated')) {
      $('adm-last-updated').textContent = admLastUpdatedTs ? `${d.admUpdatedPrefix} ${fmtDate(admLastUpdatedTs)}` : '';
    }

    document.querySelectorAll('[data-adm-tab]').forEach(btn => {
      const on = btn.dataset.admTab === admTab;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-current', on ? 'page' : 'false');
    });
    VALID_ADMIN_TABS.forEach(k => {
      const pane = $(`adm-pane-${k}`);
      if (pane) pane.hidden = admTab !== k;
    });

    // 1. Overview (Urgent Strip + KPIs + Provider Breakdown + Recent Logins)
    const urgStrip = $('adm-urgent-strip');
    if (urgStrip) {
      urgStrip.innerHTML = '';
      const urgentItems = [
        [d.urgUpdates, pendingUpdates.length, () => setAdminSection('updates')],
        [d.urgChurches, pendingChurches.length, () => { chFilter = 'pending'; setAdminSection('churches'); }],
        [d.urgReports, openReports.length, () => { cmtFilter = 'reports'; setAdminSection('comments'); }],
        [d.urgObispo, pendingObispo, () => { usrFilter = 'pending_obispo'; setAdminSection('accounts'); void loadAdminUsers(); }],
        [d.urgChoirs, pendingChoirs.length, () => setAdminSection('choirs')],
        [d.urgFeedback, feedbackItems.length, () => setAdminSection('feedback')],
      ].filter(([, count]) => count > 0);
      urgStrip.hidden = urgentItems.length === 0;
      urgentItems.forEach(([label, count, onClick]) => {
        const b = el('button', 'adm-urgent-card');
        b.type = 'button';
        b.append(el('span', '', label), el('strong', '', count));
        b.addEventListener('click', onClick);
        urgStrip.appendChild(b);
      });
    }

    const kpiGrid = $('adm-kpi-grid');
    if (kpiGrid) {
      kpiGrid.innerHTML = '';
      const cards = [
        [d.kpiMembers, ov.totalUsers ?? '—', null, false],
        [d.kpiActiveSessions, ov.activeSessions ?? '—', ov.activeLoggedInUsers !== undefined ? d.kpiActiveUsersSub(ov.activeLoggedInUsers) : null, false],
        [d.kpiNew7d, ov.newUsers7d ?? '—', null, false],
        [d.kpiVerified, ov.verifiedUsers ?? '—', null, false],
        [d.kpiSuspended, ov.suspendedUsers ?? '—', null, Number(ov.suspendedUsers || 0) > 0],
        [d.kpiPush, ov.activePushDevices ?? '—', null, false],
        [d.kpiApprovedChurches, ov.approvedChurches ?? '—', null, false],
        [d.kpiApprovedChoirs, ov.approvedChoirs ?? '—', null, false],
        [d.kpiActiveComments, ov.totalComments ?? '—', null, false],
      ];
      cards.forEach(([label, val, sub, attn]) => {
        const c = el('div', 'adm-kpi' + (attn ? ' is-attention' : ''));
        c.append(el('span', '', label), el('strong', '', val));
        if (sub) c.appendChild(el('small', '', sub));
        kpiGrid.appendChild(c);
      });
    }

    const provCard = $('adm-provider-card');
    if (provCard) {
      provCard.innerHTML = '';
      const head = el('div', 'adm-surface-head');
      head.appendChild(el('h3', '', d.provTitle));
      provCard.appendChild(head);

      const appleN = Number(ov.oauthProviders?.apple || 0);
      const googleN = Number(ov.oauthProviders?.google || 0);
      const totalU = Number(ov.totalUsers || 0);
      const emailN = Math.max(0, totalU - appleN - googleN);
      const denom = Math.max(1, appleN + googleN + emailN);

      const track = el('div', 'adm-bar-track');
      const sApple = el('div', 'adm-bar-seg is-apple'); sApple.style.width = `${(appleN / denom) * 100}%`;
      const sGoogle = el('div', 'adm-bar-seg is-google'); sGoogle.style.width = `${(googleN / denom) * 100}%`;
      const sEmail = el('div', 'adm-bar-seg is-email'); sEmail.style.width = `${(emailN / denom) * 100}%`;
      track.append(sApple, sGoogle, sEmail);
      provCard.appendChild(track);

      const legend = el('div', 'adm-provider-legend');
      [
        [d.provApple, appleN, '#181414'],
        [d.provGoogle, googleN, 'var(--ebp-burgundy)'],
        [d.provEmail, emailN, '#a89a87'],
      ].forEach(([lbl, val, color]) => {
        const item = el('div', 'adm-legend-item');
        const sp = el('span');
        const dotEl = el('i', 'adm-legend-dot');
        dotEl.style.background = color;
        sp.append(dotEl, document.createTextNode(lbl));
        item.append(sp, el('strong', '', val));
        legend.appendChild(item);
      });
      provCard.appendChild(legend);
    }

    const recCard = $('adm-recent-logins-card');
    if (recCard) {
      recCard.innerHTML = '';
      const head = el('div', 'adm-surface-head');
      head.appendChild(el('h3', '', d.recentLoginsTitle));
      const allBtn = el('button', 'auth-text-link', d.viewAllAccounts);
      allBtn.type = 'button';
      allBtn.addEventListener('click', () => setAdminSection('accounts'));
      head.appendChild(allBtn);
      recCard.appendChild(head);

      const miniList = el('div', 'ws-mini-list');
      if (!admState.recentUsers.length) {
        miniList.appendChild(el('p', 'ws-mini-empty', d.emptyAccounts));
      } else {
        admState.recentUsers.slice(0, 6).forEach(u => {
          const row = el('div', 'ws-mini-row');
          const av = el('div', 'ws-mini-av');
          if (typeof u.avatarUrl === 'string' && u.avatarUrl.startsWith(window.EBPAuth.AVATAR_CDN_PREFIX)) {
            const img = document.createElement('img');
            img.src = u.avatarUrl;
            img.alt = '';
            av.appendChild(img);
          } else {
            av.textContent = (u.initials || 'U').slice(0, 2).toUpperCase();
          }
          const body = el('div', 'ws-mini-body');
          body.appendChild(el('strong', '', u.name || u.email));
          const authStr = u.providers?.length ? u.providers.map(p => p === 'apple' ? 'Apple' : p === 'google' ? 'Google' : p).join('+') : d.provEmailChip;
          const sub = [authStr, u.ministry ? ministryLabel(u.ministry) : null, u.lastLoginAt ? `${d.lblLastLogin}: ${fmtRelative(u.lastLoginAt)}` : fmtRelative(u.createdAt)].filter(Boolean).join(' · ');
          body.appendChild(el('small', '', sub));
          row.append(av, body);
          if (u.activeSessions > 0) {
            const sc = el('span', 'adm-chip is-green');
            sc.append(el('span', 'adm-live-dot'), document.createTextNode(String(u.activeSessions)));
            row.appendChild(sc);
          }
          miniList.appendChild(row);
        });
      }
      recCard.appendChild(miniList);
    }

    renderAdminTrustBanner();
    renderAdminTrustedDevices();

    // 2. Accounts & Logins
    renderAdminAccounts();

    // 3. Church Updates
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
          left.appendChild(el('h3', 'adm-card-title', churchDisplayName(cur.name || item.churchId, cur.city)));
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
          ['name', 'pastorName', 'address', 'city', 'state', 'postalCode', 'country', 'serviceTimes', 'publicPhone', 'publicWhatsapp', 'publicEmail', 'publicWebsite'].forEach(k => {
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
            tbl.innerHTML = '<thead><tr><th></th><th></th><th></th></tr></thead><tbody></tbody>';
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
          const okBtn = el('button', 'adm-btn-approve', d.approveUpdate); okBtn.type = 'button'; okBtn.dataset.kbApprove = '1';
          const editBtn = el('button', 'adm-btn-neutral', d.editAndPublish); editBtn.type = 'button'; editBtn.dataset.kbEdit = '1';
          const noBtn = el('button', 'adm-btn-reject', d.rejectUpdate); noBtn.type = 'button'; noBtn.dataset.kbReject = '1';
          okBtn.addEventListener('click', () => runAdminMutation(`/mod/church-updates/${encodeURIComponent(item.id)}/approve`, 'POST', [okBtn, editBtn, noBtn], async () => {
            admState.updates = admState.updates.filter(x => x.id !== item.id);
            renderAdminPanel();
            void refreshOverviewQuietly();
          }, {}, { msg: d.toastApproved }));
          editBtn.addEventListener('click', () => openChurchDrawer('approve_update', item));
          noBtn.addEventListener('click', () => runAdminMutation(`/mod/church-updates/${encodeURIComponent(item.id)}/reject`, 'POST', [okBtn, editBtn, noBtn], async () => {
            admState.updates = admState.updates.filter(x => x.id !== item.id);
            renderAdminPanel();
            void refreshOverviewQuietly();
          }, {}, { msg: d.toastRejected }));
          actions.append(okBtn, editBtn, noBtn);
          card.appendChild(actions);
          upList.appendChild(card);
        });
      }
    }

    // 4. Churches (Pending + Approved Directory + Search + Inline Drawer)
    document.querySelectorAll('[data-ch-filter]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.chFilter === chFilter);
    });
    const chSearchEl = $('adm-ch-search');
    if (chSearchEl) chSearchEl.placeholder = d.chSearchPh;
    const chList = $('adm-list-churches');
    if (chList) {
      chList.innerHTML = '';
      const baseList = chFilter === 'approved' ? approvedChurchesList : pendingChurches;
      const qNorm = chQuery.trim().toLowerCase();
      const listToShow = qNorm
        ? baseList.filter(c => [c.name, c.city, c.state, c.country, c.address, c.pastorName].filter(Boolean).join(' ').toLowerCase().includes(qNorm))
        : baseList;
      if (!listToShow.length) {
        chList.appendChild(el('p', 'adm-empty', d.emptyChurches));
      } else {
        listToShow.forEach(c => {
          const card = el('article', 'adm-card');
          const head = el('div', 'adm-card-head');
          const left = el('div');
          left.appendChild(el('h3', 'adm-card-title', churchDisplayName(c.name, c.city)));
          left.appendChild(el('p', 'adm-card-meta', [c.address, c.city, c.state, c.postalCode, c.country].filter(Boolean).join(', ')));
          const chips = el('div', 'adm-chips');
          chips.appendChild(el('span', 'adm-chip' + (c.status === 'approved' ? ' is-green' : ' is-warn'), c.status === 'approved' ? d.chFilterApproved : d.chFilterPending));
          head.append(left, chips);
          card.appendChild(head);

          const pubParts = [c.publicPhone, c.publicWhatsapp, c.publicEmail, c.publicWebsite].filter(Boolean);
          const lines = [
            c.pastorName ? `${d.fields.pastorName}: ${c.pastorName}` : null,
            c.serviceTimes ? `${d.fields.serviceTimes}: ${c.serviceTimes}` : null,
            pubParts.length ? `${d.changeTypes.contact}: ${pubParts.join(' · ')}` : null,
            c.contactInfo ? `${d.submittedBy}: ${c.contactInfo}` : null,
          ].filter(Boolean);
          if (lines.length) card.appendChild(el('p', 'adm-body-text', lines.join('\n')));

          if (Number.isFinite(c.lat) && Number.isFinite(c.lng)) {
            const links = el('div', 'adm-map-links');
            const am = el('a', '', 'Apple Maps ↗'); am.href = `https://maps.apple.com/?ll=${c.lat},${c.lng}&q=${encodeURIComponent(c.name)}`; am.target = '_blank'; am.rel = 'noopener noreferrer';
            const gm = el('a', '', 'Google Maps ↗'); gm.href = `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`; gm.target = '_blank'; gm.rel = 'noopener noreferrer';
            const sv = el('a', '', 'Street View ↗'); sv.href = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${c.lat},${c.lng}`; sv.target = '_blank'; sv.rel = 'noopener noreferrer';
            links.append(am, gm, sv);
            card.appendChild(links);
          }

          const strip = renderPhotoStrip(c.photos, d.propPhotos);
          if (strip) card.appendChild(strip);

          const actions = el('div', 'adm-actions');
          if (c.status === 'pending') {
            const okBtn = el('button', 'adm-btn-approve', d.approveChurch); okBtn.type = 'button'; okBtn.dataset.kbApprove = '1';
            const edBtn = el('button', 'adm-btn-neutral', d.editAndApprove); edBtn.type = 'button'; edBtn.dataset.kbEdit = '1';
            const noBtn = el('button', 'adm-btn-reject', d.rejectChurch); noBtn.type = 'button'; noBtn.dataset.kbReject = '1';
            okBtn.addEventListener('click', () => runAdminMutation(`/mod/churches/${encodeURIComponent(c.id)}/approve`, 'POST', [okBtn, edBtn, noBtn], async () => {
              c.status = 'approved'; c.verified = true;
              renderAdminPanel();
              void refreshOverviewQuietly();
            }, {}, { msg: d.toastApproved }));
            edBtn.addEventListener('click', () => openChurchDrawer('approve_church', c));
            noBtn.addEventListener('click', () => runAdminMutation(`/mod/churches/${encodeURIComponent(c.id)}/reject`, 'POST', [okBtn, edBtn, noBtn], async () => {
              admState.churches = admState.churches.filter(x => x.id !== c.id);
              renderAdminPanel();
              void refreshOverviewQuietly();
            }, {}, { msg: d.toastRejected }));
            actions.append(okBtn, edBtn, noBtn);
          } else {
            const edBtn = el('button', 'adm-btn-neutral', d.editBtn); edBtn.type = 'button'; edBtn.dataset.kbEdit = '1';
            edBtn.addEventListener('click', () => openChurchDrawer('edit', c));
            const mapBtn = el('a', 'adm-btn-neutral', d.viewOnMapShort);
            mapBtn.href = `/churches/?id=${encodeURIComponent(c.id)}`;
            mapBtn.target = '_blank'; mapBtn.rel = 'noopener noreferrer';
            actions.append(edBtn, mapBtn);
          }
          card.appendChild(actions);
          chList.appendChild(card);
        });
      }
    }

    // 5. Choirs (Pending + Approved + Built-in Repertoire Management)
    const choList = $('adm-list-choirs');
    if (choList) {
      choList.innerHTML = '';
      const builtinSlugs = new Set(['esmirna', 'maranatha', 'filadelfia']);
      const builtinRows = [
        { slug: 'esmirna', nameEs: 'Coro Esmirna', nameEn: 'Esmirna Choir', status: 'approved', builtin: true },
        { slug: 'maranatha', nameEs: 'Coro Maranatha', nameEn: 'Maranatha Choir', status: 'approved', builtin: true },
        { slug: 'filadelfia', nameEs: 'Coro Filadelfia', nameEn: 'Filadelfia Choir', status: 'approved', builtin: true },
      ];
      const existingSlugs = new Set(admState.choirs.map(c => c.slug));
      const allChoirs = [
        ...admState.choirs.filter(c => c.status === 'pending'),
        ...builtinRows.filter(b => !existingSlugs.has(b.slug)),
        ...admState.choirs.filter(c => c.status === 'approved').map(c => ({ ...c, builtin: builtinSlugs.has(c.slug) })),
      ];
      if (!allChoirs.length) {
        choList.appendChild(el('p', 'adm-empty', d.emptyChoirs));
      } else {
        allChoirs.forEach(c => {
          const card = el('article', 'adm-card');
          const head = el('div', 'adm-card-head');
          const left = el('div');
          left.appendChild(el('h3', 'adm-card-title', `${c.nameEs || c.slug}${c.nameEn && c.nameEn !== c.nameEs ? ` · ${c.nameEn}` : ''}`));
          const meta = [c.slug, c.churchContext || null, c.submittedByName ? `${d.submittedBy}: ${c.submittedByName}` : null, c.createdAt ? fmtDate(c.createdAt) : null].filter(Boolean).join(' · ');
          left.appendChild(el('p', 'adm-card-meta', meta));
          const chips = el('div', 'adm-chips');
          if (c.builtin) chips.appendChild(el('span', 'adm-chip', d.choirBuiltinTag));
          chips.appendChild(el('span', 'adm-chip' + (c.status === 'approved' ? ' is-green' : ' is-warn'), c.status === 'approved' ? d.choirApprovedTag : d.choirPendingTag));
          head.append(left, chips);
          card.appendChild(head);

          const actions = el('div', 'adm-actions');
          if (c.status === 'pending') {
            const okBtn = el('button', 'adm-btn-approve', d.approveChoir); okBtn.type = 'button'; okBtn.dataset.kbApprove = '1';
            const edBtn = el('button', 'adm-btn-neutral', d.editAndApprove); edBtn.type = 'button'; edBtn.dataset.kbEdit = '1';
            const noBtn = el('button', 'adm-btn-reject', d.rejectChoir); noBtn.type = 'button'; noBtn.dataset.kbReject = '1';
            okBtn.addEventListener('click', () => runAdminMutation(`/mod/choirs/${encodeURIComponent(c.slug)}/approve`, 'POST', [okBtn, edBtn, noBtn], async () => {
              c.status = 'approved';
              renderAdminPanel();
              void refreshOverviewQuietly();
            }, {}, { msg: d.toastApproved }));
            edBtn.addEventListener('click', () => openChoirEditDrawer(c, 'approve'));
            noBtn.addEventListener('click', () => runAdminMutation(`/mod/choirs/${encodeURIComponent(c.slug)}/reject`, 'POST', [okBtn, edBtn, noBtn], async () => {
              admState.choirs = admState.choirs.filter(x => x.slug !== c.slug);
              renderAdminPanel();
              void refreshOverviewQuietly();
            }, {}, { msg: d.toastRejected }));
            actions.append(okBtn, edBtn, noBtn);
          } else {
            const repBtn = el('button', 'adm-btn-neutral', d.choirRepertoireBtn); repBtn.type = 'button'; repBtn.dataset.kbEdit = '1';
            repBtn.addEventListener('click', () => void openRepertoireDrawer(c));
            actions.appendChild(repBtn);
            if (!c.builtin) {
              const renBtn = el('button', 'adm-btn-neutral', d.choirRenameBtn); renBtn.type = 'button';
              renBtn.addEventListener('click', () => openChoirEditDrawer(c, 'rename'));
              const delBtn = el('button', 'adm-btn-reject', d.choirDeleteBtn); delBtn.type = 'button'; delBtn.dataset.kbReject = '1';
              delBtn.addEventListener('click', () => {
                if (!window.confirm(d.confirmDeleteChoir)) return;
                void runAdminMutation(`/mod/choirs/${encodeURIComponent(c.slug)}`, 'DELETE', [repBtn, renBtn, delBtn], async () => {
                  admState.choirs = admState.choirs.filter(x => x.slug !== c.slug);
                  renderAdminPanel();
                  void refreshOverviewQuietly();
                }, undefined, { msg: d.toastDeleted });
              });
              actions.append(renBtn, delBtn);
            }
          }
          card.appendChild(actions);
          choList.appendChild(card);
        });
      }
    }

    // 6. Comments & Reports
    renderAdminComments();

    // 7. Web Feedback Inbox (Category Filters + Search + Hymn Link + Pre-filled Reply + Bulk Select)
    document.querySelectorAll('[data-fb-filter]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.fbFilter === fbFilter);
    });
    const fbSearchEl = $('adm-fb-search');
    if (fbSearchEl) fbSearchEl.placeholder = d.fbSearchPh;
    const fbList = $('adm-list-feedback');
    if (fbList) {
      fbList.innerHTML = '';
      const fbQ = fbQuery.trim().toLowerCase();
      const visibleFeedback = feedbackItems.filter(item => {
        if (fbFilter === 'lyrics_error' && item.category !== 'lyrics_error') return false;
        if (fbFilter === 'audio' && !['audio_error', 'missing_audio', 'submit_audio'].includes(item.category)) return false;
        if (fbFilter === 'suggestion' && item.category !== 'suggestion') return false;
        if (fbFilter === 'other' && ['lyrics_error', 'audio_error', 'missing_audio', 'submit_audio', 'suggestion'].includes(item.category)) return false;
        if (fbQ) {
          const hay = [item.hymnRef, item.message, item.contactEmail, item.category, d.fbCats[item.category]].filter(Boolean).join(' ').toLowerCase();
          if (!hay.includes(fbQ)) return false;
        }
        return true;
      });
      if (!visibleFeedback.length) {
        fbList.appendChild(el('p', 'adm-empty', d.emptyFeedback));
      } else {
        const selRow = el('div', 'adm-bulk-select-row');
        const selAllLbl = document.createElement('label');
        const selAllChk = document.createElement('input');
        selAllChk.type = 'checkbox';
        selAllChk.className = 'adm-sel-check';
        selAllChk.checked = bulkScope === 'feedback' && visibleFeedback.every(x => bulkSelection.has(x.id));
        selAllChk.addEventListener('change', () => {
          visibleFeedback.forEach(x => toggleBulkItem('feedback', x.id, selAllChk.checked));
          renderAdminPanel();
        });
        selAllLbl.append(selAllChk, document.createTextNode(d.selectAllVisible(visibleFeedback.length)));
        selRow.appendChild(selAllLbl);
        fbList.appendChild(selRow);

        visibleFeedback.forEach(item => {
          const selected = bulkScope === 'feedback' && bulkSelection.has(item.id);
          const card = el('article', 'adm-card' + (selected ? ' is-selected' : ''));
          const head = el('div', 'adm-card-head');
          const titleRow = el('div', 'adm-card-title-row');
          const chk = document.createElement('input');
          chk.type = 'checkbox'; chk.className = 'adm-sel-check'; chk.checked = selected;
          chk.setAttribute('aria-label', item.hymnRef || item.category || 'Select');
          chk.addEventListener('change', () => {
            toggleBulkItem('feedback', item.id, chk.checked);
            card.classList.toggle('is-selected', chk.checked);
          });
          const left = el('div');
          const catLbl = d.fbCats[item.category] || item.category;
          const hymnInfo = lookupHymn(item.hymnRef);
          left.appendChild(el('h3', 'adm-card-title', hymnInfo ? `${catLbl} · ${hymnInfo.label}` : (item.hymnRef ? `${catLbl} · ${item.hymnRef}` : catLbl)));
          left.appendChild(el('p', 'adm-card-meta', [fmtDate(item.createdAt), item.platform ? item.platform.toUpperCase() : '', item.contactEmail || ''].filter(Boolean).join(' · ')));
          titleRow.append(chk, left);
          const chips = el('div', 'adm-chips');
          chips.appendChild(el('span', 'adm-chip', item.emailSent ? d.emailDelivered : d.emailNotSent));
          head.append(titleRow, chips);
          card.appendChild(head);

          card.appendChild(el('p', 'adm-body-text', item.message));

          const actions = el('div', 'adm-actions');
          if (hymnInfo) {
            const openH = el('a', 'adm-btn-neutral', d.openHymnRef(hymnInfo.shortTag));
            openH.href = hymnInfo.url;
            openH.target = '_blank'; openH.rel = 'noopener noreferrer';
            actions.appendChild(openH);
          }
          if (item.contactEmail) {
            const isEn = getLang() === 'en';
            const subj = hymnInfo
              ? (isEn ? `Himnario El Buen Pastor — ${hymnInfo.label}` : `Himnario El Buen Pastor — ${hymnInfo.label}`)
              : `Himnario El Buen Pastor — ${catLbl}`;
            const bodyTpl = isEn
              ? `Peace of the Lord,\n\nThank you for writing about ${hymnInfo ? hymnInfo.label : catLbl}. We have reviewed your message and updated it.\n\nGod bless you.`
              : `Paz del Señor,\n\nMuchas gracias por avisarnos acerca de ${hymnInfo ? hymnInfo.label : catLbl}. Ya revisamos tu mensaje y lo atendimos.\n\nDios le bendiga.`;
            const reply = el('a', 'ws-pill-btn', d.replyEmail);
            reply.href = `mailto:${encodeURIComponent(item.contactEmail)}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(bodyTpl)}`;
            actions.appendChild(reply);
          }
          const delBtn = el('button', 'adm-btn-reject', d.archiveFeedback); delBtn.type = 'button'; delBtn.dataset.kbReject = '1';
          delBtn.addEventListener('click', () => runAdminMutation(`/mod/feedback/${encodeURIComponent(item.id)}`, 'DELETE', [delBtn], async () => {
            admState.feedback = admState.feedback.filter(x => x.id !== item.id);
            bulkSelection.delete(item.id);
            renderBulkBar();
            renderAdminPanel();
            void refreshOverviewQuietly();
          }, undefined, { msg: d.toastArchivedFb }));
          actions.appendChild(delBtn);
          card.appendChild(actions);
          fbList.appendChild(card);
        });
      }
    }

    // 8. Hymn Reactions (Sort Pills + Search + Real Hymn Titles & Fixed URLs)
    document.querySelectorAll('[data-react-sort]').forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.reactSort === reactSort);
    });
    const rSearchEl = $('adm-react-search');
    if (rSearchEl) rSearchEl.placeholder = d.reactSearchPh;
    const rList = $('adm-list-reactions');
    if (rList) {
      rList.innerHTML = '';
      const rQ = reactQuery.trim().toLowerCase();
      const sorted = [...admState.reactions]
        .map(h => ({ ...h, info: lookupHymn(h.hymnId) }))
        .filter(h => {
          if (!rQ) return true;
          const hay = [h.hymnId, h.info?.id, h.info?.number, h.info?.title, h.info?.label].filter(Boolean).join(' ').toLowerCase();
          return hay.includes(rQ);
        })
        .sort((a, b) => {
          if (reactSort === 'dislikes') {
            return (Number(b.dislikesCount || 0) - Number(a.dislikesCount || 0))
              || (Number(b.likesCount || 0) - Number(a.likesCount || 0));
          }
          if (reactSort === 'likes') {
            return (Number(b.likesCount || 0) - Number(a.likesCount || 0))
              || (Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
          }
          return Number(b.updatedAt || 0) - Number(a.updatedAt || 0);
        });
      if (!sorted.length) {
        rList.appendChild(el('p', 'adm-empty', d.emptyReactions));
      } else {
        sorted.forEach(h => {
          const row = el('div', 'adm-reaction-row');
          const left = el('div');
          const fallbackId = String(h.hymnId || '').replace(/^hymn[-:]/i, '').replace(/-/g, ' ').toUpperCase();
          const label = h.info ? `${h.info.label} ↗` : `${d.hymnLbl} ${fallbackId} ↗`;
          const href = h.info ? h.info.url : `/himnos/${encodeURIComponent(fallbackId)}`;
          const a = el('a', 'adm-reaction-link', label);
          a.href = href;
          a.target = '_blank'; a.rel = 'noopener noreferrer';
          left.appendChild(a);
          if (h.updatedAt) left.appendChild(el('p', 'adm-card-meta', fmtRelative(h.updatedAt)));

          const chips = el('div', 'adm-chips');
          chips.appendChild(el('span', 'adm-chip is-green', `${d.likesLbl}: ${h.likesCount || 0}`));
          if (Number(h.dislikesCount || 0) > 0) {
            chips.appendChild(el('span', 'adm-chip is-warn', `${d.dislikesLbl}: ${h.dislikesCount}`));
          }
          row.append(left, chips);
          rList.appendChild(row);
        });
      }
    }

    renderBulkBar();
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

    const chipBox = $('adm-cmt-user-chip');
    if (chipBox) {
      if (cmtUserFilter && cmtFilter !== 'reports') {
        chipBox.innerHTML = '';
        chipBox.appendChild(el('span', '', d.cmtFilteredBy(cmtUserFilter.name)));
        const clr = el('button', '', '×');
        clr.type = 'button';
        clr.setAttribute('aria-label', d.bulkClear);
        clr.addEventListener('click', () => {
          cmtUserFilter = null;
          void loadAdminComments();
        });
        chipBox.appendChild(clr);
        chipBox.hidden = false;
      } else {
        chipBox.hidden = true;
        chipBox.innerHTML = '';
      }
    }

    const appendHymnMeta = (parent, verseId, tailParts = []) => {
      const p = el('p', 'adm-card-meta');
      const hInfo = lookupHymn(verseId);
      if (hInfo) {
        const a = el('a', 'adm-inline-hymn-link', `${hInfo.label} ↗`);
        a.href = hInfo.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        p.appendChild(a);
      } else {
        p.appendChild(document.createTextNode(`${d.hymnLbl} ${verseId || '—'}`));
      }
      const tail = tailParts.filter(Boolean).join(' · ');
      if (tail) p.appendChild(document.createTextNode(` · ${tail}`));
      parent.appendChild(p);
    };

    if (cmtFilter === 'reports') {
      if (!admState.reports.length) {
        list.appendChild(el('p', 'adm-empty', d.emptyReports));
        renderBulkBar();
        return;
      }
      const selRow = el('div', 'adm-bulk-select-row');
      const selAllLbl = document.createElement('label');
      const selAllChk = document.createElement('input');
      selAllChk.type = 'checkbox'; selAllChk.className = 'adm-sel-check';
      selAllChk.checked = bulkScope === 'reports' && admState.reports.every(x => bulkSelection.has(x.id));
      selAllChk.addEventListener('change', () => {
        admState.reports.forEach(x => toggleBulkItem('reports', x.id, selAllChk.checked));
        renderAdminComments();
      });
      selAllLbl.append(selAllChk, document.createTextNode(d.selectAllVisible(admState.reports.length)));
      selRow.appendChild(selAllLbl);
      list.appendChild(selRow);

      admState.reports.forEach(r => {
        const selected = bulkScope === 'reports' && bulkSelection.has(r.id);
        const card = el('article', 'adm-card' + (selected ? ' is-selected' : ''));
        const head = el('div', 'adm-card-head');
        const titleRow = el('div', 'adm-card-title-row');
        const chk = document.createElement('input');
        chk.type = 'checkbox'; chk.className = 'adm-sel-check'; chk.checked = selected;
        chk.addEventListener('change', () => {
          toggleBulkItem('reports', r.id, chk.checked);
          card.classList.toggle('is-selected', chk.checked);
        });
        const left = el('div');
        left.appendChild(el('h3', 'adm-card-title', r.author_name || 'Miembro'));
        appendHymnMeta(left, r.verse_id, [fmtDate(r.created_at)]);
        titleRow.append(chk, left);
        const chips = el('div', 'adm-chips');
        chips.appendChild(el('span', 'adm-chip is-warn', `${d.reasonLbl} ${r.reason || 'report'}`));
        head.append(titleRow, chips);
        card.appendChild(head);

        card.appendChild(el('p', 'adm-body-text', r.body || ''));
        if (r.details) card.appendChild(el('p', 'adm-card-meta', `${d.noteLbl} ${r.details}`));

        const actions = el('div', 'adm-actions');
        const hideBtn = el('button', 'adm-btn-reject', d.hideComment); hideBtn.type = 'button'; hideBtn.dataset.kbReject = '1';
        const dismBtn = el('button', 'adm-btn-neutral', d.dismissReport); dismBtn.type = 'button'; dismBtn.dataset.kbApprove = '1';
        hideBtn.addEventListener('click', () => runAdminMutation(`/mod/comments/${encodeURIComponent(r.comment_id)}/hide`, 'POST', [hideBtn, dismBtn], async () => {
          admState.reports = admState.reports.filter(x => x.id !== r.id && x.comment_id !== r.comment_id);
          bulkSelection.delete(r.id);
          renderAdminPanel();
          void refreshOverviewQuietly();
        }, {}, {
          msg: d.toastHiddenCmt,
          undoLabel: d.undoBtn,
          onUndo: async () => {
            await window.EBPAuth.apiFetch(`/mod/comments/${encodeURIComponent(r.comment_id)}/restore`, { method: 'POST', body: {} });
            showAdminToast(d.undoneToast);
            await loadAllAdminData();
          },
        }));
        dismBtn.addEventListener('click', () => runAdminMutation(`/mod/reports/${encodeURIComponent(r.id)}/dismiss`, 'POST', [hideBtn, dismBtn], async () => {
          admState.reports = admState.reports.filter(x => x.id !== r.id);
          bulkSelection.delete(r.id);
          renderAdminPanel();
          void refreshOverviewQuietly();
        }, {}, { msg: d.toastDismissedRep }));
        actions.append(hideBtn, dismBtn);
        if (r.user_id && r.user_id !== window.EBPAuth.getUser()?.id) {
          const suspBtn = el('button', 'adm-btn-neutral', d.suspendUser); suspBtn.type = 'button';
          suspBtn.addEventListener('click', () => {
            if (!window.confirm(d.confirmSuspend)) return;
            void runAdminMutation(`/mod/users/${encodeURIComponent(r.user_id)}/suspend`, 'POST', [hideBtn, dismBtn, suspBtn]);
          });
          actions.appendChild(suspBtn);
        }
        card.appendChild(actions);
        list.appendChild(card);
      });
      renderBulkBar();
      return;
    }

    if (!admState.comments.length) {
      list.appendChild(el('p', 'adm-empty', d.emptyComments));
      renderBulkBar();
      return;
    }

    const cmtScope = cmtFilter === 'hidden' ? 'comments-hidden' : 'comments-active';
    const selRow = el('div', 'adm-bulk-select-row');
    const selAllLbl = document.createElement('label');
    const selAllChk = document.createElement('input');
    selAllChk.type = 'checkbox'; selAllChk.className = 'adm-sel-check';
    selAllChk.checked = bulkScope === cmtScope && admState.comments.every(x => bulkSelection.has(x.id));
    selAllChk.addEventListener('change', () => {
      admState.comments.forEach(x => toggleBulkItem(cmtScope, x.id, selAllChk.checked));
      renderAdminComments();
    });
    selAllLbl.append(selAllChk, document.createTextNode(d.selectAllVisible(admState.comments.length)));
    selRow.appendChild(selAllLbl);
    list.appendChild(selRow);

    admState.comments.forEach(c => {
      const selected = bulkScope === cmtScope && bulkSelection.has(c.id);
      const card = el('article', 'adm-card' + (selected ? ' is-selected' : ''));
      const head = el('div', 'adm-card-head');
      const titleRow = el('div', 'adm-card-title-row');
      const chk = document.createElement('input');
      chk.type = 'checkbox'; chk.className = 'adm-sel-check'; chk.checked = selected;
      chk.addEventListener('change', () => {
        toggleBulkItem(cmtScope, c.id, chk.checked);
        card.classList.toggle('is-selected', chk.checked);
      });
      const left = el('div');
      left.appendChild(el('h3', 'adm-card-title', c.authorName || 'Miembro'));
      appendHymnMeta(left, c.verseId, [fmtDate(c.createdAt), c.authorEmail || '']);
      titleRow.append(chk, left);
      const chips = el('div', 'adm-chips');
      if (c.hiddenAt) chips.appendChild(el('span', 'adm-chip is-warn', d.cmtFilterHidden));
      if (c.openReportsCount > 0) chips.appendChild(el('span', 'adm-chip is-warn', `${c.openReportsCount} rep.`));
      head.append(titleRow, chips);
      card.appendChild(head);

      card.appendChild(el('p', 'adm-body-text', c.body || ''));

      const actions = el('div', 'adm-actions');
      const willRestore = Boolean(c.hiddenAt);
      const modBtn = el('button', willRestore ? 'adm-btn-approve' : 'adm-btn-reject', willRestore ? d.restoreComment : d.hideComment);
      modBtn.type = 'button';
      if (willRestore) modBtn.dataset.kbApprove = '1';
      else modBtn.dataset.kbReject = '1';
      modBtn.addEventListener('click', () => runAdminMutation(
        `/mod/comments/${encodeURIComponent(c.id)}/${willRestore ? 'restore' : 'hide'}`,
        'POST',
        [modBtn],
        async () => {
          admState.comments = admState.comments.filter(x => x.id !== c.id);
          bulkSelection.delete(c.id);
          renderAdminComments();
          void refreshOverviewQuietly();
        },
        {},
        {
          msg: willRestore ? d.toastRestoredCmt : d.toastHiddenCmt,
          undoLabel: d.undoBtn,
          onUndo: async () => {
            await window.EBPAuth.apiFetch(`/mod/comments/${encodeURIComponent(c.id)}/${willRestore ? 'hide' : 'restore'}`, { method: 'POST', body: {} });
            showAdminToast(d.undoneToast);
            await loadAdminComments();
            void refreshOverviewQuietly();
          },
        },
      ));
      actions.appendChild(modBtn);

      if (c.userId && c.userId !== window.EBPAuth.getUser()?.id) {
        const suspBtn = el('button', 'adm-btn-neutral', c.authorSuspended ? d.restoreUser : d.suspendUser);
        suspBtn.type = 'button';
        suspBtn.addEventListener('click', () => {
          if (!c.authorSuspended && !window.confirm(d.confirmSuspend)) return;
          void runAdminMutation(
            `/mod/users/${encodeURIComponent(c.userId)}/${c.authorSuspended ? 'restore' : 'suspend'}`,
            'POST',
            [suspBtn],
            () => loadAdminComments(),
          );
        });
        actions.appendChild(suspBtn);
      }
      card.appendChild(actions);
      list.appendChild(card);
    });
    renderBulkBar();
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
    if (signedIn) {
      renderMemberWorkspace();
      if (editingProfile) populateProfileForm();
    }
  }

  function renderAll() {
    const signedIn = Boolean(window.EBPAuth?.isSignedIn?.());
    $('auth-guest-view').hidden = signedIn;
    $('auth-member-view').hidden = !signedIn;
    if (!signedIn) {
      admLoadedOnce = false;
      memberLoadedOnce = false;
      editingProfile = false;
      trustBannerDismissed = false;
      cmtUserFilter = null;
      kbFocusIndex = -1;
      clearBulkSelection(false);
      closeAdminDrawer();
      showAdminToast('');
      if ($('adm-trust-banner')) $('adm-trust-banner').hidden = true;
    }
    applyCopy();
  }

  // ── Event Binding ───────────────────────────────────────────────────────
  function init() {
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
      const [res] = await Promise.all([
        window.EBPAuth.refreshSync(true),
        loadMemberDirectoryData(),
      ]);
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

    $('ws-stat-friends')?.addEventListener('click', () => {
      commTab = 'friends';
      renderMemberCommunityCard();
      $('ws-community-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    $('ws-stat-notifs')?.addEventListener('click', () => {
      commTab = 'notifs';
      renderMemberCommunityCard();
      $('ws-community-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    document.querySelectorAll('[data-comm-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        commTab = btn.dataset.commTab === 'notifs' ? 'notifs' : 'friends';
        renderMemberCommunityCard();
      });
    });

    $('ws-accept-ugc-btn')?.addEventListener('click', async () => {
      const btn = $('ws-accept-ugc-btn');
      btn.disabled = true;
      const res = await window.EBPAuth.acceptUgcTerms();
      btn.disabled = false;
      showAlert($('ws-status'), res.ok ? t().ugcAcceptedOk : t().profileSaveErr, res.ok ? 'success' : 'warn');
      renderMemberWorkspace();
    });

    $('ws-edit-profile-btn')?.addEventListener('click', () => {
      editingProfile = !editingProfile;
      if (editingProfile) populateProfileForm();
      renderMemberWorkspace();
    });
    $('ws-cancel-profile-btn')?.addEventListener('click', () => {
      editingProfile = false;
      renderMemberWorkspace();
    });

    $('ws-profile-form')?.addEventListener('submit', async e => {
      e.preventDefault();
      const d = t();
      const nameVal = ($('prof-name').value || '').trim();
      if (nameVal.length < 2) {
        showAlert($('ws-status'), d.errInvalidName, 'warn');
        $('prof-name').focus();
        return;
      }
      const curUser = window.EBPAuth?.getUser?.();
      const chuSel = $('prof-church');
      const selectedOpt = chuSel.options[chuSel.selectedIndex];
      let churchId = chuSel.value || null;
      let churchName = churchId ? (selectedOpt?.dataset?.churchName || selectedOpt?.textContent || null) : null;
      if (churchId === '__keep_church__') {
        churchId = curUser?.churchId || null;
        churchName = curUser?.churchName || selectedOpt?.dataset?.churchName || null;
      }

      const saveBtn = $('ws-save-profile-btn');
      saveBtn.disabled = true;
      saveBtn.textContent = d.savingProfile;
      const res = await window.EBPAuth.updateProfile({
        name: nameVal,
        ministry: $('prof-ministry').value || null,
        choir: $('prof-choir').value || null,
        churchId,
        churchName,
        location: ($('prof-location').value || '').trim() || null,
        showChurchLocation: $('prof-show-church').checked,
        shareFavoritesWithFriends: $('prof-share-favs').checked,
        showFriendsList: $('prof-show-friends').checked,
        suggestToChurchMembers: $('prof-suggest-church').checked,
        directoryVisibleToAll: $('prof-dir-visible').checked,
        notifyCommentLikes: $('prof-notif-likes').checked,
        notifyCommentReplies: $('prof-notif-replies').checked,
        notifyFriends: $('prof-notif-friends').checked,
      });
      saveBtn.disabled = false;
      saveBtn.textContent = d.saveProfile;
      if (!res.ok) {
        showAlert($('ws-status'), d.profileSaveErr, 'warn');
        return;
      }
      editingProfile = false;
      showAlert($('ws-status'), d.profileSaved, 'success');
      renderMemberWorkspace();
    });

    // Workspace tabs (Member | Admin)
    $('ws-tab-member')?.addEventListener('click', () => {
      wsTab = 'member';
      clearBulkSelection(false);
      if (location.hash.startsWith('#admin')) history.replaceState(null, '', '/login');
      renderMemberWorkspace();
    });
    $('ws-tab-admin')?.addEventListener('click', () => {
      if (!window.EBPAuth?.isAdmin?.()) return;
      wsTab = 'admin';
      const nextHash = admTab === 'overview' ? '#admin' : `#admin/${admTab}`;
      history.replaceState(null, '', `/login${nextHash}`);
      renderMemberWorkspace();
    });

    // Admin sidebar, shortcuts, drawers & filters
    $('adm-help-btn')?.addEventListener('click', openShortcutsDialog);
    $('adm-refresh-all')?.addEventListener('click', () => void loadAllAdminData());
    document.querySelectorAll('[data-adm-tab]').forEach(btn => {
      btn.addEventListener('click', () => setAdminSection(btn.dataset.admTab));
    });

    document.querySelectorAll('[data-usr-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        usrFilter = btn.dataset.usrFilter || 'recent';
        void loadAdminUsers();
      });
    });
    document.querySelectorAll('[data-usr-view]').forEach(btn => {
      btn.addEventListener('click', () => {
        usrView = btn.dataset.usrView === 'table' ? 'table' : 'cards';
        renderAdminAccounts();
      });
    });
    let usrDebounce = 0;
    $('adm-usr-search')?.addEventListener('input', e => {
      usrQuery = e.target.value || '';
      clearTimeout(usrDebounce);
      usrDebounce = window.setTimeout(() => void loadAdminUsers(), 260);
    });

    document.querySelectorAll('[data-ch-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        chFilter = btn.dataset.chFilter === 'approved' ? 'approved' : 'pending';
        kbFocusIndex = -1;
        renderAdminPanel();
      });
    });
    $('adm-ch-search')?.addEventListener('input', e => {
      chQuery = e.target.value || '';
      kbFocusIndex = -1;
      renderAdminPanel();
    });
    $('adm-ch-new-btn')?.addEventListener('click', () => openChurchDrawer('create'));

    document.querySelectorAll('[data-cmt-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        cmtFilter = btn.dataset.cmtFilter;
        clearBulkSelection(false);
        kbFocusIndex = -1;
        void loadAdminComments();
      });
    });
    let cmtDebounce = 0;
    $('adm-cmt-search')?.addEventListener('input', e => {
      cmtQuery = e.target.value || '';
      clearTimeout(cmtDebounce);
      cmtDebounce = window.setTimeout(() => void loadAdminComments(), 260);
    });

    document.querySelectorAll('[data-fb-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        fbFilter = btn.dataset.fbFilter || 'all';
        clearBulkSelection(false);
        kbFocusIndex = -1;
        renderAdminPanel();
      });
    });
    $('adm-fb-search')?.addEventListener('input', e => {
      fbQuery = e.target.value || '';
      kbFocusIndex = -1;
      renderAdminPanel();
    });

    document.querySelectorAll('[data-react-sort]').forEach(btn => {
      btn.addEventListener('click', () => {
        reactSort = btn.dataset.reactSort || 'dislikes';
        kbFocusIndex = -1;
        renderAdminPanel();
      });
    });
    $('adm-react-search')?.addEventListener('input', e => {
      reactQuery = e.target.value || '';
      kbFocusIndex = -1;
      renderAdminPanel();
    });

    document.addEventListener('keydown', handleAdminKeydown);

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
      if (!window.EBPAuth?.isAdmin?.()) return;
      const r = parseRouteHash();
      wsTab = r.ws;
      if (r.ws === 'admin') admTab = r.tab;
      renderMemberWorkspace();
    });

    // Re-render Google button if theme or card width changes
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
