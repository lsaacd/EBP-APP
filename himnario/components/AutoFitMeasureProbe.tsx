/**
 * AutoFitMeasureProbe — Featherweight invisible off-screen probe that measures
 * the exact CoreText / Android single-line pixel width of the top 1–3 widest
 * candidate lines in the active hymn using the exact active typeface, weight,
 * letter spacing, and word spacing.
 *
 * Mounts zero views when `enabled` is false. Never triggers layout thrashing or
 * loops because measurements are deduplicated by `probeKey` and a 0.5px floor.
 */
import React, { useCallback, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { FontToken } from '../theme/fonts';
import {
  AUTO_FIT_PROBE_FONT_SIZE,
  type AutoFitLineCandidate,
} from '../utils/readerLayoutFit';
import { renderWordSpacedLine } from '../utils/wordSpacing';

export interface AutoFitMeasureProbeProps {
  enabled: boolean;
  probeKey: string;
  candidates: readonly AutoFitLineCandidate[];
  lyricFont: FontToken;
  coroFont: FontToken;
  letterSpacingPct: number;
  wordSpacingPct: number;
  onMeasuredWidth: (probeKey: string, maxWidth: number) => void;
}

const AutoFitMeasureProbe = React.memo(function AutoFitMeasureProbe({
  enabled,
  probeKey,
  candidates,
  lyricFont,
  coroFont,
  letterSpacingPct,
  wordSpacingPct,
  onMeasuredWidth,
}: AutoFitMeasureProbeProps) {
  const stateRef = useRef<{
    key: string;
    widths: Map<number, number>;
    lastReported: number;
  }>({
    key: '',
    widths: new Map(),
    lastReported: 0,
  });

  const handleLayout = useCallback(
    (index: number, width: number) => {
      if (!Number.isFinite(width) || width <= 0) return;
      if (stateRef.current.key !== probeKey) {
        stateRef.current = {
          key: probeKey,
          widths: new Map(),
          lastReported: 0,
        };
      }
      stateRef.current.widths.set(index, width);
      if (stateRef.current.widths.size < candidates.length) return;

      let maxW = 0;
      stateRef.current.widths.forEach((w) => {
        if (w > maxW) maxW = w;
      });
      if (maxW > 0 && Math.abs(maxW - stateRef.current.lastReported) >= 0.5) {
        stateRef.current.lastReported = maxW;
        onMeasuredWidth(probeKey, maxW);
      }
    },
    [candidates.length, onMeasuredWidth, probeKey],
  );

  if (!enabled || candidates.length === 0) return null;

  const probeLetterSpacing = (AUTO_FIT_PROBE_FONT_SIZE * letterSpacingPct) / 100;
  const probeLineHeight = Math.round(AUTO_FIT_PROBE_FONT_SIZE * 1.3);

  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={styles.probeStage}
    >
      {candidates.map((item, idx) => (
        <Text
          key={`${probeKey}:${idx}`}
          numberOfLines={1}
          allowFontScaling={true}
          onLayout={(e) => handleLayout(idx, e.nativeEvent.layout.width)}
          style={[
            item.isCoro ? coroFont : lyricFont,
            styles.probeLine,
            {
              fontSize: AUTO_FIT_PROBE_FONT_SIZE,
              lineHeight: probeLineHeight,
              letterSpacing: probeLetterSpacing,
            },
          ]}
        >
          {renderWordSpacedLine(
            item.text,
            AUTO_FIT_PROBE_FONT_SIZE,
            wordSpacingPct,
            probeLetterSpacing,
          )}
        </Text>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  probeStage: {
    position: 'absolute',
    left: -10000,
    top: 0,
    width: 3200,
    opacity: 0,
    alignItems: 'flex-start',
  },
  probeLine: {
    alignSelf: 'flex-start',
  },
});

export default AutoFitMeasureProbe;
