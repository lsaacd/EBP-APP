/**
 * Typography tokens.
 *
 * Each platform uses its own native typefaces, with no bundled font files:
 *  - iOS: New York (system serif) for titles and lyrics, San Francisco for UI.
 *  - Android: the system serif (Noto Serif) and Roboto.
 *  - Web: the Google fonts loaded in app/_layout.tsx.
 *
 * A token is a style fragment (family + weight), not a bare family name, so
 * spread it into a style: `{ ...fonts.bold, fontSize: 20 }`.
 */
import { Platform, type TextStyle } from 'react-native';

type Weight = NonNullable<TextStyle['fontWeight']>;
export type FontToken = Pick<TextStyle, 'fontFamily' | 'fontWeight' | 'fontStyle'>;

const system = Platform.select<{ serif: string; sans: string; rounded: string } | null>({
  ios: { serif: 'ui-serif', sans: 'System', rounded: 'ui-rounded' },
  android: { serif: 'serif', sans: 'sans-serif', rounded: 'sans-serif-medium' },
  default: null,
});

function face(kind: 'serif' | 'sans' | 'rounded', weight: Weight, webFamily: string, italic = false): FontToken {
  if (!system) return { fontFamily: webFamily };
  return italic
    ? { fontFamily: system[kind], fontWeight: weight, fontStyle: 'italic' }
    : { fontFamily: system[kind], fontWeight: weight };
}

export const fonts = {
  // Serif — headlines, hymn titles and lyrics
  regular: face('serif', '400', 'Newsreader_400Regular'),
  regularItalic: face('serif', '400', 'Newsreader_400Regular_Italic', true),
  medium: face('serif', '500', 'Newsreader_500Medium'),
  semiBold: face('serif', '600', 'Newsreader_600SemiBold'),
  semiBoldItalic: face('serif', '600', 'Newsreader_600SemiBold_Italic', true),
  bold: face('serif', '700', 'Newsreader_700Bold'),
  boldItalic: face('serif', '700', 'Newsreader_700Bold_Italic', true),
  extraBold: face('serif', '800', 'Newsreader_800ExtraBold'),
  // Sans-serif — body text and UI
  sansRegular: face('sans', '400', 'PublicSans_400Regular'),
  sansRegularItalic: face('sans', '400', 'PublicSans_400Regular_Italic', true),
  sansMedium: face('sans', '500', 'PublicSans_500Medium'),
  sansSemiBold: face('sans', '600', 'PublicSans_600SemiBold'),
  sansSemiBoldItalic: face('sans', '600', 'PublicSans_600SemiBold_Italic', true),
  sansBold: face('sans', '700', 'PublicSans_700Bold'),
  sansExtraBold: face('sans', '800', 'PublicSans_800ExtraBold'),
  // Rounded — Apple SF Rounded (`ui-rounded`) optional devotional reader style
  roundedRegular: face('rounded', '400', 'PublicSans_400Regular'),
  roundedRegularItalic: face('rounded', '400', 'PublicSans_400Regular_Italic', true),
  roundedMedium: face('rounded', '500', 'PublicSans_500Medium'),
  roundedSemiBold: face('rounded', '600', 'PublicSans_600SemiBold'),
  roundedSemiBoldItalic: face('rounded', '600', 'PublicSans_600SemiBold_Italic', true),
  roundedBold: face('rounded', '700', 'PublicSans_700Bold'),
  roundedExtraBold: face('rounded', '800', 'PublicSans_800ExtraBold'),
} as const;

export type ReaderFontStyle =
  | 'serif'
  | 'sans'
  | 'rounded'
  | 'avenir'
  | 'iowan'
  | 'seravek'
  | 'charter'
  | 'georgia'
  | 'palatino';

export const READER_FONT_IDS: readonly ReaderFontStyle[] = [
  'serif',
  'sans',
  'rounded',
  'avenir',
  'iowan',
  'seravek',
  'charter',
  'georgia',
  'palatino',
] as const;

