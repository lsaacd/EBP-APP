/**
 * WhatsNewCatalog — Plainspoken v2.1.0 release highlights.
 * Modeled after Apple / Oyelo What's New sheets: bare SF Symbols, short plain copy.
 */
import type { SFSymbol } from 'sf-symbols-typescript';
import type { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

export const WHATS_NEW_VERSION = '2.1.0';
export const WHATS_NEW_STORAGE_KEY = '@himnario_last_seen_whats_new_2_1_0';

export interface WhatsNewItem {
  id: string;
  iosIcon: SFSymbol;
  androidIcon: ComponentProps<typeof MaterialIcons>['name'];
  titleEs: string;
  titleEn: string;
  bodyEs: string;
  bodyEn: string;
}

export const WHATS_NEW_ITEMS: readonly WhatsNewItem[] = [
  {
    id: 'daily-hymn-widget',
    iosIcon: 'calendar',
    androidIcon: 'today',
    titleEs: 'Himno del Día',
    titleEn: 'Daily Hymn Widget',
    bodyEs: 'Un himno nuevo cada día en tu pantalla de inicio.',
    bodyEn: 'A new hymn on your Home Screen each day.',
  },
  {
    id: 'community-hub',
    iosIcon: 'bubble.left.and.bubble.right',
    androidIcon: 'forum',
    titleEs: 'Comunidad',
    titleEn: 'Community',
    bodyEs: 'Comparte testimonios, peticiones e himnos.',
    bodyEn: 'Share testimonies, prayer requests, and hymns.',
  },
  {
    id: 'reader-projector',
    iosIcon: 'textformat.size',
    androidIcon: 'format-size',
    titleEs: 'Lectura y Proyector',
    titleEn: 'Reader & Projector',
    bodyEs: 'Personaliza el texto o proyecta en pantalla completa.',
    bodyEn: 'Adjust text styling or project in full screen.',
  },
  {
    id: 'audio-recordings',
    iosIcon: 'waveform',
    androidIcon: 'graphic-eq',
    titleEs: '683 grabaciones',
    titleEn: '683 Recordings',
    bodyEs: 'Nuevos estribillos y coritos ya disponibles.',
    bodyEn: 'New refrains and choruses now available.',
  },
];
