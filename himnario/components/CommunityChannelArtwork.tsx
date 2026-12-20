/**
 * CommunityChannelArtwork — Hand-crafted, cross-free lineless architectural & bookplate
 * editorial SVG illustrations for the 3 focused Community channels:
 * - `church-testimonios` (Testimonios)
 * - `church-himnos` (Himnos)
 * - `church-oracion` (Peticiones / Prayer)
 *
 * Supports two variants:
 * - `variant="icon"` (default): 64×64 compact square tile for the full-screen Community Chat strip.
 * - `variant="banner"`: 280×176 full-bleed landscape editorial illustration for the swipeable
 *   carousel cards on the Iglesia tab, combining soft tonal botanical/sunlight textures with
 *   right-anchored architectural/hymnal illustrations and generous left-side typography room.
 *
 * Uses the exact same serene parchment, warm sand, stone, and Sacred Ink palette as
 * `TemploMayorArtwork.tsx` — zero crosses anywhere (doctrinal rule).
 */
import React, { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import type { CommunityChatChannelId } from '../utils/communityChat';

export interface CommunityChannelArtworkProps {
  channelId: CommunityChatChannelId;
  isDarkMode: boolean;
  /** Square icon size for `variant="icon"` (default 56). */
  size?: number;
  /** Rendering mode: compact square icon (`icon`) or full-bleed editorial card backdrop (`banner`). */
  variant?: 'icon' | 'banner';
  /** Explicit pixel width for `variant="banner"` (defaults to 280). */
  width?: number;
  /** Explicit pixel height for `variant="banner"` (defaults to 176). */
  height?: number;
}

export default function CommunityChannelArtwork({
  channelId,
  isDarkMode,
  size = 56,
  variant = 'icon',
  width = 280,
  height = 176,
}: CommunityChannelArtworkProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const sfx = `${channelId}-${variant}-${isDarkMode ? 'd' : 'l'}-${uid}`;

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

  // ── Full-Bleed Landscape Editorial Banner Variant (280×176) ───────────────
  if (variant === 'banner') {
    if (channelId === 'church-testimonios') {
      // Serene alabaster/sunlit stone (Light) or velvety twilight sanctuary (Dark)
      // with soft morning light rays, subtle botanical leaf shadows, and right-anchored
      // Templo Mayor arched sanctuary portico glowing warmly.
      const bgStart = isDarkMode ? '#27202B' : '#F3EEE6';
      const bgEnd = isDarkMode ? '#151118' : '#E3D9CA';
      const rayColor = isDarkMode ? '#F0C786' : '#FFFFFF';
      const leafShadow = isDarkMode ? '#0A070D' : '#B7A792';
      const facadeFill = isDarkMode ? '#362D3B' : '#FAF6EF';
      const facadeTrim = isDarkMode ? '#52455A' : '#CFC2AF';
      const archFrame = isDarkMode ? '#241D28' : '#B5A590';
      const stepFill = isDarkMode ? '#2B2330' : '#EFE7DA';

      return (
        <Svg
          width={width}
          height={height}
          viewBox="0 0 280 176"
          preserveAspectRatio="xMidYMid slice"
        >
          <Defs>
            <LinearGradient id={`bg-${sfx}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={bgStart} />
              <Stop offset="100%" stopColor={bgEnd} />
            </LinearGradient>
            <RadialGradient id={`sun-${sfx}`} cx="78%" cy="38%" r="62%">
              <Stop offset="0%" stopColor={warmGlowTop} stopOpacity={isDarkMode ? 0.24 : 0.34} />
              <Stop offset="55%" stopColor={warmGlowBot} stopOpacity={isDarkMode ? 0.08 : 0.1} />
              <Stop offset="100%" stopColor={bgEnd} stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id={`door-${sfx}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={isDarkMode ? '#F3C77C' : '#F5CE8E'} />
              <Stop offset="100%" stopColor={isDarkMode ? '#C2733C' : '#D68D47'} />
            </LinearGradient>
            <LinearGradient id={`spill-${sfx}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={warmGlowTop} stopOpacity={isDarkMode ? 0.3 : 0.36} />
              <Stop offset="100%" stopColor={warmGlowBot} stopOpacity={0} />
            </LinearGradient>
          </Defs>

          <Rect x={0} y={0} width={280} height={176} fill={`url(#bg-${sfx})`} />
          <Rect x={0} y={0} width={280} height={176} fill={`url(#sun-${sfx})`} />

          {/* Diagonal soft sunlit beams */}
          <Polygon
            points="12,0 96,0 56,176 -28,176"
            fill={rayColor}
            opacity={isDarkMode ? 0.04 : 0.32}
          />
          <Polygon
            points="118,0 164,0 116,176 70,176"
            fill={rayColor}
            opacity={isDarkMode ? 0.03 : 0.22}
          />

          {/* Subtle botanical olive-leaf shadow framing top-left corner */}
          <G opacity={isDarkMode ? 0.26 : 0.14} fill={leafShadow}>
            <Path d="M -8 24 Q 24 8 56 32 Q 22 44 -8 24 Z" />
            <Path d="M 10 -6 Q 36 16 48 48 Q 16 34 10 -6 Z" />
            <Path d="M -6 56 Q 22 48 44 68 Q 14 74 -6 56 Z" />
          </G>

          {/* Right-anchored Templo Mayor Arched Sanctuary Portico */}
          <G transform="translate(154, 24)">
            {/* Upper cornice & pediment */}
            <Rect x={8} y={14} width={104} height={9} rx={2.5} fill={facadeTrim} />
            <Rect x={14} y={23} width={92} height={96} rx={3} fill={facadeFill} />

            {/* Fluted architectural pilasters */}
            <Rect x={20} y={28} width={11} height={91} rx={1.5} fill={facadeTrim} opacity={0.55} />
            <Rect x={89} y={28} width={11} height={91} rx={1.5} fill={facadeTrim} opacity={0.55} />
            <Rect x={18} y={26} width={15} height={4} rx={1} fill={facadeTrim} opacity={0.85} />
            <Rect x={87} y={26} width={15} height={4} rx={1} fill={facadeTrim} opacity={0.85} />

            {/* Arched doorway frame */}
            <Path
              d="M 39 119 L 39 67 Q 40 46 60 39 Q 80 46 81 67 L 81 119 Z"
              fill={archFrame}
            />
            {/* Warm sanctuary glow inside arch */}
            <Path
              d="M 44 119 L 44 69 Q 45 52 60 46 Q 75 52 76 69 L 76 119 Z"
              fill={`url(#door-${sfx})`}
            />
            {/* Inner light halo */}
            <Ellipse
              cx={60}
              cy={76}
              rx={12}
              ry={18}
              fill="#FFF4D8"
              opacity={isDarkMode ? 0.24 : 0.34}
            />

            {/* Light spilling forward across stone terrace steps */}
            <Polygon points="44,119 76,119 98,154 22,154" fill={`url(#spill-${sfx})`} />

            {/* Stepped stone terraces */}
            <Rect x={4} y={119} width={112} height={8} rx={2} fill={stepFill} />
            <Rect x={-6} y={127} width={132} height={9} rx={2} fill={facadeTrim} opacity={0.65} />
            <Rect x={-16} y={136} width={152} height={18} fill={archFrame} opacity={0.35} />
          </G>
        </Svg>
      );
    }

    if (channelId === 'church-himnos') {
      // Signature Sacred Ink Burgundy jewel-tone card with tonal olive-leaf shadows,
      // graceful musical staff arcs, and a right-anchored open leather hymnal + gold ribbon.
      const bgStart = isDarkMode ? '#65161A' : '#7C1A20';
      const bgMid = isDarkMode ? '#4A0F13' : '#5E1115';
      const bgEnd = isDarkMode ? '#2D080A' : '#3E0A0D';
      const motifInk = '#FDF9F2';
      const pageLeft = isDarkMode ? '#EFE7DC' : '#FCF8F1';
      const pageRight = isDarkMode ? '#DED3C4' : '#F0E6D8';
      const coverBack = isDarkMode ? '#290709' : '#3A090C';
      const goldAccent = '#E8BE78';

      return (
        <Svg
          width={width}
          height={height}
          viewBox="0 0 280 176"
          preserveAspectRatio="xMidYMid slice"
        >
          <Defs>
            <LinearGradient id={`bg-${sfx}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={bgStart} />
              <Stop offset="55%" stopColor={bgMid} />
              <Stop offset="100%" stopColor={bgEnd} />
            </LinearGradient>
            <RadialGradient id={`glow-${sfx}`} cx="76%" cy="44%" r="58%">
              <Stop offset="0%" stopColor="#D66A6F" stopOpacity={0.28} />
              <Stop offset="60%" stopColor="#942429" stopOpacity={0.08} />
              <Stop offset="100%" stopColor={bgEnd} stopOpacity={0} />
            </RadialGradient>
          </Defs>

          <Rect x={0} y={0} width={280} height={176} fill={`url(#bg-${sfx})`} />
          <Rect x={0} y={0} width={280} height={176} fill={`url(#glow-${sfx})`} />

          {/* Subtle botanical frond silhouettes in background (echoing reference jewel card) */}
          <G opacity={0.08} fill={motifInk}>
            <Path d="M 10 -8 Q 48 22 68 68 Q 30 48 10 -8 Z" />
            <Path d="M -12 36 Q 32 28 66 56 Q 28 68 -12 36 Z" />
            <Path d="M 188 184 Q 214 140 258 122 Q 244 162 188 184 Z" />
          </G>

          {/* Whisper-thin sweeping musical staff arcs across canvas */}
          <G fill="none" stroke={motifInk} strokeWidth={1} opacity={0.12}>
            <Path d="M -10 128 Q 92 98 190 122 T 296 102" />
            <Path d="M -10 136 Q 92 106 190 130 T 296 110" />
            <Path d="M -10 144 Q 92 114 190 138 T 296 118" />
          </G>

          {/* Right-anchored Open Leather-Bound Hymnal Illustration */}
          <G transform="translate(154, 42)">
            {/* Soft ground shadow */}
            <Ellipse cx={58} cy={104} rx={52} ry={10} fill="#180304" opacity={0.42} />

            {/* Hard leather binding */}
            <Path
              d="M 4 32 L 58 40 L 112 32 L 114 96 L 58 105 L 2 96 Z"
              fill={coverBack}
            />
            <Path
              d="M 8 30 L 58 38 L 108 30 L 108 92 L 58 100 L 8 92 Z"
              fill="#551216"
            />

            {/* Open parchment pages */}
            <Path
              d="M 11 24 Q 34 21 58 32 L 58 91 Q 34 83 11 87 Z"
              fill={pageLeft}
            />
            <Path
              d="M 105 24 Q 82 21 58 32 L 58 91 Q 82 83 105 87 Z"
              fill={pageRight}
            />
            {/* Page spine fold */}
            <Rect x={56.8} y={32} width={2.4} height={59} fill="#C5B5A2" opacity={0.8} />

            {/* Left page stanza lines */}
            <Rect x={19} y={39} width={27} height={3} rx={1.5} fill="#8C7B6B" opacity={0.55} />
            <Rect x={19} y={47} width={23} height={2.6} rx={1.3} fill="#8C7B6B" opacity={0.42} />
            <Rect x={19} y={54} width={26} height={2.6} rx={1.3} fill="#8C7B6B" opacity={0.42} />
            <Rect x={19} y={61} width={20} height={2.6} rx={1.3} fill="#8C7B6B" opacity={0.36} />
            <Rect x={19} y={71} width={24} height={2.6} rx={1.3} fill="#8C7B6B" opacity={0.34} />

            {/* Right page staff + beamed Sacred Ink eighth-notes */}
            <Rect x={67} y={39} width={28} height={2.2} rx={1.1} fill="#8C7B6B" opacity={0.32} />
            <Rect x={67} y={46} width={28} height={2.2} rx={1.1} fill="#8C7B6B" opacity={0.32} />
            <G>
              <Circle cx={75} cy={70} r={4.6} fill="#6E1619" />
              <Rect x={78.5} y={49} width={2.8} height={21} fill="#6E1619" />
              <Circle cx={90} cy={66} r={4.6} fill="#6E1619" />
              <Rect x={93.5} y={46} width={2.8} height={20} fill="#6E1619" />
              <Polygon points="78.5,49 96.3,45.5 96.3,50.5 78.5,54" fill="#6E1619" />
            </G>

            {/* Silk gold bookmark ribbon */}
            <Polygon
              points="49,89 56.5,91 56.5,112 52.8,106.5 49,112"
              fill={goldAccent}
            />

            {/* Floating subtle gold music note above pages */}
            <G opacity={0.75}>
              <Circle cx={88} cy={14} r={3.6} fill={goldAccent} />
              <Rect x={90.8} y={-2} width={2.2} height={16} fill={goldAccent} />
              <Path d="M 93 -2 Q 101 0 100 7 Q 97 3 93 3 Z" fill={goldAccent} />
            </G>
          </G>
        </Svg>
      );
    }

    // 'church-oracion' — Warm sunlit amber-terracotta dusk with radiant concentric dawn glow
    // and right-anchored cross-free pointed-arch sanctuary window (two vertical lancet bars only).
    const bgStart = isDarkMode ? '#9C5C24' : '#CA823D';
    const bgMid = isDarkMode ? '#743F15' : '#A66026';
    const bgEnd = isDarkMode ? '#4B260A' : '#7D3F15';
    const sillFill = isDarkMode ? '#F0DFC8' : '#FCF7EE';
    const archStone = isDarkMode ? '#47250D' : '#6A3512';

    return (
      <Svg
        width={width}
        height={height}
        viewBox="0 0 280 176"
        preserveAspectRatio="xMidYMid slice"
      >
        <Defs>
          <LinearGradient id={`bg-${sfx}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={bgStart} />
            <Stop offset="55%" stopColor={bgMid} />
            <Stop offset="100%" stopColor={bgEnd} />
          </LinearGradient>
          <RadialGradient id={`dawn-${sfx}`} cx="78%" cy="42%" r="62%">
            <Stop offset="0%" stopColor="#FFE6B3" stopOpacity={isDarkMode ? 0.34 : 0.45} />
            <Stop offset="55%" stopColor="#F0B15E" stopOpacity={0.14} />
            <Stop offset="100%" stopColor={bgEnd} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={`glass-${sfx}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FFF2CE" />
            <Stop offset="62%" stopColor="#F5C375" />
            <Stop offset="100%" stopColor="#DB8A3E" />
          </LinearGradient>
        </Defs>

        <Rect x={0} y={0} width={280} height={176} fill={`url(#bg-${sfx})`} />
        <Rect x={0} y={0} width={280} height={176} fill={`url(#dawn-${sfx})`} />

        {/* Concentric subtle dawn radiance rings behind the sanctuary window */}
        <Circle cx={216} cy={78} r={68} fill="none" stroke="#FFF4D8" strokeWidth={1.2} opacity={0.16} />
        <Circle cx={216} cy={78} r={96} fill="none" stroke="#FFF4D8" strokeWidth={1} opacity={0.1} />

        {/* Subtle botanical olive silhouettes at bottom-left */}
        <G opacity={0.1} fill="#FFF4D8">
          <Path d="M -8 140 Q 26 126 54 150 Q 22 162 -8 140 Z" />
          <Path d="M 16 178 Q 38 148 70 156 Q 48 178 16 178 Z" />
        </G>

        {/* Right-anchored Pointed-Arch Sanctuary Window (strictly non-cruciform — zero horizontal bar) */}
        <G transform="translate(168, 22)">
          {/* Outer carved stone surround */}
          <Path
            d="M 12 126 L 12 56 Q 14 26 48 12 Q 82 26 84 56 L 84 126 Z"
            fill={archStone}
            opacity={0.78}
          />
          {/* Luminous inner glass */}
          <Path
            d="M 20 120 L 20 58 Q 22 34 48 22 Q 74 34 76 58 L 76 120 Z"
            fill={`url(#glass-${sfx})`}
          />
          {/* Soft morning light sheen inside upper arch */}
          <Ellipse cx={48} cy={52} rx={16} ry={22} fill="#FFFFFF" opacity={0.34} />
          {/* Two strictly vertical geometric lancet ribs (zero horizontal crossbar) */}
          <Rect x={37.5} y={27} width={2.8} height={93} fill={sillFill} opacity={0.85} />
          <Rect x={55.7} y={27} width={2.8} height={93} fill={sillFill} opacity={0.85} />
          {/* Carved stone window sill */}
          <Rect x={4} y={120} width={88} height={8} rx={2.5} fill={sillFill} />
          <Rect x={10} y={128} width={76} height={5} rx={1.5} fill={archStone} opacity={0.45} />
        </G>
      </Svg>
    );
  }

  // ── Compact Square Icon Variant (64×64) ───────────────────────────────────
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
