import React from 'react';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Path,
  Polygon,
  G,
  Circle,
} from 'react-native-svg';

export interface TemploMayorArtworkProps {
  isDarkMode: boolean;
  width?: number | string;
  height?: number | string;
  /** Extends sky headroom above the sanctuary so the hero bleeds cleanly behind the status bar. */
  heroMode?: boolean;
  /** Optional page background color to melt the bottom steps into with zero seam. */
  fadeToColor?: string;
}

interface ArtworkPalette {
  skyTop: string;
  skyUpper: string;
  skyMid: string;
  skyHorizon: string;
  haloInner: string;
  haloOuter: string;
  haloOpacity: number;
  cloudWarm: string;
  cloudRose: string;
  cloudOpacity: number;
  canopyBack: string;
  canopyFront: string;
  wallMain: string;
  wallWing: string;
  wallShadowSide: string;
  plinth: string;
  pilaster: string;
  pilasterCap: string;
  spandrel: string;
  archRecess: string;
  windowGlowTop: string;
  windowGlowBot: string;
  doorGlow: string;
  bibleCover: string;
  biblePageLeft: string;
  biblePageRight: string;
  bibleFold: string;
  cypressLight: string;
  cypressDark: string;
  groundLight: string;
  stepTop: string;
  stepRiser: string;
  diagonalShadow: string;
  diagonalShadowOpacity: number;
}

const LIGHT_PALETTE: ArtworkPalette = {
  skyTop: '#E8CEC8',
  skyUpper: '#F1D4C6',
  skyMid: '#F8DFC8',
  skyHorizon: '#FDE8CC',
  haloInner: '#FFF4DC',
  haloOuter: '#F6B583',
  haloOpacity: 0.82,
  cloudWarm: '#FFF2DC',
  cloudRose: '#E6A49B',
  cloudOpacity: 0.34,
  canopyBack: '#C4A099',
  canopyFront: '#A9837D',
  wallMain: '#FFFFFF',
  wallWing: '#F8F2EA',
  wallShadowSide: '#ECE2D8',
  plinth: '#C7B8B4',
  pilaster: '#B5987C',
  pilasterCap: '#977B60',
  spandrel: '#B3967A',
  archRecess: '#5C3A38',
  windowGlowTop: '#F3C98D',
  windowGlowBot: '#DF9A50',
  doorGlow: '#E9AA61',
  bibleCover: '#9B7D61',
  biblePageLeft: '#FFFFFF',
  biblePageRight: '#EFE6D9',
  bibleFold: '#C7B49E',
  cypressLight: '#5A6E63',
  cypressDark: '#43564C',
  groundLight: '#ECE2D8',
  stepTop: '#FAF6F0',
  stepRiser: '#D9CCC3',
  diagonalShadow: '#3D171A',
  diagonalShadowOpacity: 0.16,
};

const DARK_PALETTE: ArtworkPalette = {
  skyTop: '#26131A',
  skyUpper: '#5C1F26',
  skyMid: '#A84232',
  skyHorizon: '#E88D4F',
  haloInner: '#FFD58A',
  haloOuter: '#E46A42',
  haloOpacity: 0.62,
  cloudWarm: '#F6B274',
  cloudRose: '#C94E44',
  cloudOpacity: 0.24,
  canopyBack: '#6E2B2B',
  canopyFront: '#47191C',
  wallMain: '#F7EFE4',
  wallWing: '#E9DCD0',
  wallShadowSide: '#D4C2B3',
  plinth: '#917F7E',
  pilaster: '#AE896D',
  pilasterCap: '#8E6D54',
  spandrel: '#9F7D64',
  archRecess: '#3D1518',
  windowGlowTop: '#FAD085',
  windowGlowBot: '#EA8D46',
  doorGlow: '#F29F52',
  bibleCover: '#8D6C53',
  biblePageLeft: '#FFF9F0',
  biblePageRight: '#E7D9C8',
  bibleFold: '#BFA995',
  cypressLight: '#3D191B',
  cypressDark: '#240C0F',
  groundLight: '#240D10',
  stepTop: '#E5D8CA',
  stepRiser: '#B8A79A',
  diagonalShadow: '#140507',
  diagonalShadowOpacity: 0.52,
};

