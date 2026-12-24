/**
 * DailyHymnWidget (Android) — Home Screen Widget ("Himno del Día")
 * powered by `expo-widgets` + `@expo/ui/jetpack-compose` (Glance renderer).
 *
 * Constraints verified against `expo-widgets/android/ExpoWidgetEmittableTree.kt`:
 * - Begins with `'widget';` and runs inside the dedicated Android Hermes widget runtime.
 * - Uses only Glance-supported components (`Column`, `Row`, `Spacer`, `Text`) and
 *   modifiers (`fillMaxSize`, `fillMaxWidth`, `height`, `padding`, `background`, `cornerRadius`).
 * - Cross-free, Sacred Ink light/dark adaptive palette.
 */
import { Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  padding,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { DailyHymnWidgetProps } from './DailyHymnWidget';

const DailyHymnAndroidWidgetView = (
  props: DailyHymnWidgetProps,
  environment: WidgetEnvironment,
) => {
  'widget';
  const isDark = environment.colorScheme === 'dark';

  const bg = isDark ? '#121112' : '#FAF5EE';
  const accent = isDark ? '#FDF9F2' : '#6E1619';
  const textPrimary = isDark ? '#F7F2E9' : '#1C1716';
  const textSecondary = isDark ? '#A69B95' : '#736762';

  const eyebrow = props.eyebrow || 'HIMNO DEL DÍA';
  const numberLabel = props.numberLabel || 'N.º 63';
  const title = props.title || 'Con Gratitud ¡Oh Santo Dios!';
  const featuredText =
    props.featuredText ||
    'Es para siempre tu bondad,\nEs para siempre tu amor;\nTu Gracia es dulce sin igual,\nPorque tú sólo eres amor.';
  const featuredLabel = props.featuredLabel || 'CORO';
  const brandLabel = props.brandLabel || 'El Buen Pastor';

  return (
    <Column
      modifiers={[
        fillMaxSize(),
        cornerRadius(20),
        background(bg),
        padding(16, 14, 16, 14),
      ]}
    >
      <Text
        color={accent}
        maxLines={1}
        style={{ fontSize: 10, fontWeight: '700' }}
      >
        {`${eyebrow} · ${numberLabel}`}
      </Text>

      <Spacer modifiers={[height(4)]} />

      <Text
        color={textPrimary}
        maxLines={1}
        style={{ fontSize: 15, fontWeight: '700' }}
      >
        {title}
      </Text>

      <Spacer modifiers={[height(6)]} />

      <Text
        color={textPrimary}
        maxLines={4}
        style={{ fontSize: 13, fontWeight: '400' }}
      >
        {featuredText}
      </Text>

      <Spacer modifiers={[height(8)]} />

      <Row modifiers={[fillMaxWidth()]}>
        <Text
          color={textSecondary}
          maxLines={1}
          style={{ fontSize: 11, fontWeight: '600' }}
        >
          {`${featuredLabel} · ${brandLabel}`}
        </Text>
      </Row>
    </Column>
  );
};

const DailyHymnWidget = createWidget<DailyHymnWidgetProps>(
  'DailyHymnWidget',
  DailyHymnAndroidWidgetView,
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
