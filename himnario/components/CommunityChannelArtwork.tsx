/**
 * CommunityChannelArtwork — Hand-crafted, cross-free lineless architectural & bookplate
 * editorial SVG illustrations for the 3 focused Community channels:
 * - `church-testimonios` (Testimonios)
 * - `church-himnos` (Himnos)
 * - `church-oracion` (Peticiones / Prayer)
 *
 * Uses the exact same serene parchment, warm sand, stone, and Sacred Ink palette as
 * `TemploMayorArtwork.tsx` so the Iglesia tab and Community Chat feel genuinely cohesive
 * and editorial — never generic AI gradient circles.
 */
import React, { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import type { CommunityChatChannelId } from '../utils/communityChat';

export interface CommunityChannelArtworkProps {
  channelId: CommunityChatChannelId;
  isDarkMode: boolean;
  size?: number;
}

export default function CommunityChannelArtwork({
  channelId,
  isDarkMode,
  size = 56,
}: CommunityChannelArtworkProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const sfx = `${channelId}-${isDarkMode ? 'd' : 'l'}-${uid}`;

  // Shared Templo Mayor architectural palette (light parchment vs. warm dark sanctuary)
  const paperTop = isDarkMode ? '#221E24' : '#F4EFE7';
  const paperBot = isDarkMode ? '#18151A' : '#E9E0D3';
  const stone = isDarkMode ? '#4A424D' : '#C9BCA9';
  const stoneDeep = isDarkMode ? '#332C36' : '#A69682';
  const ivory = isDarkMode ? '#EDE5DA' : '#FCF9F4';
  const warmGlowTop = isDarkMode ? '#E9B972' : '#F0C786';
  const warmGlowBot = isDarkMode ? '#C77A44' : '#D99652';
  const burgundy = isDarkMode ? '#A8383C' : '#6E1619';
  const burgundyDeep = isDarkMode ? '#7A2327' : '#4E0E11';

  if (channelId === 'church-testimonios') {
    // Open sanctuary arched portico with warm light spilling down stone steps (echoing Templo Mayor)
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id={`bg-${sfx}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={isDarkMode ? '#281F26' : '#ECE7DE'} />
            <Stop offset="100%" stopColor={paperBot} />
          </LinearGradient>
          <LinearGradient id={`glow-${sfx}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={warmGlowTop} />
            <Stop offset="100%" stopColor={warmGlowBot} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={64} height={64} fill={`url(#bg-${sfx})`} />
        <Rect x={11} y={14} width={42} height={34} rx={2} fill={ivory} />
        <Rect x={9} y={12} width={46} height={3.5} rx={1.2} fill={stone} />
        <Path
          d="M 22 48 L 22 29 Q 22.5 21 32 17.5 Q 41.5 21 42 29 L 42 48 Z"
          fill={stoneDeep}
        />
        <Path
          d="M 24.5 48 L 24.5 30 Q 25 23.5 32 20.5 Q 39 23.5 39.5 30 L 39.5 48 Z"
          fill={`url(#glow-${sfx})`}
        />
        <Rect x={14} y={18} width={4} height={30} fill={stone} opacity={0.65} />
        <Rect x={46} y={18} width={4} height={30} fill={stone} opacity={0.65} />
        <Rect x={7} y={48} width={50} height={4} fill={ivory} />
        <Rect x={3} y={52} width={58} height={4.5} fill={stone} opacity={0.7} />
        <Rect x={0} y={56.5} width={64} height={7.5} fill={stoneDeep} opacity={0.45} />
      </Svg>
    );
  }

  if (channelId === 'church-himnos') {
    // Open leather-bound hymnal bookplate with burgundy ribbon & clean staff lines
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id={`bg-${sfx}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={paperTop} />
            <Stop offset="100%" stopColor={paperBot} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={64} height={64} fill={`url(#bg-${sfx})`} />
        <Path
          d="M 8 22 L 32 25 L 56 22 L 56 49 L 32 52 L 8 49 Z"
          fill={burgundyDeep}
        />
        <Path
          d="M 11 19 Q 21 18 32 22 L 32 47 Q 21 44 11 45 Z"
          fill={ivory}
        />
        <Path
          d="M 53 19 Q 43 18 32 22 L 32 47 Q 43 44 53 45 Z"
          fill={isDarkMode ? '#DFD5C8' : '#F4EDE2'}
        />
        <Rect x={31.2} y={22} width={1.6} height={25} fill={stone} />
        <Rect x={15} y={25.5} width={12} height={1.8} rx={0.9} fill={stoneDeep} opacity={0.65} />
        <Rect x={15} y={29.5} width={10} height={1.8} rx={0.9} fill={stoneDeep} opacity={0.5} />
        <Rect x={15} y={33.5} width={11.5} height={1.8} rx={0.9} fill={stoneDeep} opacity={0.5} />
        <Rect x={15} y={37.5} width={8.5} height={1.8} rx={0.9} fill={stoneDeep} opacity={0.42} />
        <Rect x={37} y={25.5} width={11} height={1.5} rx={0.75} fill={stoneDeep} opacity={0.4} />
        <Rect x={37} y={29} width={11} height={1.5} rx={0.75} fill={stoneDeep} opacity={0.4} />
        <G>
          <Circle cx={40.5} cy={38.5} r={2.3} fill={burgundy} />
          <Rect x={42.2} y={28.5} width={1.5} height={10} fill={burgundy} />
          <Circle cx={47} cy={36.8} r={2.3} fill={burgundy} />
          <Rect x={48.7} y={27} width={1.5} height={9.8} fill={burgundy} />
          <Polygon points="42.2,28.5 50.2,26.8 50.2,29 42.2,30.7" fill={burgundy} />
        </G>
        <Polygon points="28,46.5 31.2,47 31.2,55.5 29.6,53.2 28,55.5" fill={burgundy} />
      </Svg>
    );
  }

  // 'church-oracion' — Pointed-arch sanctuary window glowing warmly (strictly non-cruciform)
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id={`bg-${sfx}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={isDarkMode ? '#1C2224' : '#EAEAE6'} />
          <Stop offset="100%" stopColor={paperBot} />
        </LinearGradient>
        <LinearGradient id={`win-${sfx}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={warmGlowTop} />
          <Stop offset="100%" stopColor={warmGlowBot} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={64} height={64} fill={`url(#bg-${sfx})`} />
      <Path
        d="M 17 54 L 17 26 Q 18 14 32 9 Q 46 14 47 26 L 47 54 Z"
        fill={stoneDeep}
      />
      <Path
        d="M 20.5 51 L 20.5 27 Q 21.5 17.5 32 13.5 Q 42.5 17.5 43.5 27 L 43.5 51 Z"
        fill={`url(#win-${sfx})`}
      />
      {/* Two vertical geometric lancet bars (strictly non-cruciform — zero horizontal crossbar) */}
      <Rect x={27.5} y={16} width={1.6} height={35} fill={ivory} opacity={0.8} />
      <Rect x={34.9} y={16} width={1.6} height={35} fill={ivory} opacity={0.8} />
      <Rect x={14} y={51.5} width={36} height={3.5} rx={1.2} fill={ivory} />
    </Svg>
  );
}
