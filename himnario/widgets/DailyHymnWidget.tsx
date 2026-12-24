/**
 * DailyHymnWidget — iOS Home Screen & Lock Screen Widget ("Himno del Día")
 * powered by `expo-widgets` + `@expo/ui/swift-ui`.
 *
 * Editorial printed-hymnal layout across all 5 iOS widget families:
 * - systemSmall: compact bookplate (number, serif title, hairline, 2–3 lyric lines)
 * - systemMedium: signature hymnal slip (masthead, title, accent rule, 3–4 poetic lines, stanza cue)
 * - systemLarge: full printed page (masthead, title, Estrofa 1 + Coro, colophon & audio indicator)
 * - systemExtraLarge (iPad): open-book 2-column spread (Estrofa 1 left | Coro / Estrofa 2 right)
 * - accessoryRectangular (Lock Screen): clean 3-line poetic snippet
 *
 * Constraints:
 * - Begins with `'widget';` and runs serialized inside the WidgetKit extension,
 *   so it MUST NOT reference module-scope variables or helper functions.
 * - All stack children are flat arrays (no nested mapped arrays).
 * - Cross-free iconography (`text.book.closed`, `speaker.wave.2`) per doctrinal rule.
 */
import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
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
  const isDark = environment.colorScheme === 'dark';
  const family = environment.widgetFamily ?? 'systemMedium';
  const isAccessory = family === 'accessoryRectangular';
  const isSmall = family === 'systemSmall';
  const isLarge = family === 'systemLarge';
  const isExtraLarge = family === 'systemExtraLarge';

  const bg = isDark ? '#121112' : '#FAF5EE';
  const accent = isDark ? '#FDF9F2' : '#6E1619';
  const ruleColor = isDark ? '#E2A4A7' : '#6E1619';
  const textPrimary = isDark ? '#F7F2E9' : '#1C1716';
  const textSecondary = isDark ? '#A69B95' : '#736762';

  const eyebrow = props.eyebrow || 'HIMNO DEL DÍA';
  const numberLabel = props.numberLabel || 'N.º 63';
  const title = props.title || 'Con Gratitud ¡Oh Santo Dios!';
  const category = props.category || '';
  const featuredText =
    props.featuredText ||
    'Es para siempre tu bondad,\nEs para siempre tu amor;\nTu Gracia es dulce sin igual,\nPorque tú sólo eres amor.';
  const featuredLabel = props.featuredLabel || 'CORO';
  const featuredItalic = props.featuredItalic !== false;
  const stanzaOneText =
    props.stanzaOneText ||
    'Con gratitud, ¡Oh santo Dios!\nBendice mi alma tu bondad;\nHay en mi pecho la dulce canción\nQue solo tú sabes amar.';
  const stanzaOneLabel = props.stanzaOneLabel || '1';
  const secondSectionText = props.secondSectionText || featuredText;
  const secondSectionLabel = props.secondSectionLabel || featuredLabel;
  const secondSectionItalic = props.secondSectionItalic !== false;
  const hasAudio = Boolean(props.hasAudio);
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
        <HStack alignment="center" spacing={4}>
          <Image systemName="text.book.closed" size={10} />
          <Text
            modifiers={[
              font({ size: 11, weight: 'bold' }),
              monospacedDigit(),
              lineLimit(1),
            ]}
          >
            {`${numberLabel} · ${title}`}
          </Text>
        </HStack>
        <Text
          modifiers={
            featuredItalic
              ? [
                  font({ design: 'serif', size: 12, weight: 'regular' }),
                  italic(),
                  lineLimit(2),
                ]
              : [
                  font({ design: 'serif', size: 12, weight: 'regular' }),
                  lineLimit(2),
                ]
          }
        >
          {featuredText}
        </Text>
      </VStack>
    );
  }

  // ── 2. Small (`systemSmall`, 2×2) ────────────────────────────────────────
  if (isSmall) {
    return (
      <VStack
        alignment="leading"
        spacing={5}
        modifiers={[
          containerBackground(bg, 'widget'),
          widgetURL(url),
          padding({ horizontal: 14, vertical: 13 }),
          frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
        ]}
      >
        <HStack alignment="center" spacing={4}>
          <Image systemName="text.book.closed" size={10} color={accent} />
          <Text
            modifiers={[
              font({ size: 9.5, weight: 'bold' }),
              kerning(1.0),
              monospacedDigit(),
              foregroundStyle(accent),
              lineLimit(1),
            ]}
          >
            {numberLabel}
          </Text>
          <Spacer />
        </HStack>

        <Text
          modifiers={[
            font({ design: 'serif', size: 13.5, weight: 'bold' }),
            foregroundStyle(textPrimary),
            lineLimit(2),
            multilineTextAlignment('leading'),
          ]}
        >
          {title}
        </Text>

        <VStack
          modifiers={[
            frame({ width: 24, height: 1 }),
            background(ruleColor),
            opacity(0.35),
          ]}
        >
          <Spacer />
        </VStack>

        <Text
          modifiers={
            featuredItalic
              ? [
                  font({ design: 'serif', size: 11.5, weight: 'regular' }),
                  italic(),
                  lineSpacing(1.5),
                  foregroundStyle(textPrimary),
                  opacity(0.9),
                  lineLimit(3),
                  multilineTextAlignment('leading'),
                ]
              : [
                  font({ design: 'serif', size: 11.5, weight: 'regular' }),
                  lineSpacing(1.5),
                  foregroundStyle(textPrimary),
                  opacity(0.9),
                  lineLimit(3),
                  multilineTextAlignment('leading'),
                ]
          }
        >
          {featuredText}
        </Text>

        <Spacer />
      </VStack>
    );
  }

  // ── 3. Extra Large (iPad `systemExtraLarge`, 6×4 open-book spread) ───────
  if (isExtraLarge) {
    return (
      <VStack
        alignment="leading"
        spacing={12}
        modifiers={[
          containerBackground(bg, 'widget'),
          widgetURL(url),
          padding({ horizontal: 24, vertical: 20 }),
          frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
        ]}
      >
        <HStack alignment="center" spacing={6}>
          <Image systemName="text.book.closed" size={13} color={accent} />
          <Text
            modifiers={[
              font({ size: 11, weight: 'bold' }),
              kerning(1.5),
              foregroundStyle(accent),
              lineLimit(1),
            ]}
          >
            {eyebrow}
          </Text>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 11.5, weight: 'semibold' }),
              monospacedDigit(),
              foregroundStyle(textSecondary),
              lineLimit(1),
            ]}
          >
            {category ? `${numberLabel} · ${category}` : numberLabel}
          </Text>
        </HStack>

        <HStack alignment="top" spacing={22}>
          {/* Left Page: Title + Rule + Estrofa 1 */}
          <VStack
            alignment="leading"
            spacing={10}
            modifiers={[
              frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
            ]}
          >
            <Text
              modifiers={[
                font({ design: 'serif', size: 22, weight: 'bold' }),
                foregroundStyle(accent),
                lineLimit(2),
                multilineTextAlignment('leading'),
              ]}
            >
              {title}
            </Text>

            <VStack
              modifiers={[
                frame({ width: 34, height: 1 }),
                background(ruleColor),
                opacity(0.38),
              ]}
            >
              <Spacer />
            </VStack>

            <Text
              modifiers={[
                font({ size: 10, weight: 'bold' }),
                kerning(1.4),
                foregroundStyle(textSecondary),
                lineLimit(1),
              ]}
            >
              {stanzaOneLabel}
            </Text>

            <Text
              modifiers={[
                font({ design: 'serif', size: 15, weight: 'regular' }),
                lineSpacing(3.5),
                foregroundStyle(textPrimary),
                lineLimit(6),
                multilineTextAlignment('leading'),
              ]}
            >
              {stanzaOneText}
            </Text>

            <Spacer />
          </VStack>

          {/* Center Spine Hairline */}
          <VStack
            modifiers={[
              frame({ minWidth: 0.5, maxWidth: 0.5, maxHeight: Infinity }),
              background(textSecondary),
              opacity(0.22),
            ]}
          >
            <Spacer />
          </VStack>

          {/* Right Page: Coro / Estrofa 2 + Colophon */}
          <VStack
            alignment="leading"
            spacing={10}
            modifiers={[
              frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
            ]}
          >
            {secondSectionLabel ? (
              <Text
                modifiers={[
                  font({ size: 10, weight: 'bold' }),
                  kerning(1.5),
                  foregroundStyle(accent),
                  lineLimit(1),
                ]}
              >
                {secondSectionLabel}
              </Text>
            ) : null}

            <Text
              modifiers={
                secondSectionItalic
                  ? [
                      font({ design: 'serif', size: 15.5, weight: 'medium' }),
                      italic(),
                      lineSpacing(3.5),
                      foregroundStyle(textPrimary),
                      lineLimit(7),
                      multilineTextAlignment('leading'),
                    ]
                  : [
                      font({ design: 'serif', size: 15, weight: 'regular' }),
                      lineSpacing(3.5),
                      foregroundStyle(textPrimary),
                      lineLimit(7),
                      multilineTextAlignment('leading'),
                    ]
              }
            >
              {secondSectionText}
            </Text>

            <Spacer />

            <HStack alignment="center" spacing={6}>
              <Spacer />
              {hasAudio ? (
                <Image systemName="speaker.wave.2" size={11} color={textSecondary} />
              ) : null}
              <Text
                modifiers={[
                  font({ size: 11, weight: 'medium' }),
                  foregroundStyle(textSecondary),
                  opacity(0.85),
                  lineLimit(1),
                ]}
              >
                {brandLabel}
              </Text>
            </HStack>
          </VStack>
        </HStack>
      </VStack>
    );
  }

  // ── 4. Large (`systemLarge`, 4×4 full printed page) ──────────────────────
  if (isLarge) {
    return (
      <VStack
        alignment="leading"
        spacing={10}
        modifiers={[
          containerBackground(bg, 'widget'),
          widgetURL(url),
          padding({ horizontal: 22, vertical: 18 }),
          frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
        ]}
      >
        <HStack alignment="center" spacing={6}>
          <Image systemName="text.book.closed" size={12} color={accent} />
          <Text
            modifiers={[
              font({ size: 10.5, weight: 'bold' }),
              kerning(1.4),
              foregroundStyle(accent),
              lineLimit(1),
            ]}
          >
            {eyebrow}
          </Text>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 11, weight: 'semibold' }),
              monospacedDigit(),
              foregroundStyle(textSecondary),
              lineLimit(1),
            ]}
          >
            {category ? `${numberLabel} · ${category}` : numberLabel}
          </Text>
        </HStack>

        <Text
          modifiers={[
            font({ design: 'serif', size: 19, weight: 'bold' }),
            foregroundStyle(accent),
            lineLimit(2),
            multilineTextAlignment('leading'),
          ]}
        >
          {title}
        </Text>

        <VStack
          modifiers={[
            frame({ width: 32, height: 1 }),
            background(ruleColor),
            opacity(0.35),
          ]}
        >
          <Spacer />
        </VStack>

        {/* Estrofa 1 */}
        <VStack alignment="leading" spacing={3}>
          <Text
            modifiers={[
              font({ size: 9.5, weight: 'bold' }),
              kerning(1.2),
              foregroundStyle(textSecondary),
              lineLimit(1),
            ]}
          >
            {stanzaOneLabel}
          </Text>
          <Text
            modifiers={[
              font({ design: 'serif', size: 14, weight: 'regular' }),
              lineSpacing(2.5),
              foregroundStyle(textPrimary),
              lineLimit(4),
              multilineTextAlignment('leading'),
            ]}
          >
            {stanzaOneText}
          </Text>
        </VStack>

        {/* Coro / Estrofa 2 */}
        {secondSectionText ? (
          <VStack alignment="leading" spacing={3}>
            {secondSectionLabel ? (
              <Text
                modifiers={[
                  font({ size: 9.5, weight: 'bold' }),
                  kerning(1.4),
                  foregroundStyle(accent),
                  lineLimit(1),
                ]}
              >
                {secondSectionLabel}
              </Text>
            ) : null}
            <Text
              modifiers={
                secondSectionItalic
                  ? [
                      font({ design: 'serif', size: 14, weight: 'medium' }),
                      italic(),
                      lineSpacing(2.5),
                      foregroundStyle(textPrimary),
                      lineLimit(5),
                      multilineTextAlignment('leading'),
                    ]
                  : [
                      font({ design: 'serif', size: 14, weight: 'regular' }),
                      lineSpacing(2.5),
                      foregroundStyle(textPrimary),
                      lineLimit(5),
                      multilineTextAlignment('leading'),
                    ]
              }
            >
              {secondSectionText}
            </Text>
          </VStack>
        ) : null}

        <Spacer />

        <HStack alignment="center" spacing={6}>
          {hasAudio ? (
            <Image systemName="speaker.wave.2" size={11} color={accent} />
          ) : null}
          <Text
            modifiers={[
              font({ size: 11, weight: 'medium' }),
              foregroundStyle(textSecondary),
              opacity(0.85),
              lineLimit(1),
            ]}
          >
            {brandLabel}
          </Text>
          <Spacer />
        </HStack>
      </VStack>
    );
  }

  // ── 5. Medium (`systemMedium`, 4×2 signature hymnal slip) ────────────────
  return (
    <VStack
      alignment="leading"
      spacing={6}
      modifiers={[
        containerBackground(bg, 'widget'),
        widgetURL(url),
        padding({ horizontal: 16, vertical: 13 }),
        frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
      ]}
    >
      <HStack alignment="center" spacing={5}>
        <Image systemName="text.book.closed" size={11} color={accent} />
        <Text
          modifiers={[
            font({ size: 9.5, weight: 'bold' }),
            kerning(1.4),
            foregroundStyle(accent),
            lineLimit(1),
          ]}
        >
          {eyebrow}
        </Text>
        <Spacer />
        <Text
          modifiers={[
            font({ size: 11, weight: 'bold' }),
            monospacedDigit(),
            foregroundStyle(accent),
            lineLimit(1),
          ]}
        >
          {numberLabel}
        </Text>
      </HStack>

      <Text
        modifiers={[
          font({ design: 'serif', size: 15.5, weight: 'bold' }),
          foregroundStyle(textPrimary),
          lineLimit(1),
        ]}
      >
        {title}
      </Text>

      <VStack
        modifiers={[
          frame({ width: 26, height: 1 }),
          background(ruleColor),
          opacity(0.35),
        ]}
      >
        <Spacer />
      </VStack>

      <Text
        modifiers={
          featuredItalic
            ? [
                font({ design: 'serif', size: 13, weight: 'regular' }),
                italic(),
                lineSpacing(2),
                foregroundStyle(textPrimary),
                opacity(0.94),
                lineLimit(3),
                multilineTextAlignment('leading'),
              ]
            : [
                font({ design: 'serif', size: 13, weight: 'regular' }),
                lineSpacing(2),
                foregroundStyle(textPrimary),
                opacity(0.94),
                lineLimit(3),
                multilineTextAlignment('leading'),
              ]
        }
      >
        {featuredText}
      </Text>

      <Spacer />

      <HStack alignment="center" spacing={6}>
        <Text
          modifiers={[
            font({ size: 9.5, weight: 'bold' }),
            kerning(1.2),
            foregroundStyle(accent),
            opacity(0.85),
            lineLimit(1),
          ]}
        >
          {featuredLabel}
        </Text>
        <Spacer />
        {hasAudio ? (
          <Image systemName="speaker.wave.2" size={10} color={textSecondary} />
        ) : null}
        <Text
          modifiers={[
            font({ size: 10, weight: 'medium' }),
            foregroundStyle(textSecondary),
            opacity(0.82),
            lineLimit(1),
          ]}
        >
          {category || brandLabel}
        </Text>
      </HStack>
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
