/**
 * DailyHymnWidget — iOS Home Screen & Lock Screen Widget ("Himno del Día")
 * powered by `expo-widgets` + `@expo/ui/swift-ui`.
 *
 * Minimal centered editorial card modeled on warm printed stationery:
 * - Warm linen paper background (`#F2EFE7`) with crisp deep ink (`#181512`) and a quiet
 *   El Buen Pastor burgundy whisper (`#6E1619`) for the hymn number — zero icons, zero
 *   header bars, zero badges, zero divider clutter.
 * - Uses our app's native typography: New York serif (`design: 'serif'`) for titles and
 *   lyrics (italic for chorus, matching the hymn reader) and San Francisco for the hymn number.
 *
 * Constraints:
 * - Begins with `'widget';` and runs serialized inside the WidgetKit extension,
 *   so it MUST NOT reference module-scope variables or helper functions.
 * - All stack children are flat arrays (no nested mapped arrays).
 * - Cross-free iconography (pure typography) per doctrinal rule.
 */
import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  italic,
  kerning,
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

  // Signature warm linen paper palette (stays calm & legible on both light & dark wallpapers)
  const bg = '#F2EFE7';
  const inkTitle = '#181512';
  const inkBody = '#24201C';
  const inkAccent = '#6E1619';
  const inkMuted = '#736860';

  const numberLabel = props.numberLabel || 'N.º 63';
  const title = props.title || 'Con Gratitud ¡Oh Santo Dios!';
  const featuredText =
    props.featuredText ||
    'Es para siempre tu bondad,\nEs para siempre tu amor;\nTu Gracia es dulce sin igual,\nPorque tú sólo eres amor.';
  const featuredItalic = props.featuredItalic !== false;
  const stanzaOneText =
    props.stanzaOneText ||
    'Con gratitud, ¡Oh santo Dios!\nBendice mi alma tu bondad;\nHay en mi pecho la dulce canción\nQue solo tú sabes amar.';
  const secondSectionText = props.secondSectionText || featuredText;
  const secondSectionItalic = props.secondSectionItalic !== false;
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
            font({ design: 'serif', size: 12, weight: 'bold' }),
            monospacedDigit(),
            lineLimit(1),
          ]}
        >
          {`${numberLabel} · ${title}`}
        </Text>
        <Text
          modifiers={
            featuredItalic
              ? [
                  font({ design: 'serif', size: 11.5, weight: 'regular' }),
                  italic(),
                  lineLimit(2),
                ]
              : [
                  font({ design: 'serif', size: 11.5, weight: 'regular' }),
                  lineLimit(2),
                ]
          }
        >
          {featuredText}
        </Text>
      </VStack>
    );
  }

  // ── 2. Small (`systemSmall`, 2×2 — centered stationery card) ─────────────
  if (isSmall) {
    return (
      <VStack
        alignment="center"
        spacing={6}
        modifiers={[
          containerBackground(bg, 'widget'),
          widgetURL(url),
          padding({ horizontal: 14, vertical: 14 }),
          frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'center' }),
        ]}
      >
        <Spacer />

        <Text
          modifiers={[
            font({ design: 'serif', size: 16.5, weight: 'bold' }),
            foregroundStyle(inkTitle),
            lineLimit(2),
            multilineTextAlignment('center'),
          ]}
        >
          {title}
        </Text>

        <Text
          modifiers={
            featuredItalic
              ? [
                  font({ design: 'serif', size: 12.5, weight: 'regular' }),
                  italic(),
                  lineSpacing(2),
                  foregroundStyle(inkBody),
                  lineLimit(4),
                  multilineTextAlignment('center'),
                ]
              : [
                  font({ design: 'serif', size: 12.5, weight: 'regular' }),
                  lineSpacing(2),
                  foregroundStyle(inkBody),
                  lineLimit(4),
                  multilineTextAlignment('center'),
                ]
          }
        >
          {featuredText}
        </Text>

        <Text
          modifiers={[
            font({ size: 10.5, weight: 'medium' }),
            monospacedDigit(),
            foregroundStyle(inkAccent),
            opacity(0.74),
            lineLimit(1),
            multilineTextAlignment('center'),
          ]}
        >
          {numberLabel}
        </Text>

        <Spacer />
      </VStack>
    );
  }

  // ── 3. Extra Large (iPad `systemExtraLarge`, 6×4 editorial spread) ───────
  if (isExtraLarge) {
    return (
      <VStack
        alignment="center"
        spacing={14}
        modifiers={[
          containerBackground(bg, 'widget'),
          widgetURL(url),
          padding({ horizontal: 28, vertical: 24 }),
          frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'center' }),
        ]}
      >
        <Spacer />

        <VStack alignment="center" spacing={4}>
          <Text
            modifiers={[
              font({ size: 11.5, weight: 'semibold' }),
              kerning(0.8),
              monospacedDigit(),
              foregroundStyle(inkAccent),
              opacity(0.76),
              lineLimit(1),
            ]}
          >
            {numberLabel}
          </Text>
          <Text
            modifiers={[
              font({ design: 'serif', size: 25, weight: 'bold' }),
              foregroundStyle(inkTitle),
              lineLimit(2),
              multilineTextAlignment('center'),
            ]}
          >
            {title}
          </Text>
        </VStack>

        <HStack alignment="top" spacing={28}>
          <VStack
            alignment="center"
            spacing={6}
            modifiers={[
              frame({ maxWidth: Infinity, alignment: 'center' }),
            ]}
          >
            <Text
              modifiers={[
                font({ design: 'serif', size: 15.5, weight: 'regular' }),
                lineSpacing(3.5),
                foregroundStyle(inkBody),
                lineLimit(6),
                multilineTextAlignment('center'),
              ]}
            >
              {stanzaOneText}
            </Text>
          </VStack>

          <VStack
            alignment="center"
            spacing={6}
            modifiers={[
              frame({ maxWidth: Infinity, alignment: 'center' }),
            ]}
          >
            <Text
              modifiers={
                secondSectionItalic
                  ? [
                      font({ design: 'serif', size: 15.5, weight: 'regular' }),
                      italic(),
                      lineSpacing(3.5),
                      foregroundStyle(inkTitle),
                      opacity(0.92),
                      lineLimit(6),
                      multilineTextAlignment('center'),
                    ]
                  : [
                      font({ design: 'serif', size: 15.5, weight: 'regular' }),
                      lineSpacing(3.5),
                      foregroundStyle(inkBody),
                      lineLimit(6),
                      multilineTextAlignment('center'),
                    ]
              }
            >
              {secondSectionText}
            </Text>
          </VStack>
        </HStack>

        <Text
          modifiers={[
            font({ size: 11, weight: 'regular' }),
            foregroundStyle(inkMuted),
            opacity(0.78),
            lineLimit(1),
          ]}
        >
          {brandLabel}
        </Text>

        <Spacer />
      </VStack>
    );
  }

  // ── 4. Large (`systemLarge`, 4×4 centered devotional page) ───────────────
  if (isLarge) {
    return (
      <VStack
        alignment="center"
        spacing={12}
        modifiers={[
          containerBackground(bg, 'widget'),
          widgetURL(url),
          padding({ horizontal: 24, vertical: 22 }),
          frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'center' }),
        ]}
      >
        <Spacer />

        <VStack alignment="center" spacing={4}>
          <Text
            modifiers={[
              font({ size: 11, weight: 'semibold' }),
              kerning(0.8),
              monospacedDigit(),
              foregroundStyle(inkAccent),
              opacity(0.76),
              lineLimit(1),
            ]}
          >
            {numberLabel}
          </Text>

          <Text
            modifiers={[
              font({ design: 'serif', size: 22, weight: 'bold' }),
              foregroundStyle(inkTitle),
              lineLimit(2),
              multilineTextAlignment('center'),
            ]}
          >
            {title}
          </Text>
        </VStack>

        <Text
          modifiers={[
            font({ design: 'serif', size: 14.5, weight: 'regular' }),
            lineSpacing(3),
            foregroundStyle(inkBody),
            lineLimit(4),
            multilineTextAlignment('center'),
          ]}
        >
          {stanzaOneText}
        </Text>

        {secondSectionText ? (
          <Text
            modifiers={
              secondSectionItalic
                ? [
                    font({ design: 'serif', size: 14.5, weight: 'regular' }),
                    italic(),
                    lineSpacing(3),
                    foregroundStyle(inkTitle),
                    opacity(0.92),
                    lineLimit(4),
                    multilineTextAlignment('center'),
                  ]
                : [
                    font({ design: 'serif', size: 14.5, weight: 'regular' }),
                    lineSpacing(3),
                    foregroundStyle(inkBody),
                    lineLimit(4),
                    multilineTextAlignment('center'),
                  ]
            }
          >
            {secondSectionText}
          </Text>
        ) : null}

        <Text
          modifiers={[
            font({ size: 11, weight: 'regular' }),
            foregroundStyle(inkMuted),
            opacity(0.76),
            lineLimit(1),
          ]}
        >
          {brandLabel}
        </Text>

        <Spacer />
      </VStack>
    );
  }

  // ── 5. Medium (`systemMedium`, 4×2 — centered signature card) ────────────
  return (
    <VStack
      alignment="center"
      spacing={6}
      modifiers={[
        containerBackground(bg, 'widget'),
        widgetURL(url),
        padding({ horizontal: 22, vertical: 15 }),
        frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'center' }),
      ]}
    >
      <Spacer />

      <Text
        modifiers={[
          font({ design: 'serif', size: 19.5, weight: 'bold' }),
          foregroundStyle(inkTitle),
          lineLimit(2),
          multilineTextAlignment('center'),
        ]}
      >
        {title}
      </Text>

      <Text
        modifiers={
          featuredItalic
            ? [
                font({ design: 'serif', size: 13.5, weight: 'regular' }),
                italic(),
                lineSpacing(2.5),
                foregroundStyle(inkBody),
                lineLimit(3),
                multilineTextAlignment('center'),
              ]
            : [
                font({ design: 'serif', size: 13.5, weight: 'regular' }),
                lineSpacing(2.5),
                foregroundStyle(inkBody),
                lineLimit(3),
                multilineTextAlignment('center'),
              ]
        }
      >
        {featuredText}
      </Text>

      <Text
        modifiers={[
          font({ size: 11, weight: 'medium' }),
          monospacedDigit(),
          foregroundStyle(inkAccent),
          opacity(0.74),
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
    numberLabel: 'N.º 63',
    title: 'Con Gratitud ¡Oh Santo Dios!',
    category: 'Gratitud',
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
