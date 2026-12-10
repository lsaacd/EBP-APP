/**
 * renderWordSpacedLine — Renders a single hymn lyric line with optional Word Spacing
 * (`-20%` to `+20%`) layered cleanly alongside Character Spacing (`letterSpacing`).
 *
 * - At default `wordSpacingPct === 0`, returns the raw string directly (zero extra nodes).
 * - When non-zero, splits on space runs and adjusts space kerning proportionally to `fontSize`.
 */
import React from 'react';
import { Text } from 'react-native';

export function renderWordSpacedLine(
  line: string,
  fontSize: number,
  wordSpacingPct: number,
  baseLetterSpacing = 0,
): React.ReactNode {
  if (!wordSpacingPct) return line;
  const spaceDelta = fontSize * 0.42 * (wordSpacingPct / 100);
  const parts = line.split(/( +)/);
  if (parts.length <= 1) return line;
  return parts.map((part, idx) =>
    part.startsWith(' ') ? (
      <Text key={idx} style={{ letterSpacing: baseLetterSpacing + spaceDelta }}>
        {part}
      </Text>
    ) : (
      part
    ),
  );
}
