/**
 * CommunityChannelArtwork — Hand-crafted, cross-free lineless architectural & bookplate
 * editorial SVG illustrations for the 5 Community channels (`Testimonios`, `Himnos`,
 * `Gratitud`, `Oración`, `Populares`).
 *
 * Uses the exact same serene parchment, warm sand, stone, sage, and Sacred Ink palette as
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
import type { CommunityTabKey } from '../utils/communityChat';

export interface CommunityChannelArtworkProps {
  channelId: CommunityTabKey;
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
  const sage = isDarkMode ? '#4D6B5E' : '#566E62';
  const sageLight = isDarkMode ? '#6B8F7E' : '#7B9486';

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
        {/* Warm sanctuary facade */}
        <Rect x={11} y={14} width={42} height={34} rx={2} fill={ivory} />
        <Rect x={9} y={12} width={46} height={3.5} rx={1.2} fill={stone} />
        {/* Pointed central sanctuary doorway with warm inner light */}
        <Path
          d="M 22 48 L 22 29 Q 22.5 21 32 17.5 Q 41.5 21 42 29 L 42 48 Z"
          fill={stoneDeep}
        />
        <Path
          d="M 24.5 48 L 24.5 30 Q 25 23.5 32 20.5 Q 39 23.5 39.5 30 L 39.5 48 Z"
          fill={`url(#glow-${sfx})`}
        />
        {/* Flanking pilasters */}
        <Rect x={14} y={18} width={4} height={30} fill={stone} opacity={0.65} />
        <Rect x={46} y={18} width={4} height={30} fill={stone} opacity={0.65} />
        {/* Layered stone steps */}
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
        {/* Leather cover behind pages */}
        <Path
          d="M 8 22 L 32 25 L 56 22 L 56 49 L 32 52 L 8 49 Z"
          fill={burgundyDeep}
        />
        {/* Left & right archival pages */}
        <Path
          d="M 11 19 Q 21 18 32 22 L 32 47 Q 21 44 11 45 Z"
          fill={ivory}
        />
        <Path
          d="M 53 19 Q 43 18 32 22 L 32 47 Q 43 44 53 45 Z"
          fill={isDarkMode ? '#DFD5C8' : '#F4EDE2'}
        />
        {/* Center spine fold */}
        <Rect x={31.2} y={22} width={1.6} height={25} fill={stone} />
        {/* Subtle printed stanza lines on left page */}
        <Rect x={15} y={25.5} width={12} height={1.8} rx={0.9} fill={stoneDeep} opacity={0.65} />
        <Rect x={15} y={29.5} width={10} height={1.8} rx={0.9} fill={stoneDeep} opacity={0.5} />
        <Rect x={15} y={33.5} width={11.5} height={1.8} rx={0.9} fill={stoneDeep} opacity={0.5} />
        <Rect x={15} y={37.5} width={8.5} height={1.8} rx={0.9} fill={stoneDeep} opacity={0.42} />
        {/* Delicate musical note motif on right page */}
        <Rect x={37} y={25.5} width={11} height={1.5} rx={0.75} fill={stoneDeep} opacity={0.4} />
        <Rect x={37} y={29} width={11} height={1.5} rx={0.75} fill={stoneDeep} opacity={0.4} />
        <G>
          <Circle cx={40.5} cy={38.5} r={2.3} fill={burgundy} />
          <Rect x={42.2} y={28.5} width={1.5} height={10} fill={burgundy} />
          <Circle cx={47} cy={36.8} r={2.3} fill={burgundy} />
          <Rect x={48.7} y={27} width={1.5} height={9.8} fill={burgundy} />
          <Polygon points="42.2,28.5 50.2,26.8 50.2,29 42.2,30.7" fill={burgundy} />
        </G>
        {/* Silk bookmark ribbon */}
        <Polygon points="28,46.5 31.2,47 31.2,55.5 29.6,53.2 28,55.5" fill={burgundy} />
      </Svg>
    );
  }

  if (channelId === 'church-gratitud') {
    // Calm olive branch & morning horizon — serene botanical bookplate
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id={`bg-${sfx}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={isDarkMode ? '#222126' : '#ECEAE4'} />
            <Stop offset="100%" stopColor={isDarkMode ? '#1A181D' : '#F4E8D8'} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={64} height={64} fill={`url(#bg-${sfx})`} />
        {/* Soft dawn circle behind hills */}
        <Circle cx={44} cy={22} r={10} fill={warmGlowTop} opacity={isDarkMode ? 0.45 : 0.72} />
        {/* Gentle rolling hills */}
        <Path
          d="M 0 46 Q 18 36 36 44 Q 50 50 64 41 L 64 64 L 0 64 Z"
          fill={stone}
          opacity={0.42}
        />
        <Path
          d="M 0 51 Q 22 43 44 50 Q 56 54 64 49 L 64 64 L 0 64 Z"
          fill={sage}
          opacity={0.35}
        />
        {/* Clean botanical olive branch */}
        <Path
          d="M 14 49 Q 26 36 44 21"
          stroke={sage}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
        <Path d="M 21 42 Q 16 34 22 29 Q 27 35 21 42 Z" fill={sageLight} />
        <Path d="M 28 35 Q 35 37 37 31 Q 31 29 28 35 Z" fill={sage} />
        <Path d="M 33 30 Q 28 22 34 18 Q 39 24 33 30 Z" fill={sageLight} />
        <Path d="M 40 24 Q 47 25 49 19 Q 43 17 40 24 Z" fill={sage} />
      </Svg>
    );
  }

  if (channelId === 'church-oracion') {
    // Pointed-arch sanctuary window glowing warmly (echoing Templo Mayor's windows, cross-free)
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
        {/* Architectural arch frame */}
        <Path
          d="M 17 54 L 17 26 Q 18 14 32 9 Q 46 14 47 26 L 47 54 Z"
          fill={stoneDeep}
        />
        <Path
          d="M 20.5 51 L 20.5 27 Q 21.5 17.5 32 13.5 Q 42.5 17.5 43.5 27 L 43.5 51 Z"
          fill={`url(#win-${sfx})`}
        />
        {/* Clean vertical geometric lancet tracery (strictly non-cruciform: 3 vertical bars + arched sill) */}
        <Rect x={27.5} y={16} width={1.6} height={35} fill={ivory} opacity={0.8} />
        <Rect x={34.9} y={16} width={1.6} height={35} fill={ivory} opacity={0.8} />
        <Rect x={14} y={51.5} width={36} height={3.5} rx={1.2} fill={ivory} />
      </Svg>
    );
  }

  // 'popular' — Stacked archival hymnal cover with gold title lines & burgundy bookmark ribbon
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id={`bg-${sfx}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={paperTop} />
          <Stop offset="100%" stopColor={paperBot} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={64} height={64} fill={`url(#bg-${sfx})`} />
      {/* Back page thickness */}
      <Rect x={19} y={13} width={29} height={38} rx={3.5} fill={ivory} />
      {/* Front burgundy hymnal cover */}
      <Rect x={16} y={11} width={29} height={38} rx={3.5} fill={burgundy} />
      {/* Spine band */}
      <Rect x={16} y={11} width={5.5} height={38} rx={2} fill={burgundyDeep} />
      {/* Embossed gold cover frame & title lines */}
      <Rect
        x={24}
        y={16.5}
        width={17.5}
        height={27}
        rx={1.5}
        stroke={warmGlowTop}
        strokeWidth={1.1}
        fill="none"
        opacity={0.75}
      />
      <Rect x={27.5} y={23} width={10.5} height={2.1} rx={1} fill={warmGlowTop} />
      <Rect x={29} y={27.5} width={7.5} height={1.6} rx={0.8} fill={warmGlowTop} opacity={0.8} />
      {/* Ribbon bookmark hanging cleanly beneath */}
      <Polygon points="34,49 39,49 39,58 36.5,55.2 34,58" fill={warmGlowBot} />
    </Svg>
  );
}
