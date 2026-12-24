/**
 * DailyHymnWidget — iOS Home Screen & Lock Screen Widget ("Himno del Día")
 * powered by `expo-widgets` + `@expo/ui/swift-ui`.
 *
 * Minimal, spacious editorial card inspired by calm literary stationery:
 * - Warm linen paper (`#F2EFE7`) with crisp deep ink (`#141210`) and generous whitespace.
 * - Editorial font pairing using built-in iOS fonts from our app's typography (`fonts.ts`):
 *   `Charter-Bold` for the hymn title + clean upright `Avenir Next` for a brief 2-line
 *   poetic couplet (never a dense wall of text) + quiet `Himno 63` caption underneath.
 * - Cross-free pure typography per doctrinal rule.
 *
 * Constraints:
 * - Begins with `'widget';` and runs serialized inside the WidgetKit extension,
 *   so it MUST NOT reference module-scope variables or helper functions.
 * - All stack children are flat arrays (no nested mapped arrays).
 */
import { Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  lineSpacing,
  monospacedDigit,
  multilineTextAlignment,
  opacity,
  padding,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type DailyHymnWidgetProps = {
  hymnId: string;
  eyebrow: string;
  numberLabel: string;
  title: string;
  category: string;
  shortCouplet?: string;
  featuredText: string;
  featuredLabel: string;
  featuredItalic: boolean;
  stanzaOneText: string;
  stanzaOneLabel: string;
  secondSectionText: string;
  secondSectionLabel: string;
  secondSectionItalic: boolean;
  hasAudio: boolean;
  brandLabel: string;
  deepLinkUrl: string;
};

const DailyHymnWidgetView = (
  props: DailyHymnWidgetProps,
  environment: WidgetEnvironment,
) => {
  'widget';
  const family = environment.widgetFamily ?? 'systemMedium';
  const isAccessory = family === 'accessoryRectangular';
  const isSmall = family === 'systemSmall';
  const isLarge = family === 'systemLarge';
  const isExtraLarge = family === 'systemExtraLarge';

  // Signature warm linen paper palette (stays serene & readable on dark & light wallpapers)
  const bg = '#F2EFE7';
  const inkTitle = '#12100E';
  const inkBody = '#1E1B18';
  const inkSubtle = '#6E1619';

  const numberLabel = props.numberLabel || 'Himno 63';
  const title = props.title || 'Con Gratitud ¡Oh Santo Dios!';
  const featuredText =
    props.featuredText ||
    'Es para siempre tu bondad,\nEs para siempre tu amor;\nTu Gracia es dulce sin igual,\nPorque tú sólo eres amor.';
  const shortCouplet =
    props.shortCouplet ||
    'Es para siempre tu bondad,\nEs para siempre tu amor.';
  const brandLabel = props.brandLabel || 'El Buen Pastor';
  const url = props.deepLinkUrl || 'el-buen-pastor-himnario://hymn/63';

  // ── 1. Lock Screen (`accessoryRectangular`) ──────────────────────────────
  if (isAccessory) {
    return (
      <VStack
        alignment="leading"
        spacing={2}
        modifiers={[
          widgetURL(url),
          frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'leading' }),
        ]}
      >
        <Text
          modifiers={[
            font({ family: 'Charter-Bold', size: 12 }),
            lineLimit(1),
          ]}
        >
          {title}
        </Text>
        <Text
          modifiers={[
            font({ family: 'Avenir Next', size: 11.5, weight: 'regular' }),
            lineLimit(2),
          ]}
        >
          {shortCouplet}
        </Text>
      </VStack>
    );
  }

  // ── 2. Small (`systemSmall`, 2×2 — title + brief 2-line lyric, spacious) ─
  if (isSmall) {
    return (
      <VStack
        alignment="center"
        spacing={7}
        modifiers={[
          containerBackground(bg, 'widget'),
          widgetURL(url),
          padding({ horizontal: 15, vertical: 16 }),
          frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'center' }),
        ]}
      >
        <Spacer />

        <Text
          modifiers={[
            font({ family: 'Charter-Bold', size: 17 }),
            foregroundStyle(inkTitle),
            lineLimit(2),
            multilineTextAlignment('center'),
          ]}
        >
          {title}
        </Text>

        <Text
          modifiers={[
            font({ family: 'Avenir Next', size: 12.5, weight: 'regular' }),
            lineSpacing(2),
            foregroundStyle(inkBody),
            lineLimit(2),
            multilineTextAlignment('center'),
          ]}
        >
          {shortCouplet}
        </Text>

        <Spacer />
      </VStack>
    );
  }

  // ── 3. Extra Large (iPad `systemExtraLarge`, 6×4 — spacious fine-art slip)
  if (isExtraLarge) {
    return (
      <VStack
        alignment="center"
        spacing={14}
        modifiers={[
          containerBackground(bg, 'widget'),
          widgetURL(url),
          padding({ horizontal: 44, vertical: 30 }),
          frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'center' }),
        ]}
      >
        <Spacer />

        <Text
          modifiers={[
            font({ family: 'Charter-Bold', size: 28 }),
            foregroundStyle(inkTitle),
            lineLimit(2),
            multilineTextAlignment('center'),
          ]}
        >
          {title}
        </Text>

        <Text
          modifiers={[
            font({ family: 'Avenir Next', size: 17, weight: 'regular' }),
            lineSpacing(4.5),
            foregroundStyle(inkBody),
            lineLimit(4),
            multilineTextAlignment('center'),
          ]}
        >
          {featuredText}
        </Text>

        <Text
          modifiers={[
            font({ family: 'Avenir Next', size: 13, weight: 'medium' }),
            monospacedDigit(),
            foregroundStyle(inkSubtle),
            opacity(0.72),
            lineLimit(1),
            multilineTextAlignment('center'),
          ]}
        >
          {`${numberLabel} · ${brandLabel}`}
        </Text>

        <Spacer />
      </VStack>
    );
  }

  // ── 4. Large (`systemLarge`, 4×4 — single spacious 4-line chorus card) ───
  if (isLarge) {
    return (
      <VStack
        alignment="center"
        spacing={14}
        modifiers={[
          containerBackground(bg, 'widget'),
          widgetURL(url),
          padding({ horizontal: 28, vertical: 26 }),
          frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'center' }),
        ]}
      >
        <Spacer />

        <Text
          modifiers={[
            font({ family: 'Charter-Bold', size: 23 }),
            foregroundStyle(inkTitle),
            lineLimit(2),
            multilineTextAlignment('center'),
          ]}
        >
          {title}
        </Text>

        <Text
          modifiers={[
            font({ family: 'Avenir Next', size: 15.5, weight: 'regular' }),
            lineSpacing(4),
            foregroundStyle(inkBody),
            lineLimit(4),
            multilineTextAlignment('center'),
          ]}
        >
          {featuredText}
        </Text>

        <Text
          modifiers={[
            font({ family: 'Avenir Next', size: 12, weight: 'medium' }),
            monospacedDigit(),
            foregroundStyle(inkSubtle),
            opacity(0.72),
            lineLimit(1),
            multilineTextAlignment('center'),
          ]}
        >
          {`${numberLabel} · ${brandLabel}`}
        </Text>

        <Spacer />
      </VStack>
    );
  }

  // ── 5. Medium (`systemMedium`, 4×2 — signature 3-tier stationery card) ───
  return (
    <VStack
      alignment="center"
      spacing={6}
      modifiers={[
        containerBackground(bg, 'widget'),
        widgetURL(url),
        padding({ horizontal: 26, vertical: 16 }),
        frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'center' }),
      ]}
    >
      <Spacer />

      <Text
        modifiers={[
          font({ family: 'Charter-Bold', size: 21 }),
          foregroundStyle(inkTitle),
          lineLimit(1),
          multilineTextAlignment('center'),
        ]}
      >
        {title}
      </Text>

      <Text
        modifiers={[
          font({ family: 'Avenir Next', size: 14.5, weight: 'regular' }),
          lineSpacing(2),
          foregroundStyle(inkBody),
          lineLimit(2),
          multilineTextAlignment('center'),
        ]}
      >
        {shortCouplet}
      </Text>

      <Text
        modifiers={[
          font({ family: 'Avenir Next', size: 11.5, weight: 'medium' }),
          monospacedDigit(),
          foregroundStyle(inkSubtle),
          opacity(0.72),
          lineLimit(1),
          multilineTextAlignment('center'),
        ]}
      >
        {numberLabel}
      </Text>

      <Spacer />
    </VStack>
  );
};

