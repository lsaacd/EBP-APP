/**
 * DailyHymnWidget (Android) — Home Screen Widget ("Himno del Día")
 * powered by `expo-widgets` + `@expo/ui/jetpack-compose` (Glance renderer).
 *
 * Minimal centered editorial card matching the iOS DailyHymnWidget:
 * - Warm linen paper (`#F2EFE7`), crisp deep ink (`#181512`), quiet burgundy hymn number (`#6E1619`).
 * - Pure centered typography (title, lyric lines, hymn number) with zero header/icon clutter.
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
  const inkTitle = '#181512';
  const inkBody = '#24201C';
  const inkAccent = '#6E1619';

  const numberLabel = props.numberLabel || 'N.º 63';
  const title = props.title || 'Con Gratitud ¡Oh Santo Dios!';
  const featuredText =
    props.featuredText ||
    'Es para siempre tu bondad,\nEs para siempre tu amor;\nTu Gracia es dulce sin igual,\nPorque tú sólo eres amor.';
  const featuredItalic = props.featuredItalic !== false;

  return (
    <Column
      horizontalAlignment="center"
      verticalAlignment="center"
      modifiers={[
        fillMaxSize(),
        cornerRadius(22),
        background(bg),
        padding(18, 14, 18, 14),
      ]}
    >
      <Text
        color={inkTitle}
        maxLines={2}
        style={{ fontSize: 17, fontWeight: '700', textAlign: 'center' }}
      >
        {title}
      </Text>

      <Spacer modifiers={[height(6)]} />

      <Text
        color={inkBody}
        maxLines={4}
        style={{
          fontSize: 13.5,
          fontWeight: '400',
          fontStyle: featuredItalic ? 'italic' : 'normal',
          textAlign: 'center',
        }}
      >
        {featuredText}
      </Text>

      <Spacer modifiers={[height(6)]} />

      <Text
        color={inkAccent}
        maxLines={1}
        style={{ fontSize: 11, fontWeight: '600', textAlign: 'center' }}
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
