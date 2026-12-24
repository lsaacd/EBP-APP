/**
 * DailyHymnWidget (Android) — Home Screen Widget ("Himno del Día")
 * powered by `expo-widgets` + `@expo/ui/jetpack-compose` (Glance renderer).
 *
 * Minimal, spacious editorial card matching iOS DailyHymnWidget:
 * - Warm linen paper (`#F2EFE7`), crisp deep ink (`#12100E` / `#1E1B18`), quiet `#6E1619` caption.
 * - Brief 2-line poetic couplet with generous breathing room.
 */
import { Column, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  height,
  padding,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { DailyHymnWidgetProps } from './DailyHymnWidget';

const DailyHymnAndroidWidgetView = (
  props: DailyHymnWidgetProps,
  _environment: WidgetEnvironment,
) => {
  'widget';
  const bg = '#F2EFE7';
  const inkTitle = '#12100E';
  const inkBody = '#1E1B18';
  const inkSubtle = '#6E1619';

  const numberLabel = props.numberLabel || 'Himno 63';
  const title = props.title || 'Con Gratitud ¡Oh Santo Dios!';
  const shortCouplet =
    props.shortCouplet ||
    'Es para siempre tu bondad,\nEs para siempre tu amor.';

  return (
    <Column
      horizontalAlignment="center"
      verticalAlignment="center"
      modifiers={[
        fillMaxSize(),
        cornerRadius(24),
        background(bg),
        padding(22, 16, 22, 16),
      ]}
    >
      <Text
        color={inkTitle}
        maxLines={2}
        style={{ fontSize: 18, fontWeight: '700', textAlign: 'center' }}
      >
        {title}
      </Text>

      <Spacer modifiers={[height(6)]} />

      <Text
        color={inkBody}
        maxLines={2}
        style={{ fontSize: 14, fontWeight: '400', textAlign: 'center' }}
      >
        {shortCouplet}
      </Text>

      <Spacer modifiers={[height(6)]} />

      <Text
        color={inkSubtle}
        maxLines={1}
        style={{ fontSize: 11.5, fontWeight: '500', textAlign: 'center' }}
      >
        {numberLabel}
      </Text>
    </Column>
  );
};

const DailyHymnWidget = createWidget<DailyHymnWidgetProps>(
  'DailyHymnWidget',
  DailyHymnAndroidWidgetView,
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
