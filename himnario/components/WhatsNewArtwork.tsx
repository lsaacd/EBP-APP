/**
 * WhatsNewArtwork — Hand-crafted, cross-free editorial mini-SVG tiles for the
 * v2.1.0 What's New sheet. Shares the exact warm parchment, golden sunset amber,
 * stone, and Sacred Ink palette of `TemploMayorArtwork.tsx` & `CommunityChannelArtwork.tsx`.
 */
import React, { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import type { WhatsNewArtworkId } from '../data/whatsNewCatalog';
import CommunityChannelArtwork from './CommunityChannelArtwork';

export interface WhatsNewArtworkProps {
  artwork: WhatsNewArtworkId;
  isDarkMode: boolean;
  size?: number;
}

export default function WhatsNewArtwork({
  artwork,
  isDarkMode,
  size = 52,
}: WhatsNewArtworkProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const sfx = `${artwork}-${isDarkMode ? 'd' : 'l'}-${uid}`;

  if (artwork === 'community') {
    return (
      <CommunityChannelArtwork
        channelId="church-testimonios"
        variant="icon"
        isDarkMode={isDarkMode}
        size={size}
      />
    );
  }

  const tileTop = isDarkMode ? '#29171B' : '#F6F0E6';
  const tileBot = isDarkMode ? '#160C0E' : '#EAE0D2';
  const warmTop = isDarkMode ? '#F0C47C' : '#F2C984';
  const warmBot = isDarkMode ? '#C86E3E' : '#D98E4A';
  const burgundy = isDarkMode ? '#9E3136' : '#6E1619';
  const burgundyDeep = isDarkMode ? '#6E1F23' : '#4E0E11';
  const linen = isDarkMode ? '#F2ECE2' : '#FFFDF9';
  const linenShadow = isDarkMode ? '#D9CFC0' : '#E7DCCB';
  const inkLine = isDarkMode ? '#4A3936' : '#57423E';
  const strokeSubtle = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(110,22,25,0.10)';

  if (artwork === 'daily-hymn') {
    // Warm-linen stationery widget card with sunset rim glow and crimson bookmark ribbon
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id={`bg-${sfx}`} x1="0" y1="0" x2="0.8" y2="1">
            <Stop offset="0%" stopColor={tileTop} />
            <Stop offset="100%" stopColor={tileBot} />
          </LinearGradient>
          <RadialGradient id={`glow-${sfx}`} cx="50%" cy="32%" r="58%">
            <Stop offset="0%" stopColor={warmTop} stopOpacity={isDarkMode ? 0.42 : 0.55} />
            <Stop offset="100%" stopColor={warmBot} stopOpacity={0} />
          </RadialGradient>
        </Defs>

        <Rect x={0} y={0} width={64} height={64} rx={15} fill={`url(#bg-${sfx})`} />
        <Rect x={0} y={0} width={64} height={64} rx={15} fill={`url(#glow-${sfx})`} />

        {/* Widget card soft shadow */}
        <Rect x={12} y={17} width={40} height={33} rx={8} fill="#140809" opacity={isDarkMode ? 0.45 : 0.12} />
        {/* Warm linen widget card */}
        <Rect x={11} y={15} width={42} height={34} rx={8} fill={linen} />
        <Rect x={11} y={42} width={42} height={7} rx={4} fill={linenShadow} opacity={0.45} />

        {/* Bookmark ribbon notch at top-right */}
        <Path d="M42 15 L48 15 L48 25 L45 22.5 L42 25 Z" fill={burgundy} />

        {/* Editorial title + 2 centered lyric lines + crimson caption */}
        <Rect x={20} y={22} width={18} height={3} rx={1.5} fill={inkLine} />
        <Rect x={17} y={29} width={30} height={2.2} rx={1.1} fill={inkLine} opacity={0.48} />
        <Rect x={21} y={34} width={22} height={2.2} rx={1.1} fill={inkLine} opacity={0.48} />
        <Rect x={26} y={41} width={12} height={2.4} rx={1.2} fill={burgundy} opacity={0.85} />

        <Rect x={0.5} y={0.5} width={63} height={63} rx={14.5} fill="none" stroke={strokeSubtle} strokeWidth={1} />
      </Svg>
    );
  }

  if (artwork === 'reader-projector') {
    // Warm amber sanctuary projection screen + gentle upward light beam + clean lyric layout
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id={`bg-${sfx}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={tileTop} />
            <Stop offset="100%" stopColor={tileBot} />
          </LinearGradient>
          <LinearGradient id={`beam-${sfx}`} x1="0.5" y1="1" x2="0.5" y2="0">
            <Stop offset="0%" stopColor={warmTop} stopOpacity={isDarkMode ? 0.55 : 0.6} />
            <Stop offset="100%" stopColor={warmBot} stopOpacity={0.04} />
          </LinearGradient>
          <LinearGradient id={`screen-${sfx}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={isDarkMode ? '#3D1E22' : '#7A1C20'} />
            <Stop offset="100%" stopColor={isDarkMode ? '#210F12' : '#531013'} />
          </LinearGradient>
        </Defs>

        <Rect x={0} y={0} width={64} height={64} rx={15} fill={`url(#bg-${sfx})`} />

        {/* Soft upward projection light cone */}
        <Path d="M22 50 L8 18 L56 18 L42 50 Z" fill={`url(#beam-${sfx})`} />

        {/* Widescreen sanctuary projection canvas */}
        <Rect x={10} y={14} width={44} height={28} rx={6} fill={`url(#screen-${sfx})`} />
        <Rect x={10.5} y={14.5} width={43} height={27} rx={5.5} fill="none" stroke={warmTop} strokeOpacity={0.35} strokeWidth={1} />

        {/* Projected serif lyric lines */}
        <Rect x={24} y={20} width={16} height={2} rx={1} fill={warmTop} opacity={0.85} />
        <Rect x={17} y={26} width={30} height={2.6} rx={1.3} fill={linen} />
        <Rect x={20} y={32} width={24} height={2.6} rx={1.3} fill={linen} opacity={0.82} />

        {/* AirPlay projection triangle cue at base */}
        <Path d="M32 44 L38.5 52 L25.5 52 Z" fill={warmTop} />

        <Rect x={0.5} y={0.5} width={63} height={63} rx={14.5} fill="none" stroke={strokeSubtle} strokeWidth={1} />
      </Svg>
    );
  }

  // 'audio-library': Burgundy hymnal cover + warm golden soundwave arcs over sunset glow
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id={`bg-${sfx}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={tileTop} />
          <Stop offset="100%" stopColor={tileBot} />
        </LinearGradient>
        <RadialGradient id={`halo-${sfx}`} cx="62%" cy="50%" r="55%">
          <Stop offset="0%" stopColor={warmTop} stopOpacity={isDarkMode ? 0.45 : 0.58} />
          <Stop offset="100%" stopColor={warmBot} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={`book-${sfx}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={burgundy} />
          <Stop offset="100%" stopColor={burgundyDeep} />
        </LinearGradient>
      </Defs>

      <Rect x={0} y={0} width={64} height={64} rx={15} fill={`url(#bg-${sfx})`} />
      <Rect x={0} y={0} width={64} height={64} rx={15} fill={`url(#halo-${sfx})`} />

      {/* Warm leather hymnal book */}
      <G>
        <Rect x={12} y={14} width={24} height={36} rx={4} fill={`url(#book-${sfx})`} />
        <Rect x={15} y={14} width={2.2} height={36} fill={warmTop} opacity={0.35} />
        <Circle cx={25.5} cy={27} r={4.5} fill="none" stroke={warmTop} strokeWidth={1.6} opacity={0.9} />
        <Rect x={20.5} y={36} width={10} height={2} rx={1} fill={warmTop} opacity={0.75} />
      </G>

      {/* Smooth warm golden soundwave arcs */}
      <Path
        d="M41 25 C44.5 28.5 44.5 35.5 41 39"
        fill="none"
        stroke={warmTop}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <Path
        d="M46.5 20.5 C52.2 26.5 52.2 37.5 46.5 43.5"
        fill="none"
        stroke={warmBot}
        strokeWidth={2.5}
        strokeLinecap="round"
        opacity={0.88}
      />

      <Rect x={0.5} y={0.5} width={63} height={63} rx={14.5} fill="none" stroke={strokeSubtle} strokeWidth={1} />
    </Svg>
  );
}