const DailyHymnWidget = createWidget<DailyHymnWidgetProps>(
  'DailyHymnWidget',
  DailyHymnWidgetView,
  {
    hymnId: '63',
    eyebrow: 'HIMNO DEL DÍA',
    numberLabel: 'Himno 63',
    title: 'Con Gratitud ¡Oh Santo Dios!',
    category: 'Gratitud',
    shortCouplet: 'Es para siempre tu bondad,\nEs para siempre tu amor.',
    featuredText:
      'Es para siempre tu bondad,\nEs para siempre tu amor;\nTu Gracia es dulce sin igual,\nPorque tú sólo eres amor.',
    featuredLabel: 'CORO',
    featuredItalic: true,
    stanzaOneText:
      'Con gratitud, ¡Oh santo Dios!\nBendice mi alma tu bondad;\nHay en mi pecho la dulce canción\nQue solo tú sabes amar.',
    stanzaOneLabel: '1',
    secondSectionText:
      'Es para siempre tu bondad,\nEs para siempre tu amor;\nTu Gracia es dulce sin igual,\nPorque tú sólo eres amor.',
    secondSectionLabel: 'CORO',
    secondSectionItalic: true,
    hasAudio: true,
    brandLabel: 'El Buen Pastor',
    deepLinkUrl: 'el-buen-pastor-himnario://hymn/63',
  },
);

export default DailyHymnWidget;