/**
 * Full-bleed lineless flat-vector architectural stage of
 * Templo Mayor El Buen Pastor (strictly cross-free).
 *
 * Designed to fill an entire edge-to-edge Home section container:
 *  - Expansive atmospheric sky above (`y: -60..86`) for centered motto display typography
 *  - Bold zoomed-in sanctuary architecture (`y: 86..238`) with glowing windows & open Bible
 *  - Wide layered sanctuary steps & diagonal shadow (`y: 238..318`) anchoring a bottom pill CTA
 */
export default function TemploMayorArtwork({
  isDarkMode,
  width = '100%',
  height = '100%',
  heroMode = false,
  fadeToColor,
}: TemploMayorArtworkProps) {
  const p = isDarkMode ? DARK_PALETTE : LIGHT_PALETTE;
  const sfx = `${isDarkMode ? 'dark' : 'light'}${heroMode ? '-hero' : ''}`;
  const viewTop = heroMode ? -252 : -60;
  const viewHeight = 318 - viewTop;

  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 ${viewTop} 360 ${viewHeight}`}
      preserveAspectRatio="xMidYMax slice"
    >
      <Defs>
        <LinearGradient id={`sky-${sfx}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={p.skyTop} />
          <Stop offset={heroMode ? '48%' : '36%'} stopColor={p.skyUpper} />
          <Stop offset={heroMode ? '76%' : '68%'} stopColor={p.skyMid} />
          <Stop offset="100%" stopColor={p.skyHorizon} />
        </LinearGradient>
        <RadialGradient id={`halo-${sfx}`} cx="50%" cy="56%" r="50%">
          <Stop offset="0%" stopColor={p.haloInner} stopOpacity={p.haloOpacity} />
          <Stop offset="48%" stopColor={p.haloOuter} stopOpacity={p.haloOpacity * 0.48} />
          <Stop offset="100%" stopColor={p.haloOuter} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={`win-${sfx}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={p.windowGlowTop} />
          <Stop offset="100%" stopColor={p.windowGlowBot} />
        </LinearGradient>
        {fadeToColor ? (
          <LinearGradient id={`bottom-fade-${sfx}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={fadeToColor} stopOpacity={0} />
            <Stop offset="38%" stopColor={fadeToColor} stopOpacity={0.35} />
            <Stop offset="74%" stopColor={fadeToColor} stopOpacity={0.85} />
            <Stop offset="100%" stopColor={fadeToColor} stopOpacity={1} />
          </LinearGradient>
        ) : null}
      </Defs>

      {/* 1. Full-Bleed Sunset Sky Backdrop + Golden Horizon Glow + Soft Sunset Cloud Ribbons */}
      <Rect x={-20} y={viewTop} width={400} height={viewHeight} fill={`url(#sky-${sfx})`} />
      <Circle cx={180} cy={156} r={176} fill={`url(#halo-${sfx})`} />
      <Path
        d="M -18 82 C 26 74, 72 78, 114 86 C 92 90, 34 90, -18 88 Z"
        fill={p.cloudRose}
        opacity={p.cloudOpacity}
      />
      <Path
        d="M 232 72 C 276 64, 326 68, 378 78 L 378 84 C 330 84, 276 82, 232 72 Z"
        fill={p.cloudRose}
        opacity={p.cloudOpacity * 0.9}
      />
      <Path
        d="M 22 114 C 66 105, 118 108, 158 118 C 118 120, 62 121, 22 114 Z"
        fill={p.cloudWarm}
        opacity={p.cloudOpacity * 1.15}
      />
      <Path
        d="M 208 110 C 254 101, 306 104, 352 114 C 308 117, 252 118, 208 110 Z"
        fill={p.cloudWarm}
        opacity={p.cloudOpacity}
      />

      {/* 2. Simplified Organic Background Tree Canopies (Edge-to-Edge) */}
      <Path
        d="M -40 240 L -40 156 C -8 130, 48 128, 82 154 C 102 140, 134 142, 152 162 L 208 162 C 228 140, 260 138, 282 156 C 314 130, 368 132, 400 158 L 400 240 Z"
        fill={p.canopyBack}
      />
      <Path
        d="M -40 240 L -40 176 C 10 156, 54 160, 78 178 L 282 178 C 308 158, 352 156, 400 176 L 400 240 Z"
        fill={p.canopyFront}
      />

      {/* 3. Flanking Sanctuary Wings */}
      <Rect x={48} y={150} width={78} height={88} fill={p.wallWing} />
      <Rect x={48} y={222} width={78} height={16} fill={p.plinth} />
      <Rect x={48} y={220} width={78} height={2.5} fill={p.pilaster} />
      <Rect x={45} y={147} width={82} height={4} fill={p.pilaster} />

      <Rect x={234} y={150} width={78} height={88} fill={p.wallShadowSide} />
      <Rect x={234} y={222} width={78} height={16} fill={p.plinth} />
      <Rect x={234} y={220} width={78} height={2.5} fill={p.pilaster} />
      <Rect x={233} y={147} width={82} height={4} fill={p.pilaster} />

      {/* 4. Bold Pointed-Arch Sanctuary Windows (Warm Candlelight Glow) */}
      {[72, 102, 258, 288].map((cx) => (
        <G key={cx}>
          <Path
            d={`M ${cx} 162 L ${cx + 11.5} 174 L ${cx + 11.5} 214 L ${cx - 11.5} 214 L ${cx - 11.5} 174 Z`}
            fill={p.pilaster}
          />
          <Path
            d={`M ${cx} 165.5 L ${cx + 8.5} 175.5 L ${cx + 8.5} 211.5 L ${cx - 8.5} 211.5 L ${cx - 8.5} 175.5 Z`}
            fill={`url(#win-${sfx})`}
          />
          <Rect x={cx - 0.9} y={165.5} width={1.8} height={46} fill={p.wallMain} opacity={0.85} />
          <Rect x={cx - 8.5} y={191} width={17} height={1.8} fill={p.wallMain} opacity={0.85} />
        </G>
      ))}

      {/* 5. Tall Corner Pilasters Framing Main Sanctuary */}
      {[44, 122, 230, 308].map((px, i) => {
        const isCenter = i === 1 || i === 2;
        const topY = isCenter ? 124 : 145;
        return (
          <G key={px}>
            <Rect x={px} y={topY} width={8} height={238 - topY} fill={p.pilaster} />
            <Rect x={px - 2} y={topY - 3} width={12} height={3.5} fill={p.pilasterCap} />
            <Rect x={px - 2} y={228} width={12} height={10} fill={p.wallMain} />
          </G>
        );
      })}

      {/* 6. Central Monumental Bay & Ornate Cross-Free Belvedere Crown */}
      <Rect x={130} y={128} width={100} height={110} fill={p.wallMain} />
      <Polygon points="150,128 158,120 202,120 210,128" fill={p.pilaster} />
      <Rect x={156} y={108} width={48} height={13} fill={p.wallMain} />
      <Rect x={154} y={118} width={52} height={3} fill={p.pilaster} />
      <Rect x={161} y={99} width={38} height={9} fill={p.archRecess} />
      <Rect x={161} y={99} width={4} height={9} fill={p.wallMain} />
      <Rect x={178} y={99} width={4} height={9} fill={p.wallMain} />
      <Rect x={195} y={99} width={4} height={9} fill={p.wallMain} />
      {/* Ornate stepped top parapet crest (strictly cross-free) */}
      <Rect x={155} y={94} width={50} height={5.5} fill={p.wallMain} />
      <Polygon points="155,94 159,89 163,94" fill={p.wallMain} />
      <Polygon points="175,94 180,87 185,94" fill={p.wallMain} />
      <Polygon points="197,94 201,89 205,94" fill={p.wallMain} />

      {/* Central Tall Recessed Vertical Window Shaft */}
      <Rect x={166} y={128} width={28} height={60} fill={p.archRecess} />
      <Rect x={170} y={131} width={20} height={54} fill={`url(#win-${sfx})`} />
      <Rect x={174} y={128} width={3} height={60} fill={p.wallMain} />
      <Rect x={183} y={128} width={3} height={60} fill={p.wallMain} />
      <Rect x={170} y={149} width={20} height={2.5} fill={p.wallMain} />
      <Rect x={170} y={168} width={20} height={2.5} fill={p.wallMain} />

      {/* 7. Sculptural Open Bible Above Portico */}
      <G>
        <Polygon points="162,188.5 164.5,175.5 180,178.5 195.5,175.5 198,188.5" fill={p.bibleCover} />
        <Polygon points="164,186.5 166,174 180,177 180,187" fill={p.biblePageLeft} />
        <Polygon points="196,186.5 194,174 180,177 180,187" fill={p.biblePageRight} />
        <Rect x={179.2} y={177} width={1.6} height={10} fill={p.bibleFold} />
      </G>

      {/* 8. Four-Arch Pointed Gothic Entrance Portico */}
      <Rect x={106} y={187.5} width={148} height={4.5} fill={p.wallMain} />
      <Rect x={110} y={192} width={140} height={46} fill={p.spandrel} />
      <Rect x={114} y={206} width={132} height={32} fill={p.archRecess} />

      {[0, 1, 2, 3].map((idx) => {
        const ax0 = 114 + idx * 33;
        const am = ax0 + 16.5;
        const ax1 = ax0 + 33;
        const isCenterDoor = idx === 1 || idx === 2;
        return (
          <G key={idx}>
            <Path
              d={`M ${ax0 + 1.5} 238 L ${ax0 + 1.5} 209 Q ${ax0 + 2} 199 ${am} 194.5 Q ${ax1 - 2} 199 ${ax1 - 1.5} 209 L ${ax1 - 1.5} 238 Z`}
              fill={p.wallMain}
            />
            <Path
              d={`M ${ax0 + 4.5} 238 L ${ax0 + 4.5} 210 Q ${ax0 + 5} 202 ${am} 198 Q ${ax1 - 5} 202 ${ax1 - 4.5} 210 L ${ax1 - 4.5} 238 Z`}
              fill={isCenterDoor ? p.doorGlow : p.archRecess}
              opacity={isCenterDoor ? 0.92 : 1}
            />
            {isCenterDoor && (
              <Rect x={ax0 + 4.5} y={226} width={24} height={12} fill={p.archRecess} opacity={0.28} />
            )}
          </G>
        );
      })}

      {/* Crisp White Portico Columns */}
      {[111, 145, 178, 211, 245].map((cx) => (
        <G key={cx}>
          <Rect x={cx} y={205} width={4.5} height={33} fill={p.wallMain} />
          <Rect x={cx - 1} y={234} width={6.5} height={4} fill={p.wallWing} />
        </G>
      ))}

      {/* 9. Symmetrical Sculpted Cypress Trees */}
      {[
        { cx: 26, h: 72, w: 15, dark: true },
        { cx: 52, h: 54, w: 12, dark: false },
        { cx: 308, h: 54, w: 12, dark: false },
        { cx: 334, h: 72, w: 15, dark: true },
      ].map(({ cx, h, w, dark }) => {
        const baseY = 238;
        const topY = baseY - h;
        const hw = w / 2;
        return (
          <Path
            key={cx}
            d={`M ${cx} ${topY} C ${cx + hw * 0.7} ${topY + h * 0.25}, ${cx + hw} ${baseY - h * 0.22}, ${cx + hw * 0.55} ${baseY} L ${cx - hw * 0.55} ${baseY} C ${cx - hw} ${baseY - h * 0.22}, ${cx - hw * 0.7} ${topY + h * 0.25}, ${cx} ${topY} Z`}
            fill={dark ? p.cypressDark : p.cypressLight}
          />
        );
      })}

      {/* 10. Ground Terrace & Deep Layered Sanctuary Steps (anchors bottom pill CTA) */}
      <Rect x={-20} y={238} width={400} height={80} fill={p.groundLight} />
      {[0, 1, 2, 3, 4, 5].map((step) => {
        const y = 238 + step * 8.5;
        const inset = Math.max(-10, 88 - step * 16);
        const stepW = 360 - inset * 2;
        return (
          <G key={step}>
            <Rect x={inset} y={y} width={stepW} height={5.2} fill={p.stepTop} />
            <Rect x={inset} y={y + 5.2} width={stepW} height={3.3} fill={p.stepRiser} />
          </G>
        );
      })}

      {/* 11. Crisp Diagonal Sunlight Shadow Across Steps & Right Foreground */}
      <Polygon
        points="146,318 248,238 380,238 380,318"
        fill={p.diagonalShadow}
        opacity={p.diagonalShadowOpacity}
      />

      {/* 12. Optional Seamless Bottom Melt into Page Background */}
      {fadeToColor ? (
        <Rect
          x={-20}
          y={246}
          width={400}
          height={74}
          fill={`url(#bottom-fade-${sfx})`}
        />
      ) : null}
    </Svg>
  );
}
