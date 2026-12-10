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

export type ReaderFontStyle = 'serif' | 'sans' | 'rounded';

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
