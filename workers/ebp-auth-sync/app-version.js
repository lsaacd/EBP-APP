/**
 * Public server-driven app version policy (`GET /app/version`).
 *
 * - Zero D1 database reads (pure edge response cached 5 minutes).
 * - Independent `ios` and `android` blocks so each platform can roll out or pause
 *   independently (`mode`: "none" | "soft" | "force").
 * - Matches clients by immutable `Updates.runtimeVersion` (`deprecatedRuntimes` /
 *   `forceRuntimes`) AND `latestVersion` semver, distinguishing legacy SDK 54
 *   2.0.0 (`2.0.0-release-5`) from live SDK 58 2.0.0 (`2.0.0-sdk58-1`).
 * - Strictly cross-free icons and zero administrator personal names.
 */

export const APP_VERSION_POLICY = {
  schemaVersion: 1,
  updatedAt: '2026-12-02T20:00:00Z',
  ios: {
    mode: 'soft',
    latestVersion: '2.0.0',
    latestRuntime: '2.0.0-sdk58-1',
    minVersion: '2.0.0',
    deprecatedRuntimes: [
      '1.0.0',
      '1.1.0',
      '2.0.0',
      '2.0.0-securestore-1',
      '2.0.0-maps-2',
      '2.0.0-media-3',
      '2.0.0-notif-4',
      '2.0.0-release-5',
    ],
    forceRuntimes: [],
    snoozeHours: 12,
    storeUrl: 'itms-apps://apps.apple.com/app/id6794435414',
    fallbackUrl: 'https://apps.apple.com/app/id6794435414',
    copy: {
      es: {
        eyebrow: 'ACTUALIZACIÓN DISPONIBLE · v2.0.0',
        title: 'Actualiza tu Himnario',
        subtitle:
          'Ya está disponible la versión 2.0.0 en la App Store con el diseño renovado, iglesias verificadas y sincronización en la nube.',
        highlights: [
          {
            id: 'widget',
            iosIcon: 'square.grid.2x2.fill',
            androidIcon: 'widgets',
            title: 'Widget de Versículo del Día',
            body: 'Agrega el versículo diario a tu pantalla de inicio o pantalla bloqueada.',
          },
          {
            id: 'churches',
            iosIcon: 'building.columns.fill',
            androidIcon: 'location-city',
            title: 'Iglesias verificadas, coros y amistades',
            body: 'Explora templos cercanos con horarios, fotos, repertorios y comunidad.',
          },
          {
            id: 'signin',
            iosIcon: 'person.crop.circle.badge.checkmark',
            androidIcon: 'verified-user',
            title: 'Acceso rápido con Apple y Google',
            body: 'Respalda tus favoritos, listas y preferencias en todos tus dispositivos.',
          },
          {
            id: 'polish',
            iosIcon: 'sparkles',
            androidIcon: 'auto-awesome',
            title: 'Diseño nativo y mejor rendimiento',
            body: 'Brillo para el culto en Aa, mejor reproducción de audio y navegación fluida.',
          },
        ],
        cta: 'Actualizar en App Store',
        later: 'Más tarde',
      },
      en: {
        eyebrow: 'UPDATE AVAILABLE · v2.0.0',
        title: 'Update Your Hymnal',
        subtitle:
          'Version 2.0.0 is now live on the App Store with a refreshed native design, verified churches, and cloud sync.',
        highlights: [
          {
            id: 'widget',
            iosIcon: 'square.grid.2x2.fill',
            androidIcon: 'widgets',
            title: 'Verse of the Day Widget',
            body: 'Pin the daily verse to your Home Screen or Lock Screen with midnight updates.',
          },
          {
            id: 'churches',
            iosIcon: 'building.columns.fill',
            androidIcon: 'location-city',
            title: 'Verified Churches, Choirs & Friends',
            body: 'Explore nearby churches with service times, photos, repertoires, and community.',
          },
          {
            id: 'signin',
            iosIcon: 'person.crop.circle.badge.checkmark',
            androidIcon: 'verified-user',
            title: 'One-Tap Apple & Google Sign-In',
            body: 'Back up your favorites, playlists, and preferences across all your devices.',
          },
          {
            id: 'polish',
            iosIcon: 'sparkles',
            androidIcon: 'auto-awesome',
            title: 'Refreshed Design & Performance',
            body: 'Sanctuary reading brightness in Aa, smoother audio playback, and native navigation.',
          },
        ],
        cta: 'Update on App Store',
        later: 'Later',
      },
    },
  },
  // Android remains intentionally disabled (`mode: "none"`) while Google Play
  // testing for versionCode 5 is still in progress.
  android: {
    mode: 'none',
    latestVersion: '2.0.0',
    latestRuntime: '2.0.0-sdk58-1',
    minVersion: '2.0.0',
    deprecatedRuntimes: [],
    forceRuntimes: [],
    snoozeHours: 48,
    storeUrl: 'market://details?id=com.elbuenpastor.himnario',
    fallbackUrl: 'https://play.google.com/store/apps/details?id=com.elbuenpastor.himnario',
    copy: null,
  },
};

export function handleAppVersion(request, { path, json }) {
  if (path === '/app/version' && request.method === 'GET') {
    return json(APP_VERSION_POLICY, 200, {
      'Cache-Control': 'public, max-age=300',
    });
  }
  return null;
}