export function isValidReaderFontStyle(val: unknown): val is ReaderFontStyle {
  return typeof val === 'string' && (READER_FONT_IDS as readonly string[]).includes(val);
}

const extraIosFaces: Record<
  Exclude<ReaderFontStyle, 'serif' | 'sans' | 'rounded'>,
  { ios: string; android: string; web: string }
> = {
  avenir: { ios: 'Avenir Next', android: 'sans-serif', web: 'PublicSans_400Regular' },
  iowan: { ios: 'Iowan Old Style', android: 'serif', web: 'Newsreader_400Regular' },
  seravek: { ios: 'Seravek', android: 'sans-serif', web: 'PublicSans_400Regular' },
  charter: { ios: 'Charter', android: 'serif', web: 'Newsreader_400Regular' },
  georgia: { ios: 'Georgia', android: 'serif', web: 'Newsreader_400Regular' },
  palatino: { ios: 'Palatino', android: 'serif', web: 'Newsreader_400Regular' },
};

function extraFace(
  id: Exclude<ReaderFontStyle, 'serif' | 'sans' | 'rounded'>,
  weight: Weight,
  italic = false,
): FontToken {
  const spec = extraIosFaces[id];
  const family = Platform.select({
    ios: spec.ios,
    android: spec.android,
    default: spec.web,
  });
  return italic
    ? { fontFamily: family, fontWeight: weight, fontStyle: 'italic' }
    : { fontFamily: family, fontWeight: weight };
}

export function getReaderFontDisplayName(
  style: ReaderFontStyle,
  labels: {
    readerFontClassic: string;
    readerFontModern: string;
    readerFontRounded: string;
  },
  opts?: { showSanFranciscoNote?: boolean },
): string {
  switch (style) {
    case 'serif':
      return labels.readerFontClassic;
    case 'sans':
      return opts?.showSanFranciscoNote
        ? `${labels.readerFontModern} (San Francisco)`
        : labels.readerFontModern;
    case 'rounded':
      return labels.readerFontRounded;
    case 'avenir':
      return 'Avenir Next';
    case 'iowan':
      return 'Iowan';
    case 'seravek':
      return 'Seravek';
    case 'charter':
      return 'Charter';
    case 'georgia':
      return 'Georgia';
    case 'palatino':
      return 'Palatino';
  }
}

export function getReaderFonts(
  style: ReaderFontStyle,
  bold = false,
): {
  title: FontToken;
  lyric: FontToken;
  coro: FontToken;
  sample: FontToken;
} {
  if (style === 'sans') {
    return bold
      ? {
          title: fonts.sansExtraBold,
          lyric: fonts.sansSemiBold,
          coro: fonts.sansSemiBoldItalic,
          sample: fonts.sansBold,
        }
      : {
          title: fonts.sansBold,
          lyric: fonts.sansRegular,
          coro: fonts.sansRegularItalic,
          sample: fonts.sansMedium,
        };
  }
  if (style === 'rounded') {
    return bold
      ? {
          title: fonts.roundedExtraBold,
          lyric: fonts.roundedSemiBold,
          coro: fonts.roundedSemiBoldItalic,
          sample: fonts.roundedBold,
        }
      : {
          title: fonts.roundedBold,
          lyric: fonts.roundedRegular,
          coro: fonts.roundedRegularItalic,
          sample: fonts.roundedMedium,
        };
  }
  if (style === 'serif') {
    return bold
      ? {
          title: fonts.extraBold,
          lyric: fonts.semiBold,
          coro: fonts.semiBoldItalic,
          sample: fonts.bold,
        }
      : {
          title: fonts.bold,
          lyric: fonts.regular,
          coro: fonts.regularItalic,
          sample: fonts.regular,
        };
  }
  return bold
    ? {
        title: extraFace(style, '800'),
        lyric: extraFace(style, '600'),
        coro: extraFace(style, '600', true),
        sample: extraFace(style, '700'),
      }
    : {
        title: extraFace(style, '700'),
        lyric: extraFace(style, '400'),
        coro: extraFace(style, '400', true),
        sample: extraFace(style, '400'),
      };
}
