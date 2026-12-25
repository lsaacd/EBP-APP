/**
 * WhatsNewCatalog — Concise, human release highlights for v2.1.0.
 * Paired with bespoke cross-free editorial SVG tiles in `WhatsNewArtwork.tsx`.
 */

export const WHATS_NEW_VERSION = '2.1.0';
export const WHATS_NEW_STORAGE_KEY = '@himnario_last_seen_whats_new_v2_1';

export type WhatsNewArtworkId =
  | 'daily-hymn'
  | 'community'
  | 'reader-projector'
  | 'audio-library';

export interface WhatsNewItem {
  id: string;
  artwork: WhatsNewArtworkId;
  titleEs: string;
  titleEn: string;
  bodyEs: string;
  bodyEn: string;
}

export const WHATS_NEW_ITEMS: readonly WhatsNewItem[] = [
  {
    id: 'daily-hymn-widget',
    artwork: 'daily-hymn',
    titleEs: 'Himno del Día',
    titleEn: 'Daily Hymn Widget',
    bodyEs: 'Un himno nuevo cada día en tu pantalla de inicio.',
    bodyEn: 'A new hymn on your Home Screen each day.',
  },
  {
    id: 'community-hub',
    artwork: 'community',
    titleEs: 'Comunidad y Testimonios',
    titleEn: 'Community & Testimonies',
    bodyEs: 'Comparte testimonios, peticiones e himnos con la iglesia.',
    bodyEn: 'Share testimonies, prayer requests, and hymns with the church.',
  },
  {
    id: 'reader-projector',
    artwork: 'reader-projector',
    titleEs: 'Lectura y Proyector',
    titleEn: 'Reader & Projector',
    bodyEs: 'Ajusta fuentes y márgenes, o proyecta en pantalla completa.',
    bodyEn: 'Customize fonts and margins, or project hymns full-screen.',
  },
  {
    id: 'audio-recordings',
    artwork: 'audio-library',
    titleEs: '683 grabaciones',
    titleEn: '683 Recordings',
    bodyEs: 'Nuevos estribillos y coritos con audio limpio al instante.',
    bodyEn: 'New refrains and choruses with crisp, instant playback.',
  },
];
