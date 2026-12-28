/**
 * ProjectorModal — Editorial Sanctuary Presentation Mode (iOS Liquid Glass & Android).
 *
 * Parity with `docs/js/projection.js` (v59):
 * - 4 synced editorial paper themes: Obsidiana, Pizarra, Sepia, Marfil (persisted)
 * - Floating Liquid Glass Keynote dock (`GlassSurface` + `GlassCloseButton` + SF Symbols)
 *   with 4 s inactivity auto-hide so the screen stays 100% pure during worship
 * - Top 2.5 pt Sacred Ink slide-progress hairline + inherited `Personalizar Texto` font
 * - Operator-only "Siguiente" next-stanza whisper inside the floating dock
 * - Quick Hymn Jump search sheet right inside the modal (zero AirPlay/HDMI drop!)
 * - Native hardware landscape rotation on both iOS & Android via `ReaderOrientation`
 *   (auto-rotates with phone + 1-tap Rotate button even when iOS Rotation Lock is ON)
 * - AirPlay / HDMI ExternalProjector native mirroring & `expo-keep-awake`
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  isReaderOrientationSupported,
  setReaderOrientationMode,
} from '../modules/reader-orientation';
import * as Haptics from '../utils/haptics';
import { useLanguage } from '../context/LanguageContext';
import {
  DEFAULT_READER_FONT_STYLE,
  DEFAULT_READER_LETTER_SPACING,
  DEFAULT_READER_MARGIN_OFFSET,
  DEFAULT_READER_WORD_SPACING,
  MAX_READER_LETTER_SPACING,
  MAX_READER_MARGIN_OFFSET,
  MAX_READER_WORD_SPACING,
  MIN_READER_LETTER_SPACING,
  MIN_READER_MARGIN_OFFSET,
  MIN_READER_WORD_SPACING,
  type ReaderFontStyle,
  useTheme,
} from '../theme/ThemeContext';
import { formatRepeatMarks } from '../utils/repeatMarks';
import { fonts } from '../theme/theme';
import {
  READER_FONT_IDS,
  getReaderFontDisplayName,
  getReaderFonts,
} from '../theme/fonts';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import { renderWordSpacedLine } from '../utils/wordSpacing';
import { estimateAutoFitFontSize } from '../utils/readerLayoutFit';
import {
  DEFAULT_PROJECTOR_DISPLAY_PREFS,
  PROJECTOR_DISPLAY_PREFS_KEY,
  hasCustomProjectorDisplayPrefs,
  parseProjectorDisplayPrefs,
  type ProjectorDisplayPrefs,
} from '../utils/projectorDisplayPrefs';
import AppMenuIcon from './AppMenuIcon';
import DialRuler from './DialRuler';
import GlassCloseButton from './GlassCloseButton';
import GlassSurface from './GlassSurface';
import { LiquidGlassSlider } from './TextSizeSheet';
import {
  dismissExternalProjector,
  isExternalDisplayConnected,
  presentExternalSlide,
  subscribeExternalDisplay,
} from '../modules/external-projector';

export interface ProjectorStanza {
  isCoro: boolean;
  text: string;
  verseNum: number;
  coroLabel?: string;
}

export interface ProjectorModalProps {
  visible: boolean;
  onClose: () => void;
  hymn: {
    id: string | number;
    number: string | number;
    title: string;
  };
  stanzas: ProjectorStanza[];
  initialDarkMode: boolean;
  /** Called on close if the worship leader jumped to another hymn while projecting. */
  onSelectHymn?: (hymnId: string) => void;
}

type ProjectorThemeKey = 'obsidiana' | 'pizarra' | 'sepia' | 'marfil';

interface ProjectorPalette {
  key: ProjectorThemeKey;
  dark: boolean;
  swatch: string;
  bg: string;
  fg: string;
  title: string;
  accent: string;
  accentSoft: string;
  muted: string;
  chipBg: string;
  chipActiveBg: string;
  chipActiveFg: string;
  glassTonal: string;
  border: string;
}

const PROJECTOR_THEMES: readonly ProjectorPalette[] = [
  {
    key: 'obsidiana',
    dark: true,
    swatch: '#090809',
    bg: '#060506',
    fg: '#F7F2E9',
    title: '#FCF9F2',
    accent: '#E06D72',
    accentSoft: 'rgba(224,109,114,0.18)',
    muted: 'rgba(247,242,233,0.56)',
    chipBg: 'rgba(252,249,242,0.09)',
    chipActiveBg: '#FCF9F2',
    chipActiveFg: '#120D0D',
    glassTonal: '#161314',
    border: 'rgba(252,249,242,0.14)',
  },
  {
    key: 'pizarra',
    dark: true,
    swatch: '#262C36',
    bg: '#15181E',
    fg: '#EFF1F5',
    title: '#F8F9FC',
    accent: '#E57A7F',
    accentSoft: 'rgba(229,122,127,0.18)',
    muted: 'rgba(239,241,245,0.58)',
    chipBg: 'rgba(239,241,245,0.09)',
    chipActiveBg: '#F8F9FC',
    chipActiveFg: '#15181E',
    glassTonal: '#1E232C',
    border: 'rgba(239,241,245,0.14)',
  },
  {
    key: 'sepia',
    dark: false,
    swatch: '#EAD9B7',
    bg: '#F4EAD5',
    fg: '#2A2017',
    title: '#6E1619',
    accent: '#6E1619',
    accentSoft: 'rgba(110,22,25,0.11)',
    muted: 'rgba(42,32,23,0.56)',
    chipBg: 'rgba(42,32,23,0.07)',
    chipActiveBg: '#6E1619',
    chipActiveFg: '#FCF9F2',
    glassTonal: '#F7EEDB',
    border: 'rgba(42,32,23,0.14)',
  },
  {
    key: 'marfil',
    dark: false,
    swatch: '#FAF5EE',
    bg: '#FAF5EE',
    fg: '#1E1917',
    title: '#6E1619',
    accent: '#6E1619',
    accentSoft: 'rgba(110,22,25,0.10)',
    muted: 'rgba(30,25,23,0.54)',
    chipBg: 'rgba(30,25,23,0.065)',
    chipActiveBg: '#6E1619',
    chipActiveFg: '#FCF9F2',
    glassTonal: '#FFFDF9',
    border: 'rgba(30,25,23,0.12)',
  },
];

const DEFAULT_PROJECTOR_LEADING = 1.40;
const MIN_PROJECTOR_LEADING = 1.10;
const MAX_PROJECTOR_LEADING = 1.90;
const MIN_PROJECTOR_PX = 14;
const MAX_PROJECTOR_PX = 64;
const QUICK_FONT_IDS: readonly ReaderFontStyle[] = ['serif', 'palatino', 'rounded'];

const THEME_STORAGE_KEY = '@himnario_projector_theme_v1';
const AUTO_HIDE_MS = 4000;
const CORO_RE = /^((?:\d+\s*(?:er|do|ro|to|ndo|st|nd|rd|th)?\.?\s*)?(?:coro|chorus))[:\s]*/i;
const ALL_HYMNS_LIST: readonly any[] = [...hymnsData, ...estribillosData];

function normalizeSearch(value: string): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function parseHymnStanzas(lyrics: string | undefined, hymnLanguage: 'es' | 'en'): ProjectorStanza[] {
  if (!lyrics) return [];
  const raw = lyrics
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  let verseNum = 0;
  return raw.map((block) => {
    const match = block.match(CORO_RE);
    if (match) {
      const cleaned = block.replace(CORO_RE, '').trim();
      const rawLabel = match[1]?.trim();
      return {
        isCoro: true,
        text: cleaned || block,
        verseNum: 0,
        coroLabel: rawLabel ? rawLabel.toUpperCase() : hymnLanguage === 'en' ? 'CHORUS' : 'CORO',
      };
    }
    verseNum += 1;
    const stripped = block.replace(/^\d+[.)\s-]+/, '').trim();
    return {
      isCoro: false,
      text: stripped || block,
      verseNum,
    };
  });
}

function KeepAwakeGuard() {
  useKeepAwake();
  return null;
}

export default function ProjectorModal({
  visible,
  onClose,
  hymn,
  stanzas,
  initialDarkMode,
  onSelectHymn,
}: ProjectorModalProps) {
  const { t, hymnLanguage } = useLanguage();
  const displayHymnLang: 'es' | 'en' = hymnLanguage;
  const {
    readerFontStyle,
    readerBoldText,
    readerCustomLayout,
    readerLetterSpacing,
    readerWordSpacing,
    readerMarginOffset,
    readerTextAlign,
    readerAutoFitWidth,
    readerCenterBlock,
    readerRepeatMarkStyle,
    setReaderFontStyle,
    setReaderBoldText,
    setReaderCustomLayout,
    setReaderLetterSpacing,
    setReaderWordSpacing,
    setReaderMarginOffset,
    setReaderTextAlign,
    setReaderAutoFitWidth,
    setReaderCenterBlock,
  } = useTheme();
  const readerFonts = useMemo(
    () => getReaderFonts(readerFontStyle, readerBoldText),
    [readerFontStyle, readerBoldText],
  );
  const insets = useSafeAreaInsets();

  // Active hymn inside the modal (supports in-place Quick Hymn Jump with zero AirPlay drop)
  const [overrideHymn, setOverrideHymn] = useState<{
    hymn: { id: string | number; number: string | number; title: string };
    stanzas: ProjectorStanza[];
  } | null>(null);
  const activeHymn = overrideHymn?.hymn ?? hymn;
  const rawActiveStanzas = overrideHymn?.stanzas ?? stanzas;
  const activeStanzas = useMemo(
    () =>
      rawActiveStanzas.map((st) => ({
        ...st,
        text: formatRepeatMarks(st.text, readerRepeatMarkStyle),
      })),
    [rawActiveStanzas, readerRepeatMarkStyle],
  );

  const [index, setIndex] = useState(0);
  const [blank, setBlank] = useState(false);
  const [themeKey, setThemeKey] = useState<ProjectorThemeKey>(
    initialDarkMode ? 'obsidiana' : 'marfil',
  );
  const [displayPrefs, setDisplayPrefs] = useState<ProjectorDisplayPrefs>(
    DEFAULT_PROJECTOR_DISPLAY_PREFS,
  );
  const [controlsVisible, setControlsVisible] = useState(true);
  const [manualFont, setManualFont] = useState<number | null>(null);
  const [projectorLeading, setProjectorLeading] = useState(DEFAULT_PROJECTOR_LEADING);
  const [textConfigOpen, setTextConfigOpen] = useState(false);
  const [displayConfigOpen, setDisplayConfigOpen] = useState(false);
  const [advancedTextOpen, setAdvancedTextOpen] = useState(false);
  const lastHapticPxRef = useRef<number>(28);
  const lastHapticLetterRef = useRef<number>(readerLetterSpacing);
  const lastHapticWordRef = useRef<number>(readerWordSpacing);
  const lastHapticMarginRef = useRef<number>(Math.round(readerMarginOffset / 5));
  const [reduceMotion, setReduceMotion] = useState(false);
  const [windowDims, setWindowDims] = useState(() => Dimensions.get('window'));
  const [manualLandscape, setManualLandscape] = useState(false);
  const [stageLayout, setStageLayout] = useState({
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height * 0.65,
  });
  const [showTapHint, setShowTapHint] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpQuery, setJumpQuery] = useState('');
  const [externalConnected, setExternalConnected] = useState(() =>
    isExternalDisplayConnected(),
  );

  const tapHintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoHideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const orientationUnlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialDarkModeRef = useRef(initialDarkMode);
  useEffect(() => {
    initialDarkModeRef.current = initialDarkMode;
  }, [initialDarkMode]);

  const [slideAnim] = useState(() => new Animated.Value(0));
  const [fadeAnim] = useState(() => new Animated.Value(1));
  const [controlsAnim] = useState(() => new Animated.Value(1));

  const palette = useMemo(
    () => PROJECTOR_THEMES.find((p) => p.key === themeKey) ?? PROJECTOR_THEMES[0],
    [themeKey],
  );

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduceMotion);
    return () => sub?.remove?.();
  }, []);

  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window }: { window: ReturnType<typeof Dimensions.get> }) => {
      setWindowDims(window);
      if (window.width > window.height) setManualLandscape(false);
    });
    return () => sub?.remove?.();
  }, []);

  useEffect(() => {
    const unsub = subscribeExternalDisplay(setExternalConnected);
    return () => unsub();
  }, []);

  const clearOrientationUnlockTimer = useCallback(() => {
    if (orientationUnlockTimerRef.current) {
      clearTimeout(orientationUnlockTimerRef.current);
      orientationUnlockTimerRef.current = null;
    }
  }, []);

  const clearAutoHide = useCallback(() => {
    if (autoHideTimer.current) {
      clearTimeout(autoHideTimer.current);
      autoHideTimer.current = null;
    }
  }, []);

  const patchDisplayPrefs = useCallback((patch: Partial<ProjectorDisplayPrefs>) => {
    setDisplayPrefs((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(PROJECTOR_DISPLAY_PREFS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const scheduleAutoHide = useCallback(() => {
    clearAutoHide();
    if (!visible || jumpOpen || textConfigOpen || displayConfigOpen || !displayPrefs.autoHideControls) {
      return;
    }
    autoHideTimer.current = setTimeout(() => {
      setControlsVisible(false);
    }, AUTO_HIDE_MS);
  }, [
    clearAutoHide,
    displayConfigOpen,
    displayPrefs.autoHideControls,
    jumpOpen,
    textConfigOpen,
    visible,
  ]);

  const nativeOrientationAvailable = isReaderOrientationSupported();

  // Native iOS & Android orientation management via ReaderOrientation
  useEffect(() => {
    if (!nativeOrientationAvailable) {
      if (!visible) setManualLandscape(false);
      return;
    }
    clearOrientationUnlockTimer();
    if (visible) {
      void setReaderOrientationMode('auto');
    } else {
      setManualLandscape(false);
      void setReaderOrientationMode('portrait');
    }
    return () => {
      clearOrientationUnlockTimer();
      if (visible) {
        void setReaderOrientationMode('portrait');
      }
    };
  }, [clearOrientationUnlockTimer, nativeOrientationAvailable, visible]);

  // Initialize state cleanly whenever opened
  useEffect(() => {
    if (visible) {
      setOverrideHymn(null);
      setIndex(0);
      setBlank(false);
      setControlsVisible(true);
      controlsAnim.setValue(1);
      setManualFont(null);
      setProjectorLeading(DEFAULT_PROJECTOR_LEADING);
      setTextConfigOpen(false);
      setDisplayConfigOpen(false);
      setAdvancedTextOpen(false);
      setManualLandscape(false);
      setJumpOpen(false);
      setJumpQuery('');
      AsyncStorage.multiGet([THEME_STORAGE_KEY, PROJECTOR_DISPLAY_PREFS_KEY])
        .then((entries) => {
          const storedTheme = entries[0]?.[1];
          const storedPrefs = entries[1]?.[1];
          if (storedTheme && PROJECTOR_THEMES.some((p) => p.key === storedTheme)) {
            setThemeKey(storedTheme as ProjectorThemeKey);
          } else {
            setThemeKey(initialDarkModeRef.current ? 'obsidiana' : 'marfil');
          }
          setDisplayPrefs(parseProjectorDisplayPrefs(storedPrefs));
        })
        .catch(() => {
          setThemeKey(initialDarkModeRef.current ? 'obsidiana' : 'marfil');
        });
    }
    return () => {
      if (tapHintTimer.current) clearTimeout(tapHintTimer.current);
      clearAutoHide();
    };
  }, [visible, hymn.id, clearAutoHide, controlsAnim]);

  useEffect(() => {
    if (reduceMotion) {
      controlsAnim.setValue(controlsVisible ? 1 : 0);
      return;
    }
    Animated.timing(controlsAnim, {
      toValue: controlsVisible ? 1 : 0,
      duration: 210,
      useNativeDriver: true,
    }).start();
  }, [controlsAnim, controlsVisible, reduceMotion]);

  useEffect(() => {
    if (
      visible &&
      controlsVisible &&
      !jumpOpen &&
      !textConfigOpen &&
      !displayConfigOpen &&
      displayPrefs.autoHideControls
    ) {
      scheduleAutoHide();
    } else {
      clearAutoHide();
    }
    return clearAutoHide;
  }, [
    visible,
    controlsVisible,
    jumpOpen,
    textConfigOpen,
    displayConfigOpen,
    displayPrefs.autoHideControls,
    scheduleAutoHide,
    clearAutoHide,
  ]);

  const handleSelectTheme = useCallback(
    (key: ProjectorThemeKey) => {
      Haptics.haptic.selection();
      setThemeKey(key);
      AsyncStorage.setItem(THEME_STORAGE_KEY, key).catch(() => {});
      scheduleAutoHide();
    },
    [scheduleAutoHide],
  );

  const isNativeLandscape = windowDims.width > windowDims.height;
  const isLandscape = isNativeLandscape || manualLandscape;
  const useTransformLandscape = !nativeOrientationAvailable && manualLandscape && !isNativeLandscape;

  const handleToggleOrientation = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    clearOrientationUnlockTimer();
    scheduleAutoHide();
    if (isLandscape) {
      setManualLandscape(false);
      if (nativeOrientationAvailable) {
        await setReaderOrientationMode('portrait');
        orientationUnlockTimerRef.current = setTimeout(() => {
          orientationUnlockTimerRef.current = null;
          if (visible) void setReaderOrientationMode('auto');
        }, 800);
      }
    } else if (nativeOrientationAvailable) {
      await setReaderOrientationMode('landscapeRight');
    } else {
      setManualLandscape(true);
    }
  }, [clearOrientationUnlockTimer, isLandscape, nativeOrientationAvailable, scheduleAutoHide, visible]);

  const handleClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    clearOrientationUnlockTimer();
    clearAutoHide();
    setManualLandscape(false);
    setJumpOpen(false);
    setTextConfigOpen(false);
    setDisplayConfigOpen(false);
    if (nativeOrientationAvailable) {
      void setReaderOrientationMode('portrait');
    }
    const jumpedId = overrideHymn && String(overrideHymn.hymn.id) !== String(hymn.id)
      ? String(overrideHymn.hymn.id)
      : null;
    onClose();
    if (jumpedId && onSelectHymn) {
      onSelectHymn(jumpedId);
    }
  }, [clearAutoHide, clearOrientationUnlockTimer, hymn.id, nativeOrientationAvailable, onClose, onSelectHymn, overrideHymn]);

  const triggerTapHint = useCallback(() => {
    setShowTapHint(true);
    if (tapHintTimer.current) clearTimeout(tapHintTimer.current);
    tapHintTimer.current = setTimeout(() => setShowTapHint(false), 2400);
  }, []);

  const goToSlide = useCallback(
    (targetIdx: number) => {
      if (!activeStanzas.length) return;
      const clamped = Math.max(0, Math.min(activeStanzas.length - 1, targetIdx));
      if (clamped === index) return;
      const dir = clamped > index ? 1 : -1;

      if (Platform.OS === 'ios') Haptics.selectionAsync();
      else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      setBlank(false);
      setIndex(clamped);
      if (controlsVisible) scheduleAutoHide();

      if (!reduceMotion && !blank) {
        slideAnim.setValue(dir * 26);
        fadeAnim.setValue(0.35);
        Animated.parallel([
          Animated.spring(slideAnim, {
            toValue: 0,
            damping: 22,
            stiffness: 220,
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 220,
            useNativeDriver: true,
          }),
        ]).start();
      }
    },
    [activeStanzas.length, blank, controlsVisible, fadeAnim, index, reduceMotion, scheduleAutoHide, slideAnim],
  );

  // Swipe left/right gesture on the stage (accounts for 90deg rotated stage if active)
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_evt, gesture) => {
          if (jumpOpen || textConfigOpen || displayConfigOpen) return false;
          const primary = useTransformLandscape ? gesture.dy : gesture.dx;
          const secondary = useTransformLandscape ? gesture.dx : gesture.dy;
          return Math.abs(primary) > 22 && Math.abs(primary) > Math.abs(secondary) * 1.4;
        },
        onPanResponderRelease: (_evt, gesture) => {
          const primary = useTransformLandscape ? gesture.dy : gesture.dx;
          if (primary < -36) goToSlide(index + 1);
          else if (primary > 36) goToSlide(index - 1);
        },
      }),
    [displayConfigOpen, goToSlide, index, jumpOpen, textConfigOpen, useTransformLandscape],
  );

  const currentStanza = activeStanzas[index] ?? activeStanzas[0];
  const nextStanza = activeStanzas[index + 1] ?? null;

  const effectiveLetterSpacingPct = readerCustomLayout ? readerLetterSpacing : 0;
  const effectiveWordSpacing = readerCustomLayout ? readerWordSpacing : 0;
  const effectiveMarginOffset = readerCustomLayout ? readerMarginOffset : 0;
  const effectiveStagePadH = readerCustomLayout
    ? Math.max(12, Math.min(54, Math.round(22 * (1 + readerMarginOffset / 100))))
    : 22;
  const effectiveAlign = readerCustomLayout ? readerTextAlign : 'center';
  const isBlockCentered =
    readerCustomLayout && readerTextAlign === 'left' && readerCenterBlock;

  const displayedStanzaLines = useMemo(() => {
    if (!currentStanza) return [] as string[];
    const rawLines = currentStanza.text.split('\n');
    return displayPrefs.uppercaseLyrics ? rawLines.map((l) => l.toUpperCase()) : rawLines;
  }, [currentStanza, displayPrefs.uppercaseLyrics]);

  // Smart auto-fit font sizing based on stage area, visible chrome, active font/spacing,
  // and `readerAutoFitWidth` (1-line uniform fit preventing orphan line breaks).
  const autoFontSize = useMemo(() => {
    if (!currentStanza) return 28;
    const lines = displayedStanzaLines.filter((l) => l.trim().length > 0);
    const lineCount = Math.max(lines.length, 3);
    const headerAllowance =
      (displayPrefs.showHeader ? (index === 0 ? 74 : 30) : 0) +
      (displayPrefs.showStanzaLabel ? 30 : 0);
    const usableH = Math.max(
      180,
      stageLayout.height - (isLandscape ? 116 : 168) - headerAllowance,
    );
    const usableW = Math.max(200, stageLayout.width - effectiveStagePadH * 2 - 12);
    const byHeight = Math.floor(usableH / (lineCount * Math.max(1.22, projectorLeading + 0.08)));
    const maxCap = isLandscape ? 54 : 44;

    if (readerAutoFitWidth) {
      const byWidthExact = estimateAutoFitFontSize({
        lines: lines.map((text) => ({ text, isCoro: currentStanza.isCoro })),
        availableWidth: usableW,
        fontStyle: readerFontStyle,
        boldText: readerBoldText,
        letterSpacingPct: effectiveLetterSpacingPct,
        wordSpacingPct: effectiveWordSpacing,
        minPx: 14,
        maxPx: maxCap,
        safetyPx: 12,
      });
      return Math.max(14, Math.min(maxCap, byHeight, byWidthExact));
    }

    const maxLineLen = Math.max(...lines.map((l) => l.length), 16);
    const widthFactor =
      0.56 *
      (readerBoldText ? 1.05 : 1) *
      (displayPrefs.uppercaseLyrics ? 1.12 : 1);
    const byWidth = Math.floor(usableW / (maxLineLen * widthFactor));
    return Math.max(16, Math.min(maxCap, byHeight, byWidth));
  }, [
    currentStanza,
    displayPrefs.showHeader,
    displayPrefs.showStanzaLabel,
    displayPrefs.uppercaseLyrics,
    displayedStanzaLines,
    effectiveLetterSpacingPct,
    effectiveStagePadH,
    effectiveWordSpacing,
    index,
    isLandscape,
    projectorLeading,
    readerAutoFitWidth,
    readerBoldText,
    readerFontStyle,
    stageLayout.height,
    stageLayout.width,
  ]);

  const effectiveFontSize = manualFont ?? autoFontSize;
  const effectiveLetterSpacing = readerCustomLayout
    ? (effectiveFontSize * readerLetterSpacing) / 100
    : 0;
  const isDefaultProjectorLeading =
    Math.abs(projectorLeading - DEFAULT_PROJECTOR_LEADING) < 0.01;
  const canDecreaseProjectorLeading = projectorLeading > MIN_PROJECTOR_LEADING + 0.005;
  const canIncreaseProjectorLeading = projectorLeading < MAX_PROJECTOR_LEADING - 0.005;
  const isExtraFontActive = !QUICK_FONT_IDS.includes(readerFontStyle);
  const activeFontName = getReaderFontDisplayName(readerFontStyle, t);
  const hasAnyTextOverride =
    manualFont !== null ||
    !isDefaultProjectorLeading ||
    readerFontStyle !== DEFAULT_READER_FONT_STYLE ||
    readerBoldText ||
    readerAutoFitWidth ||
    displayPrefs.uppercaseLyrics ||
    (readerCustomLayout &&
      (readerLetterSpacing !== DEFAULT_READER_LETTER_SPACING ||
        readerWordSpacing !== DEFAULT_READER_WORD_SPACING ||
        readerMarginOffset !== DEFAULT_READER_MARGIN_OFFSET ||
        readerTextAlign !== 'center' ||
        readerCenterBlock));

  const applyProjectorPx = useCallback((nextVal: number, withHaptic = true) => {
    const clamped = Math.min(MAX_PROJECTOR_PX, Math.max(MIN_PROJECTOR_PX, Math.round(nextVal)));
    if (withHaptic && clamped !== lastHapticPxRef.current) {
      lastHapticPxRef.current = clamped;
      Haptics.haptic.selection();
    }
    setManualFont(clamped);
  }, []);

  const applyProjectorLeading = useCallback((nextVal: number) => {
    const rounded = Math.round(nextVal * 20) / 20;
    const clamped = Math.min(MAX_PROJECTOR_LEADING, Math.max(MIN_PROJECTOR_LEADING, rounded));
    setProjectorLeading(clamped);
  }, []);

  const applyProjectorLetter = useCallback(
    (nextVal: number, withHaptic = true) => {
      const clamped = Math.min(
        MAX_READER_LETTER_SPACING,
        Math.max(MIN_READER_LETTER_SPACING, Math.round(nextVal)),
      );
      if (withHaptic && clamped !== lastHapticLetterRef.current) {
        lastHapticLetterRef.current = clamped;
        Haptics.haptic.selection();
      }
      if (clamped !== DEFAULT_READER_LETTER_SPACING) {
        setReaderCustomLayout(true);
      }
      setReaderLetterSpacing(clamped);
    },
    [setReaderCustomLayout, setReaderLetterSpacing],
  );

  const applyProjectorWord = useCallback(
    (nextVal: number, withHaptic = true) => {
      const clamped = Math.min(
        MAX_READER_WORD_SPACING,
        Math.max(MIN_READER_WORD_SPACING, Math.round(nextVal)),
      );
      if (withHaptic && clamped !== lastHapticWordRef.current) {
        lastHapticWordRef.current = clamped;
        Haptics.haptic.selection();
      }
      if (clamped !== DEFAULT_READER_WORD_SPACING) {
        setReaderCustomLayout(true);
      }
      setReaderWordSpacing(clamped);
    },
    [setReaderCustomLayout, setReaderWordSpacing],
  );

  const applyProjectorMargin = useCallback(
    (nextVal: number, withHaptic = true) => {
      const snapped = Math.round(nextVal / 5) * 5;
      const clamped = Math.min(
        MAX_READER_MARGIN_OFFSET,
        Math.max(MIN_READER_MARGIN_OFFSET, snapped),
      );
      const tick = Math.round(clamped / 5);
      if (withHaptic && tick !== lastHapticMarginRef.current) {
        lastHapticMarginRef.current = tick;
        Haptics.haptic.selection();
      }
      if (clamped !== DEFAULT_READER_MARGIN_OFFSET) {
        setReaderCustomLayout(true);
      }
      setReaderMarginOffset(clamped);
    },
    [setReaderCustomLayout, setReaderMarginOffset],
  );

  const handleResetProjectorText = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setManualFont(null);
    setProjectorLeading(DEFAULT_PROJECTOR_LEADING);
    setReaderFontStyle(DEFAULT_READER_FONT_STYLE);
    setReaderBoldText(false);
    setReaderAutoFitWidth(false);
    setReaderCustomLayout(false);
    setReaderTextAlign('center');
    setReaderCenterBlock(false);
    setReaderLetterSpacing(DEFAULT_READER_LETTER_SPACING);
    setReaderWordSpacing(DEFAULT_READER_WORD_SPACING);
    setReaderMarginOffset(DEFAULT_READER_MARGIN_OFFSET);
    patchDisplayPrefs({ uppercaseLyrics: false });
  }, [
    patchDisplayPrefs,
    setReaderAutoFitWidth,
    setReaderBoldText,
    setReaderCenterBlock,
    setReaderCustomLayout,
    setReaderFontStyle,
    setReaderLetterSpacing,
    setReaderMarginOffset,
    setReaderTextAlign,
    setReaderWordSpacing,
  ]);

  const isEstribillo = String(activeHymn.id).startsWith('E');
  const hymnPrefix = isEstribillo
    ? displayHymnLang === 'en'
      ? 'CHORUS'
      : 'ESTRIBILLO'
    : displayHymnLang === 'en'
      ? 'HYMN'
      : 'HIMNO';
  const stanzaBadge = currentStanza?.isCoro
    ? currentStanza.coroLabel || (displayHymnLang === 'en' ? 'CHORUS' : t.projectorChorus)
    : t.projectorStanza.replace('{n}', String(currentStanza?.verseNum ?? index + 1));

  // Sync live slide onto any connected AirPlay / HDMI external display while ProjectorModal is open
  useEffect(() => {
    if (!visible) {
      void dismissExternalProjector();
      return;
    }
    if (!externalConnected || !currentStanza) return;
    const scale = manualFont
      ? Math.max(0.65, Math.min(1.6, manualFont / Math.max(18, autoFontSize)))
      : 1.0;
    void presentExternalSlide({
      header: displayPrefs.showHeader
        ? `${hymnPrefix} ${activeHymn.number} · ${activeHymn.title}`
        : '',
      stanzaLabel: displayPrefs.showStanzaLabel ? stanzaBadge : '',
      lyrics: displayPrefs.uppercaseLyrics
        ? currentStanza.text.toUpperCase()
        : currentStanza.text,
      isCoro: currentStanza.isCoro,
      dark: palette.dark,
      blank,
      footer: displayPrefs.showWatermark ? undefined : '',
      scale,
    });
  }, [
    visible,
    externalConnected,
    currentStanza,
    hymnPrefix,
    activeHymn.number,
    activeHymn.title,
    stanzaBadge,
    palette.dark,
    blank,
    manualFont,
    autoFontSize,
    displayPrefs.showHeader,
    displayPrefs.showStanzaLabel,
    displayPrefs.showWatermark,
    displayPrefs.uppercaseLyrics,
  ]);

  useEffect(() => {
    return () => {
      void dismissExternalProjector();
    };
  }, []);

  // Quick Hymn Jump search results
  const jumpMatches = useMemo(() => {
    const q = normalizeSearch(jumpQuery.trim());
    const localized = ALL_HYMNS_LIST.map((raw) => getLocalizedHymn(raw, displayHymnLang));
    if (!q) return localized.slice(0, 18);
    const exact = localized.filter(
      (h) => normalizeSearch(String(h.id)) === q || String(h.number) === q,
    );
    const prefix = localized.filter(
      (h) =>
        !exact.includes(h) &&
        (normalizeSearch(String(h.id)).startsWith(q) || String(h.number).startsWith(q)),
    );
    const titleHit = localized.filter(
      (h) => !exact.includes(h) && !prefix.includes(h) && normalizeSearch(h.title).includes(q),
    );
    return [...exact, ...prefix, ...titleHit].slice(0, 24);
  }, [displayHymnLang, jumpQuery]);

  const handleSelectJumpHymn = useCallback(
    (target: any) => {
      Haptics.haptic.selection();
      const parsed = parseHymnStanzas(target.lyrics, displayHymnLang);
      if (!parsed.length) return;
      setOverrideHymn({
        hymn: { id: target.id, number: target.number, title: target.title },
        stanzas: parsed,
      });
      setIndex(0);
      setBlank(false);
      setManualFont(null);
      setJumpOpen(false);
      setJumpQuery('');
      setControlsVisible(true);
    },
    [displayHymnLang],
  );

  const handleStageTap = (evt: any) => {
    if (textConfigOpen || displayConfigOpen) {
      Haptics.haptic.selection();
      setTextConfigOpen(false);
      setDisplayConfigOpen(false);
      return;
    }
    const x = evt.nativeEvent.locationX;
    const width = stageLayout.width || windowDims.width;
    if (x < width * 0.28) {
      goToSlide(index - 1);
    } else if (x > width * 0.72) {
      goToSlide(index + 1);
    } else {
      Haptics.haptic.selection();
      setControlsVisible((v) => {
        const next = !v;
        if (!next) triggerTapHint();
        return next;
      });
    }
  };

  if (!visible) return null;

  const topPad = useTransformLandscape
    ? 14
    : isNativeLandscape
      ? Math.max(insets.top, 10)
      : Math.max(insets.top, Platform.OS === 'android' ? 22 : 16) + 4;
  const bottomPad = useTransformLandscape
    ? 14
    : isNativeLandscape
      ? Math.max(insets.bottom, 12)
      : Math.max(insets.bottom, Platform.OS === 'android' ? 22 : 16) + 6;
  const horizontalPad = useTransformLandscape
    ? Math.max(insets.top, insets.bottom, 20)
    : Math.max(insets.left, insets.right, 0);

  const progressRatio = activeStanzas.length ? (index + 1) / activeStanzas.length : 0;
  const configAccent = palette.dark ? '#FDF9F2' : palette.accent;
  const configAccentInk = palette.dark ? '#141112' : '#FFFFFF';
  const configTrackBg = palette.chipBg;
  const configTrackBorder = palette.border;
  const configTickColor = palette.dark ? 'rgba(255,255,255,0.90)' : 'rgba(28,24,22,0.82)';
  const configIconMuted = palette.dark ? 'rgba(255,255,255,0.62)' : 'rgba(28,24,22,0.52)';
  const configTrackMaxTint = palette.dark ? 'rgba(255,255,255,0.22)' : 'rgba(28,24,22,0.14)';

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="fullScreen"
      statusBarTranslucent
      supportedOrientations={['portrait', 'landscape', 'landscape-left', 'landscape-right']}
      onRequestClose={handleClose}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
      <KeepAwakeGuard />
      <StatusBar hidden />

      <View style={[styles.outerViewport, { backgroundColor: palette.bg }]}>
        <View
          style={[
            styles.root,
            { backgroundColor: palette.bg, paddingHorizontal: horizontalPad },
            useTransformLandscape && {
              flex: 0,
              width: windowDims.height,
              height: windowDims.width,
              maxHeight: windowDims.width,
              transform: [{ rotate: '90deg' }],
            },
          ]}
        >
          {/* Top 2.5 pt Sacred Ink Slide-Progress Hairline */}
          {!blank && displayPrefs.showProgress ? (
            <View pointerEvents="none" style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: palette.accent,
                    width: `${Math.round(progressRatio * 100)}%`,
                  },
                ]}
              />
            </View>
          ) : null}

          {/* Floating Top Bar: Unified GlassCloseButton + Counter & AirPlay pill (smoothly fades without shifting lyrics) */}
          <Animated.View
            pointerEvents={controlsVisible ? 'auto' : 'none'}
            style={[
              styles.topBar,
              {
                paddingTop: topPad,
                left: horizontalPad,
                right: horizontalPad,
                opacity: controlsAnim,
                transform: [
                  {
                    translateY: controlsAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-14, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <GlassCloseButton
              onPress={handleClose}
              accessibilityLabel={t.projectorExit}
              size={36}
              forceDark={palette.dark}
            />

            <View style={styles.topRightPills}>
              {externalConnected ? (
                <View style={styles.externalPill}>
                  <View style={styles.externalDot} />
                  <Text style={styles.externalLabel}>{t.projectorExternalConnected}</Text>
                </View>
              ) : null}
              <View style={[styles.counterPill, { backgroundColor: palette.chipBg, borderColor: palette.border }]}>
                <Text style={[styles.counterText, { color: palette.muted }]}>
                  {index + 1} / {activeStanzas.length}
                </Text>
              </View>
            </View>
          </Animated.View>

          {/* Main Sanctuary Stage (Tap Zones + Swipe Left/Right; optically centered with zero jump) */}
          <View style={{ flex: 1 }} {...panResponder.panHandlers}>
            <Pressable
              style={[
                styles.stage,
                {
                  paddingTop: topPad + 20,
                  paddingBottom: textConfigOpen || displayConfigOpen
                    ? isLandscape
                      ? bottomPad + 200
                      : bottomPad + 305
                    : bottomPad + 76,
                  paddingHorizontal: effectiveStagePadH,
                },
              ]}
              onLayout={(e) => {
                const { width, height } = e.nativeEvent.layout;
                if (width > 0 && height > 0) setStageLayout({ width, height });
              }}
              onPress={handleStageTap}
            >
              {!blank && currentStanza ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.stageInner,
                    isLandscape && { gap: 8 },
                    {
                      opacity: fadeAnim,
                      transform: [{ translateX: slideAnim }],
                    },
                  ]}
                >
                  {/* Slide 1: Editorial opening header · Slide 2+: Compact one-line running header */}
                  {displayPrefs.showHeader ? (
                    index === 0 ? (
                      <View style={styles.openingHeaderBlock}>
                        <Text style={[styles.hymnNumberEyebrow, { color: palette.muted }]}>
                          {`${hymnPrefix} ${activeHymn.number}`}
                        </Text>
                        <Text
                          style={[styles.hymnTitleMain, readerFonts.title, { color: palette.title }]}
                          numberOfLines={2}
                          adjustsFontSizeToFit
                          minimumFontScale={0.68}
                        >
                          {activeHymn.title}
                        </Text>
                        <View
                          style={[
                            styles.openingTitleRule,
                            { backgroundColor: currentStanza.isCoro ? palette.accent + '55' : palette.border },
                          ]}
                        />
                      </View>
                    ) : (
                      <Text
                        style={[styles.runningHeaderText, { color: palette.muted }]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        <Text style={styles.runningHeaderNum}>{`${hymnPrefix} ${activeHymn.number}`}</Text>
                        {'  ·  '}
                        <Text style={readerFonts.title}>{activeHymn.title}</Text>
                      </Text>
                    )
                  ) : null}

                  {/* Borderless Editorial Stanza Cue (no pill container) */}
                  {displayPrefs.showStanzaLabel ? (
                    <View style={styles.stanzaCueRow}>
                      <View
                        style={[
                          styles.stanzaCueHairline,
                          { backgroundColor: currentStanza.isCoro ? palette.accent + '66' : palette.border },
                        ]}
                      />
                      <Text
                        style={[
                          styles.stanzaCueText,
                          { color: currentStanza.isCoro ? palette.accent : palette.muted },
                        ]}
                      >
                        {stanzaBadge}
                      </Text>
                      <View
                        style={[
                          styles.stanzaCueHairline,
                          { backgroundColor: currentStanza.isCoro ? palette.accent + '66' : palette.border },
                        ]}
                      />
                    </View>
                  ) : null}

                  {/* Lyrics Canvas inheriting active Personalizar Texto typography + alignment + block centering */}
                  <View
                    style={
                      isBlockCentered
                        ? styles.lyricsBlockCentered
                        : styles.lyricsBlockFull
                    }
                  >
                    {displayedStanzaLines.map((line, lineIdx) => (
                      <Text
                        key={lineIdx}
                        style={[
                          isBlockCentered ? styles.lyricsLineCenteredBlock : styles.lyricsText,
                          currentStanza.isCoro ? readerFonts.coro : readerFonts.lyric,
                          {
                            color: palette.fg,
                            fontSize: effectiveFontSize,
                            lineHeight: Math.round(effectiveFontSize * projectorLeading),
                            letterSpacing: effectiveLetterSpacing,
                            textAlign: isBlockCentered ? 'left' : effectiveAlign,
                          },
                        ]}
                      >
                        {renderWordSpacedLine(
                          line,
                          effectiveFontSize,
                          effectiveWordSpacing,
                          effectiveLetterSpacing,
                        )}
                      </Text>
                    ))}
                  </View>
                </Animated.View>
              ) : null}
            </Pressable>
          </View>

          {/* Subtle Sanctuary Watermark (smoothly revealed as controls fade away) */}
          {displayPrefs.showWatermark ? (
            <Animated.View
              style={[
                styles.brandingRow,
                {
                  paddingBottom: bottomPad + 4,
                  left: horizontalPad,
                  right: horizontalPad,
                  opacity: controlsAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 0],
                  }),
                },
              ]}
              pointerEvents="none"
            >
              <Text style={[styles.brandingText, { color: palette.muted }]}>
                El Buen Pastor · himnarioebp.com
              </Text>
            </Animated.View>
          ) : null}

          {/* Tap Hint Toast when entering pure lyrics mode */}
          {showTapHint ? (
            <View style={[styles.tapHintWrap, { bottom: bottomPad + 42 }]} pointerEvents="none">
              <View style={[styles.tapHintPill, { backgroundColor: palette.glassTonal, borderColor: palette.border }]}>
                <Text style={[styles.tapHintText, { color: palette.fg }]}>{t.projectorTapHint}</Text>
              </View>
            </View>
          ) : null}

          {/* Floating Apple Keynote Liquid Glass Control Dock (smooth fade & slide) */}
          <Animated.View
            pointerEvents={controlsVisible ? 'auto' : 'none'}
            style={[
              styles.toolbarWrap,
              {
                paddingBottom: bottomPad,
                left: horizontalPad,
                right: horizontalPad,
                opacity: controlsAnim,
                transform: [
                  {
                    translateY: controlsAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [22, 0],
                    }),
                  },
                ],
              },
            ]}
          >
              {/* Inline Floating Projector Configure Text Card (matches TextSizeSheet Apple Books UI & UX) */}
              {textConfigOpen ? (
                <GlassSurface
                  forceDark={palette.dark}
                  stableBackdrop
                  intensity={86}
                  glassEffectStyle="regular"
                  tonalColor={palette.glassTonal}
                  style={[
                    styles.textConfigCard,
                    {
                      borderColor: palette.border,
                      marginBottom: 0,
                      maxHeight: isLandscape ? 236 : 440,
                    },
                  ]}
                >
                  {/* Unified Apple Books Header: circular GlassCloseButton / Back left · Title · Reset */}
                  <View style={styles.textConfigHeader}>
                    <View style={styles.textConfigHeaderLeft}>
                      {advancedTextOpen ? (
                        <TouchableOpacity
                          onPress={() => {
                            Haptics.haptic.selection();
                            setAdvancedTextOpen(false);
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={t.homeMenuBack}
                          style={[
                            styles.headerBackBtn,
                            { backgroundColor: configTrackBg, borderColor: configTrackBorder },
                          ]}
                        >
                          <AppMenuIcon
                            ios="chevron.left"
                            android="chevron-left"
                            size={15}
                            containerSize={18}
                            weight="semibold"
                            color={palette.fg}
                          />
                        </TouchableOpacity>
                      ) : (
                        <GlassCloseButton
                          onPress={() => {
                            setTextConfigOpen(false);
                            setAdvancedTextOpen(false);
                          }}
                          accessibilityLabel={t.close}
                          size={34}
                          forceDark={palette.dark}
                        />
                      )}
                      <Text style={[styles.textConfigTitle, { color: palette.fg }]} numberOfLines={1}>
                        {advancedTextOpen ? t.customizeMoreButton : t.textConfigTitle}
                      </Text>
                    </View>

                    {advancedTextOpen ? (
                      <GlassCloseButton
                        onPress={() => {
                          setTextConfigOpen(false);
                          setAdvancedTextOpen(false);
                        }}
                        accessibilityLabel={t.close}
                        size={32}
                        forceDark={palette.dark}
                      />
                    ) : (
                      <TouchableOpacity
                        disabled={!hasAnyTextOverride}
                        activeOpacity={0.6}
                        hitSlop={10}
                        onPress={handleResetProjectorText}
                        accessibilityRole="button"
                        accessibilityLabel={t.textSizeReset}
                        style={{ opacity: hasAnyTextOverride ? 1 : 0.35 }}
                      >
                        <Text style={[styles.resetWord, { color: configAccent }]}>
                          {t.textSizeReset}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  <View style={[styles.configDivider, { backgroundColor: palette.border }]} />

                  {!advancedTextOpen ? (
                    <ScrollView
                      showsVerticalScrollIndicator={false}
                      contentContainerStyle={styles.compactConfigBody}
                      nestedScrollEnabled
                    >
                      {/* 1. Three Quick Apple Books Aa Font Tiles (Clásica / Palatino / Suave) */}
                      <View style={styles.fontTilesRow}>
                        {QUICK_FONT_IDS.map((fontId) => {
                          const active = readerFontStyle === fontId;
                          const sampleFont = getReaderFonts(fontId, readerBoldText).sample;
                          const label = getReaderFontDisplayName(fontId, t);
                          return (
                            <Pressable
                              key={fontId}
                              accessibilityRole="button"
                              accessibilityState={{ selected: active }}
                              accessibilityLabel={label}
                              onPress={() => {
                                if (readerFontStyle === fontId) return;
                                Haptics.haptic.selection();
                                setReaderFontStyle(fontId);
                              }}
                              style={({ pressed }) => [
                                styles.quickFontTile,
                                {
                                  backgroundColor: active
                                    ? palette.dark
                                      ? 'rgba(255,255,255,0.13)'
                                      : 'rgba(110,22,25,0.08)'
                                    : configTrackBg,
                                  borderColor: active ? configAccent : configTrackBorder,
                                  borderWidth: active ? 2 : StyleSheet.hairlineWidth,
                                  opacity: pressed ? 0.78 : 1,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.quickFontSample,
                                  sampleFont,
                                  { color: active ? configAccent : palette.fg },
                                ]}
                                numberOfLines={1}
                              >
                                Aa
                              </Text>
                              <Text
                                style={[
                                  styles.quickFontLabel,
                                  { color: active ? palette.fg : palette.muted },
                                ]}
                                numberOfLines={1}
                              >
                                {label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>

                      {/* 2. Tamaño — Continuous Native Liquid Glass Slider + Auto chip */}
                      <View style={styles.metricRowBlock}>
                        <View style={styles.metricHeaderRow}>
                          <Text style={[styles.metricLabel, { color: palette.muted }]} numberOfLines={1}>
                            {t.textTabSize}
                          </Text>
                          <View style={styles.metricInlineRight}>
                            <Pressable
                              onPress={() => {
                                Haptics.haptic.selection();
                                setManualFont(null);
                              }}
                              hitSlop={6}
                              accessibilityRole="switch"
                              accessibilityState={{ checked: manualFont === null }}
                              accessibilityLabel={t.projectorAutoSize}
                              style={({ pressed }) => [
                                styles.autoChip,
                                {
                                  backgroundColor: manualFont === null ? configAccent : configTrackBg,
                                  borderColor: manualFont === null ? configAccent : configTrackBorder,
                                  opacity: pressed ? 0.72 : 1,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.autoChipText,
                                  { color: manualFont === null ? configAccentInk : palette.muted },
                                ]}
                                numberOfLines={1}
                              >
                                {t.projectorAutoSize}
                              </Text>
                            </Pressable>
                            <Text style={[styles.metricValue, { color: palette.fg }]}>
                              {`${Math.round(effectiveFontSize)}`}
                            </Text>
                            <Text style={[styles.metricUnit, { color: palette.muted }]}>px</Text>
                          </View>
                        </View>

                        <View style={styles.sliderRow}>
                          <TouchableOpacity
                            style={[
                              styles.flankBtn,
                              { opacity: effectiveFontSize <= MIN_PROJECTOR_PX ? 0.3 : 1 },
                            ]}
                            disabled={effectiveFontSize <= MIN_PROJECTOR_PX}
                            activeOpacity={0.6}
                            hitSlop={8}
                            onPress={() => {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                              applyProjectorPx(effectiveFontSize - 1, false);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={t.textSizeDecrease}
                          >
                            <AppMenuIcon
                              ios="textformat.size.smaller"
                              android="remove"
                              color={configIconMuted}
                              size={15}
                              containerSize={17}
                              weight="semibold"
                            />
                          </TouchableOpacity>

                          <LiquidGlassSlider
                            value={Math.min(MAX_PROJECTOR_PX, Math.max(MIN_PROJECTOR_PX, effectiveFontSize))}
                            min={MIN_PROJECTOR_PX}
                            max={MAX_PROJECTOR_PX}
                            step={1}
                            onChange={(val) => applyProjectorPx(val, true)}
                            scheme={palette.dark ? 'dark' : 'light'}
                            accentColor={configAccent}
                            trackMaxTint={configTrackMaxTint}
                            isIOS={Platform.OS === 'ios'}
                          />

                          <TouchableOpacity
                            style={[
                              styles.flankBtn,
                              { opacity: effectiveFontSize >= MAX_PROJECTOR_PX ? 0.3 : 1 },
                            ]}
                            disabled={effectiveFontSize >= MAX_PROJECTOR_PX}
                            activeOpacity={0.6}
                            hitSlop={8}
                            onPress={() => {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                              applyProjectorPx(effectiveFontSize + 1, false);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={t.textSizeIncrease}
                          >
                            <AppMenuIcon
                              ios="textformat.size.larger"
                              android="add"
                              color={configAccent}
                              size={17}
                              containerSize={19}
                              weight="semibold"
                            />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={[styles.configDivider, { backgroundColor: palette.border }]} />

                      {/* 3. Interlineado — Horizontal-locked Tactile DialRuler */}
                      <View style={styles.metricRowBlock}>
                        <View style={styles.metricHeaderRow}>
                          <Text style={[styles.metricLabel, { color: palette.muted }]} numberOfLines={1}>
                            {t.lineSpacingTitle}
                          </Text>
                          <Pressable
                            onPress={() => {
                              if (isDefaultProjectorLeading) return;
                              Haptics.haptic.selection();
                              setProjectorLeading(DEFAULT_PROJECTOR_LEADING);
                            }}
                            hitSlop={8}
                            accessibilityRole="button"
                            accessibilityLabel={t.textSizeReset}
                          >
                            <Text
                              style={[
                                styles.metricValue,
                                { color: isDefaultProjectorLeading ? palette.fg : configAccent },
                              ]}
                            >
                              {`${projectorLeading.toFixed(2)}×`}
                            </Text>
                          </Pressable>
                        </View>

                        <View style={styles.sliderRow}>
                          <TouchableOpacity
                            style={[
                              styles.flankBtn,
                              { opacity: canDecreaseProjectorLeading ? 1 : 0.3 },
                            ]}
                            disabled={!canDecreaseProjectorLeading}
                            activeOpacity={0.6}
                            hitSlop={8}
                            onPress={() => {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                              applyProjectorLeading(projectorLeading - 0.05);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={t.lineSpacingDecrease}
                          >
                            <AppMenuIcon
                              ios="minus"
                              android="remove"
                              color={configIconMuted}
                              size={15}
                              containerSize={16}
                              weight="semibold"
                            />
                          </TouchableOpacity>

                          <DialRuler
                            value={projectorLeading}
                            min={MIN_PROJECTOR_LEADING}
                            max={MAX_PROJECTOR_LEADING}
                            step={0.05}
                            majorStep={0.2}
                            onChange={applyProjectorLeading}
                            accentColor={configAccent}
                            tickColor={configTickColor}
                            trackBackgroundColor={configTrackBg}
                            trackBorderColor={configTrackBorder}
                            accessibilityLabel={t.lineSpacingTitle}
                            accessibilityValueText={`${projectorLeading.toFixed(2)}×`}
                            reduceMotion={reduceMotion}
                          />

                          <TouchableOpacity
                            style={[
                              styles.flankBtn,
                              { opacity: canIncreaseProjectorLeading ? 1 : 0.3 },
                            ]}
                            disabled={!canIncreaseProjectorLeading}
                            activeOpacity={0.6}
                            hitSlop={8}
                            onPress={() => {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                              applyProjectorLeading(projectorLeading + 0.05);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={t.lineSpacingIncrease}
                          >
                            <AppMenuIcon
                              ios="plus"
                              android="add"
                              color={configAccent}
                              size={15}
                              containerSize={16}
                              weight="semibold"
                            />
                          </TouchableOpacity>
                        </View>
                      </View>

                      {/* 4. Bottom Personalizar pill (opens in-popover 3x3 Fonts, Theme, Alignment, Spacing) */}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t.customizeMoreButton}
                        onPress={() => {
                          Haptics.haptic.tap();
                          setAdvancedTextOpen(true);
                        }}
                        style={({ pressed }) => [
                          styles.customizeMoreBtn,
                          {
                            backgroundColor: configTrackBg,
                            borderColor: isExtraFontActive ? configAccent : configTrackBorder,
                            opacity: pressed ? 0.72 : 1,
                          },
                        ]}
                      >
                        <AppMenuIcon
                          ios="slider.horizontal.3"
                          android="tune"
                          size={15}
                          containerSize={18}
                          weight="semibold"
                          color={configAccent}
                        />
                        <Text style={[styles.customizeMoreText, { color: palette.fg }]} numberOfLines={1}>
                          {isExtraFontActive
                            ? `${t.customizeMoreButton} · ${activeFontName}`
                            : t.customizeMoreButton}
                        </Text>
                      </Pressable>
                    </ScrollView>
                  ) : (
                    <ScrollView
                      showsVerticalScrollIndicator={false}
                      contentContainerStyle={styles.popoverScrollContent}
                      nestedScrollEnabled
                    >
                      {/* Paper Themes (Obsidiana / Pizarra / Sepia / Marfil) */}
                      <View style={styles.configTilesRow}>
                        {PROJECTOR_THEMES.map((item) => {
                          const active = item.key === themeKey;
                          const label =
                            item.key === 'obsidiana'
                              ? t.projectorThemeObsidian
                              : item.key === 'pizarra'
                                ? t.projectorThemeSlate
                                : item.key === 'sepia'
                                  ? t.projectorThemeSepia
                                  : t.projectorThemeIvory;
                          return (
                            <TouchableOpacity
                              key={item.key}
                              onPress={() => handleSelectTheme(item.key)}
                              accessibilityRole="button"
                              accessibilityState={{ selected: active }}
                              accessibilityLabel={label}
                              style={[
                                styles.configThemeTile,
                                {
                                  backgroundColor: active ? palette.accentSoft : configTrackBg,
                                  borderColor: active ? configAccent : configTrackBorder,
                                  borderWidth: active ? 2 : StyleSheet.hairlineWidth,
                                },
                              ]}
                            >
                              <View
                                style={[
                                  styles.swatchDot,
                                  {
                                    backgroundColor: item.swatch,
                                    borderColor: palette.border,
                                  },
                                ]}
                              />
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.configTileLbl,
                                  { color: active ? palette.fg : palette.muted },
                                ]}
                              >
                                {label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      {/* All 9 Native iOS Fonts in 3×3 Visual Aa Squircle Grid */}
                      <View style={styles.fontGrid3x3}>
                        {READER_FONT_IDS.map((fontId) => {
                          const active = readerFontStyle === fontId;
                          const sampleFont = getReaderFonts(fontId, readerBoldText).sample;
                          const label = getReaderFontDisplayName(fontId, t);
                          return (
                            <Pressable
                              key={fontId}
                              onPress={() => {
                                Haptics.haptic.selection();
                                setReaderFontStyle(fontId);
                              }}
                              accessibilityRole="button"
                              accessibilityState={{ selected: active }}
                              style={({ pressed }) => [
                                styles.fontGridTile,
                                {
                                  backgroundColor: active ? palette.accentSoft : configTrackBg,
                                  borderColor: active ? configAccent : configTrackBorder,
                                  borderWidth: active ? 2 : StyleSheet.hairlineWidth,
                                  opacity: pressed ? 0.78 : 1,
                                },
                              ]}
                            >
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.configFontAa,
                                  sampleFont,
                                  { color: active ? configAccent : palette.fg },
                                ]}
                              >
                                Aa
                              </Text>
                              <Text
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.82}
                                style={[
                                  styles.configTileLbl,
                                  { color: active ? palette.fg : palette.muted },
                                ]}
                              >
                                {label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>

                      {/* Alignment (Center / Left / Block) + Bold (B) + Fit 1 Line + ALL CAPS */}
                      <View style={styles.configChipsRow}>
                        <View style={[styles.alignSegGroup, { backgroundColor: configTrackBg }]}>
                          {(
                            [
                              {
                                key: 'center',
                                label: t.projectorAlignCenter,
                                active: effectiveAlign === 'center',
                                onPress: () => {
                                  Haptics.haptic.selection();
                                  setReaderTextAlign('center');
                                  setReaderCenterBlock(false);
                                },
                              },
                              {
                                key: 'left',
                                label: t.projectorAlignLeft,
                                active: effectiveAlign === 'left' && !isBlockCentered,
                                onPress: () => {
                                  Haptics.haptic.selection();
                                  setReaderCustomLayout(true);
                                  setReaderTextAlign('left');
                                  setReaderCenterBlock(false);
                                },
                              },
                              {
                                key: 'block',
                                label: t.projectorAlignBlock,
                                active: isBlockCentered,
                                onPress: () => {
                                  Haptics.haptic.selection();
                                  setReaderCustomLayout(true);
                                  setReaderTextAlign('left');
                                  setReaderCenterBlock(true);
                                },
                              },
                            ] as const
                          ).map((opt) => (
                            <TouchableOpacity
                              key={opt.key}
                              onPress={opt.onPress}
                              accessibilityRole="button"
                              accessibilityState={{ selected: opt.active }}
                              style={[
                                styles.alignSegBtn,
                                opt.active && { backgroundColor: palette.chipActiveBg },
                              ]}
                            >
                              <Text
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.82}
                                style={[
                                  styles.alignSegText,
                                  { color: opt.active ? palette.chipActiveFg : palette.muted },
                                ]}
                              >
                                {opt.label}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>

                        <TouchableOpacity
                          onPress={() => {
                            Haptics.haptic.selection();
                            setReaderBoldText(!readerBoldText);
                          }}
                          accessibilityRole="switch"
                          accessibilityState={{ checked: readerBoldText }}
                          accessibilityLabel={t.customizeBoldTextRow}
                          style={[
                            styles.boldPillBtn,
                            {
                              backgroundColor: readerBoldText
                                ? palette.chipActiveBg
                                : configTrackBg,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.boldPillText,
                              { color: readerBoldText ? palette.chipActiveFg : palette.fg },
                            ]}
                          >
                            B
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <View style={styles.configChipsRow}>
                        <TouchableOpacity
                          onPress={() => {
                            Haptics.haptic.selection();
                            setManualFont(null);
                            setReaderAutoFitWidth(!readerAutoFitWidth);
                          }}
                          accessibilityRole="switch"
                          accessibilityState={{ checked: readerAutoFitWidth }}
                          style={[
                            styles.quickTogglePill,
                            {
                              flex: 1,
                              backgroundColor: readerAutoFitWidth
                                ? palette.accentSoft
                                : configTrackBg,
                              borderColor: readerAutoFitWidth ? configAccent : configTrackBorder,
                            },
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.quickTogglePillText,
                              { color: readerAutoFitWidth ? configAccent : palette.fg },
                            ]}
                          >
                            {t.projectorFitOneLineShort}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => {
                            Haptics.haptic.selection();
                            patchDisplayPrefs({ uppercaseLyrics: !displayPrefs.uppercaseLyrics });
                          }}
                          accessibilityRole="switch"
                          accessibilityState={{ checked: displayPrefs.uppercaseLyrics }}
                          style={[
                            styles.quickTogglePill,
                            {
                              flex: 1,
                              backgroundColor: displayPrefs.uppercaseLyrics
                                ? palette.accentSoft
                                : configTrackBg,
                              borderColor: displayPrefs.uppercaseLyrics
                                ? configAccent
                                : configTrackBorder,
                            },
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.quickTogglePillText,
                              { color: displayPrefs.uppercaseLyrics ? configAccent : palette.fg },
                            ]}
                          >
                            {t.projectorUppercaseShort}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <View style={[styles.configDivider, { backgroundColor: palette.border }]} />

                      {/* Spacing & Margins Sliders (Letter / Word / Margins) */}
                      <View style={styles.advancedSlidersWrap}>
                        {/* Letter Spacing Slider */}
                        <View style={styles.metricRowBlock}>
                          <View style={styles.metricHeaderRow}>
                            <Text style={[styles.metricLabel, { color: palette.muted }]} numberOfLines={1}>
                              {t.projectorLettersShort}
                            </Text>
                            <Pressable
                              onPress={() => {
                                if (effectiveLetterSpacingPct === DEFAULT_READER_LETTER_SPACING) return;
                                Haptics.haptic.selection();
                                lastHapticLetterRef.current = DEFAULT_READER_LETTER_SPACING;
                                setReaderLetterSpacing(DEFAULT_READER_LETTER_SPACING);
                              }}
                              hitSlop={8}
                              accessibilityRole="button"
                              accessibilityLabel={t.textSizeReset}
                            >
                              <Text
                                style={[
                                  styles.metricValue,
                                  {
                                    color:
                                      effectiveLetterSpacingPct === DEFAULT_READER_LETTER_SPACING
                                        ? palette.fg
                                        : configAccent,
                                  },
                                ]}
                              >
                                {effectiveLetterSpacingPct > 0
                                  ? `+${effectiveLetterSpacingPct}%`
                                  : `${effectiveLetterSpacingPct}%`}
                              </Text>
                            </Pressable>
                          </View>
                          <View style={styles.sliderRow}>
                            <TouchableOpacity
                              style={[
                                styles.flankBtn,
                                { opacity: effectiveLetterSpacingPct <= MIN_READER_LETTER_SPACING ? 0.3 : 1 },
                              ]}
                              disabled={effectiveLetterSpacingPct <= MIN_READER_LETTER_SPACING}
                              activeOpacity={0.6}
                              hitSlop={8}
                              onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                                applyProjectorLetter(effectiveLetterSpacingPct - 1, false);
                              }}
                              accessibilityRole="button"
                              accessibilityLabel={`${t.projectorLettersShort} −`}
                            >
                              <AppMenuIcon
                                ios="minus"
                                android="remove"
                                color={configIconMuted}
                                size={14}
                                containerSize={16}
                                weight="semibold"
                              />
                            </TouchableOpacity>
                            <LiquidGlassSlider
                              value={effectiveLetterSpacingPct}
                              min={MIN_READER_LETTER_SPACING}
                              max={MAX_READER_LETTER_SPACING}
                              step={1}
                              onChange={(val) => applyProjectorLetter(val, true)}
                              scheme={palette.dark ? 'dark' : 'light'}
                              accentColor={configAccent}
                              trackMaxTint={configTrackMaxTint}
                              isIOS={Platform.OS === 'ios'}
                            />
                            <TouchableOpacity
                              style={[
                                styles.flankBtn,
                                { opacity: effectiveLetterSpacingPct >= MAX_READER_LETTER_SPACING ? 0.3 : 1 },
                              ]}
                              disabled={effectiveLetterSpacingPct >= MAX_READER_LETTER_SPACING}
                              activeOpacity={0.6}
                              hitSlop={8}
                              onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                                applyProjectorLetter(effectiveLetterSpacingPct + 1, false);
                              }}
                              accessibilityRole="button"
                              accessibilityLabel={`${t.projectorLettersShort} +`}
                            >
                              <AppMenuIcon
                                ios="plus"
                                android="add"
                                color={configAccent}
                                size={14}
                                containerSize={16}
                                weight="semibold"
                              />
                            </TouchableOpacity>
                          </View>
                        </View>

                        {/* Word Spacing Slider */}
                        <View style={styles.metricRowBlock}>
                          <View style={styles.metricHeaderRow}>
                            <Text style={[styles.metricLabel, { color: palette.muted }]} numberOfLines={1}>
                              {t.projectorWordsShort}
                            </Text>
                            <Pressable
                              onPress={() => {
                                if (effectiveWordSpacing === DEFAULT_READER_WORD_SPACING) return;
                                Haptics.haptic.selection();
                                lastHapticWordRef.current = DEFAULT_READER_WORD_SPACING;
                                setReaderWordSpacing(DEFAULT_READER_WORD_SPACING);
                              }}
                              hitSlop={8}
                              accessibilityRole="button"
                              accessibilityLabel={t.textSizeReset}
                            >
                              <Text
                                style={[
                                  styles.metricValue,
                                  {
                                    color:
                                      effectiveWordSpacing === DEFAULT_READER_WORD_SPACING
                                        ? palette.fg
                                        : configAccent,
                                  },
                                ]}
                              >
                                {effectiveWordSpacing > 0
                                  ? `+${effectiveWordSpacing}%`
                                  : `${effectiveWordSpacing}%`}
                              </Text>
                            </Pressable>
                          </View>
                          <View style={styles.sliderRow}>
                            <TouchableOpacity
                              style={[
                                styles.flankBtn,
                                { opacity: effectiveWordSpacing <= MIN_READER_WORD_SPACING ? 0.3 : 1 },
                              ]}
                              disabled={effectiveWordSpacing <= MIN_READER_WORD_SPACING}
                              activeOpacity={0.6}
                              hitSlop={8}
                              onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                                applyProjectorWord(effectiveWordSpacing - 2, false);
                              }}
                              accessibilityRole="button"
                              accessibilityLabel={`${t.projectorWordsShort} −`}
                            >
                              <AppMenuIcon
                                ios="minus"
                                android="remove"
                                color={configIconMuted}
                                size={14}
                                containerSize={16}
                                weight="semibold"
                              />
                            </TouchableOpacity>
                            <LiquidGlassSlider
                              value={effectiveWordSpacing}
                              min={MIN_READER_WORD_SPACING}
                              max={MAX_READER_WORD_SPACING}
                              step={1}
                              onChange={(val) => applyProjectorWord(val, true)}
                              scheme={palette.dark ? 'dark' : 'light'}
                              accentColor={configAccent}
                              trackMaxTint={configTrackMaxTint}
                              isIOS={Platform.OS === 'ios'}
                            />
                            <TouchableOpacity
                              style={[
                                styles.flankBtn,
                                { opacity: effectiveWordSpacing >= MAX_READER_WORD_SPACING ? 0.3 : 1 },
                              ]}
                              disabled={effectiveWordSpacing >= MAX_READER_WORD_SPACING}
                              activeOpacity={0.6}
                              hitSlop={8}
                              onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                                applyProjectorWord(effectiveWordSpacing + 2, false);
                              }}
                              accessibilityRole="button"
                              accessibilityLabel={`${t.projectorWordsShort} +`}
                            >
                              <AppMenuIcon
                                ios="plus"
                                android="add"
                                color={configAccent}
                                size={14}
                                containerSize={16}
                                weight="semibold"
                              />
                            </TouchableOpacity>
                          </View>
                        </View>

                        {/* Margins Slider */}
                        <View style={styles.metricRowBlock}>
                          <View style={styles.metricHeaderRow}>
                            <Text style={[styles.metricLabel, { color: palette.muted }]} numberOfLines={1}>
                              {t.projectorMarginsShort}
                            </Text>
                            <Pressable
                              onPress={() => {
                                if (effectiveMarginOffset === DEFAULT_READER_MARGIN_OFFSET) return;
                                Haptics.haptic.selection();
                                lastHapticMarginRef.current = Math.round(DEFAULT_READER_MARGIN_OFFSET / 5);
                                setReaderMarginOffset(DEFAULT_READER_MARGIN_OFFSET);
                              }}
                              hitSlop={8}
                              accessibilityRole="button"
                              accessibilityLabel={t.textSizeReset}
                            >
                              <Text
                                style={[
                                  styles.metricValue,
                                  {
                                    color:
                                      effectiveMarginOffset === DEFAULT_READER_MARGIN_OFFSET
                                        ? palette.fg
                                        : configAccent,
                                  },
                                ]}
                              >
                                {effectiveMarginOffset > 0
                                  ? `+${effectiveMarginOffset}%`
                                  : `${effectiveMarginOffset}%`}
                              </Text>
                            </Pressable>
                          </View>
                          <View style={styles.sliderRow}>
                            <TouchableOpacity
                              style={[
                                styles.flankBtn,
                                { opacity: effectiveMarginOffset <= MIN_READER_MARGIN_OFFSET ? 0.3 : 1 },
                              ]}
                              disabled={effectiveMarginOffset <= MIN_READER_MARGIN_OFFSET}
                              activeOpacity={0.6}
                              hitSlop={8}
                              onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                                applyProjectorMargin(effectiveMarginOffset - 5, false);
                              }}
                              accessibilityRole="button"
                              accessibilityLabel={`${t.projectorMarginsShort} −`}
                            >
                              <AppMenuIcon
                                ios="minus"
                                android="remove"
                                color={configIconMuted}
                                size={14}
                                containerSize={16}
                                weight="semibold"
                              />
                            </TouchableOpacity>
                            <LiquidGlassSlider
                              value={effectiveMarginOffset}
                              min={MIN_READER_MARGIN_OFFSET}
                              max={MAX_READER_MARGIN_OFFSET}
                              step={5}
                              onChange={(val) => applyProjectorMargin(val, true)}
                              scheme={palette.dark ? 'dark' : 'light'}
                              accentColor={configAccent}
                              trackMaxTint={configTrackMaxTint}
                              isIOS={Platform.OS === 'ios'}
                            />
                            <TouchableOpacity
                              style={[
                                styles.flankBtn,
                                { opacity: effectiveMarginOffset >= MAX_READER_MARGIN_OFFSET ? 0.3 : 1 },
                              ]}
                              disabled={effectiveMarginOffset >= MAX_READER_MARGIN_OFFSET}
                              activeOpacity={0.6}
                              hitSlop={8}
                              onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                                applyProjectorMargin(effectiveMarginOffset + 5, false);
                              }}
                              accessibilityRole="button"
                              accessibilityLabel={`${t.projectorMarginsShort} +`}
                            >
                              <AppMenuIcon
                                ios="plus"
                                android="add"
                                color={configAccent}
                                size={14}
                                containerSize={16}
                                weight="semibold"
                              />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </ScrollView>
                  )}
                </GlassSurface>
              ) : null}

              {/* Inline Floating Eye / Display Visibility Card (hides title, stanza cue, progress, watermark, whisper, blank screen) */}
              {displayConfigOpen ? (
                <GlassSurface
                  forceDark={palette.dark}
                  stableBackdrop
                  intensity={86}
                  glassEffectStyle="regular"
                  tonalColor={palette.glassTonal}
                  style={[
                    styles.textConfigCard,
                    {
                      borderColor: palette.border,
                      marginBottom: 0,
                      maxHeight: isLandscape ? 236 : 420,
                    },
                  ]}
                >
                  <View style={styles.textConfigHeader}>
                    <View style={styles.textConfigHeaderLeft}>
                      <GlassCloseButton
                        onPress={() => setDisplayConfigOpen(false)}
                        accessibilityLabel={t.close}
                        size={34}
                        forceDark={palette.dark}
                      />
                      <Text style={[styles.textConfigTitle, { color: palette.fg }]} numberOfLines={1}>
                        {t.projectorDisplayTitle}
                      </Text>
                    </View>
                    <TouchableOpacity
                      disabled={!(blank || hasCustomProjectorDisplayPrefs(displayPrefs))}
                      activeOpacity={0.6}
                      hitSlop={10}
                      onPress={() => {
                        Haptics.haptic.selection();
                        setBlank(false);
                        patchDisplayPrefs({
                          showHeader: DEFAULT_PROJECTOR_DISPLAY_PREFS.showHeader,
                          showStanzaLabel: DEFAULT_PROJECTOR_DISPLAY_PREFS.showStanzaLabel,
                          showProgress: DEFAULT_PROJECTOR_DISPLAY_PREFS.showProgress,
                          showWatermark: DEFAULT_PROJECTOR_DISPLAY_PREFS.showWatermark,
                          showNextWhisper: DEFAULT_PROJECTOR_DISPLAY_PREFS.showNextWhisper,
                          autoHideControls: DEFAULT_PROJECTOR_DISPLAY_PREFS.autoHideControls,
                        });
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={t.textSizeReset}
                      style={{
                        opacity: blank || hasCustomProjectorDisplayPrefs(displayPrefs) ? 1 : 0.35,
                      }}
                    >
                      <Text style={[styles.resetWord, { color: configAccent }]}>
                        {t.textSizeReset}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.configDivider, { backgroundColor: palette.border }]} />

                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.popoverScrollContent}
                    nestedScrollEnabled
                  >
                    {/* Hero Quick Blackout Pill (1-tap blank screen during prayer / sermon) */}
                    <TouchableOpacity
                      onPress={() => {
                        Haptics.haptic.selection();
                        setBlank((b) => !b);
                      }}
                      accessibilityRole="switch"
                      accessibilityState={{ checked: blank }}
                      style={[
                        styles.blankHeroPill,
                        {
                          backgroundColor: blank ? palette.chipActiveBg : palette.chipBg,
                          borderColor: blank ? palette.chipActiveBg : palette.border,
                        },
                      ]}
                    >
                      <AppMenuIcon
                        ios={blank ? 'eye' : 'eye.slash'}
                        android={blank ? 'visibility' : 'visibility-off'}
                        size={16}
                        containerSize={18}
                        weight="semibold"
                        color={blank ? palette.chipActiveFg : palette.fg}
                      />
                      <Text
                        style={[
                          styles.blankHeroText,
                          { color: blank ? palette.chipActiveFg : palette.fg },
                        ]}
                      >
                        {blank ? t.projectorShowLyrics : t.projectorHideLyrics}
                      </Text>
                    </TouchableOpacity>

                    {/* Granular Visibility Switches */}
                    <View style={[styles.displaySwitchesCard, { backgroundColor: palette.chipBg, borderColor: palette.border }]}>
                      {(
                        [
                          { key: 'showHeader' as const, label: t.projectorShowHeader, ios: 'textformat.abc', android: 'title' },
                          { key: 'showStanzaLabel' as const, label: t.projectorShowStanzaLabel, ios: 'number', android: 'format-list-numbered' },
                          { key: 'showProgress' as const, label: t.projectorShowProgress, ios: 'chart.bar.xaxis', android: 'linear-scale' },
                          { key: 'showWatermark' as const, label: t.projectorShowWatermark, ios: 'signature', android: 'branding-watermark' },
                          { key: 'showNextWhisper' as const, label: t.projectorShowNextWhisper, ios: 'text.line.first.and.arrowtriangle.forward', android: 'queue-music' },
                          { key: 'autoHideControls' as const, label: t.projectorAutoHideControls, ios: 'timer', android: 'timer' },
                        ] as const
                      ).map((row, rIdx, arr) => {
                        const checked = displayPrefs[row.key];
                        return (
                          <React.Fragment key={row.key}>
                            <Pressable
                              accessibilityRole="switch"
                              accessibilityState={{ checked }}
                              onPress={() => {
                                Haptics.haptic.selection();
                                patchDisplayPrefs({ [row.key]: !checked });
                              }}
                              style={styles.displaySwitchRow}
                            >
                              <View style={styles.displaySwitchLeft}>
                                <AppMenuIcon
                                  ios={row.ios}
                                  android={row.android}
                                  size={15}
                                  containerSize={18}
                                  weight="medium"
                                  color={checked ? palette.accent : palette.muted}
                                />
                                <Text
                                  style={[styles.displaySwitchLabel, { color: palette.fg }]}
                                  numberOfLines={1}
                                >
                                  {row.label}
                                </Text>
                              </View>
                              <Switch
                                value={checked}
                                onValueChange={(nextVal) => {
                                  Haptics.haptic.selection();
                                  patchDisplayPrefs({ [row.key]: nextVal });
                                }}
                                trackColor={{
                                  false: palette.dark
                                    ? 'rgba(255,255,255,0.20)'
                                    : 'rgba(23,18,17,0.16)',
                                  true: palette.dark ? '#9E2F34' : '#6E1619',
                                }}
                                thumbColor="#FFFFFF"
                              />
                            </Pressable>
                            {rIdx < arr.length - 1 ? (
                              <View style={[styles.displayRowDivider, { backgroundColor: palette.border }]} />
                            ) : null}
                          </React.Fragment>
                        );
                      })}
                    </View>
                  </ScrollView>
                </GlassSurface>
              ) : null}

              {!textConfigOpen && !displayConfigOpen ? (
                <GlassSurface
                  forceDark={palette.dark}
                  stableBackdrop
                  intensity={86}
                  glassEffectStyle="regular"
                  tonalColor={palette.glassTonal}
                  style={[
                    styles.toolbar,
                    {
                      borderColor: palette.border,
                    },
                  ]}
                >
                {/* Operator-Only Next Stanza Whisper (never sent to external display) */}
                {activeStanzas.length > 1 && displayPrefs.showNextWhisper ? (
                  <View style={[styles.whisperRow, { borderBottomColor: palette.border }]}>
                    <Text style={[styles.whisperTag, { color: palette.accent }]}>
                      {nextStanza ? t.projectorNextPreview : t.projectorLastStanza}
                    </Text>
                    {nextStanza ? (
                      <Text
                        numberOfLines={1}
                        style={[styles.whisperText, { color: palette.muted }]}
                      >
                        {`${
                          nextStanza.isCoro
                            ? nextStanza.coroLabel || t.projectorChorus
                            : t.projectorStanza.replace('{n}', String(nextStanza.verseNum))
                        } — ${nextStanza.text.split('\n')[0] ?? ''}`}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                {/* Row 1: Prev + Centered Stanza Pills + Next */}
                <View style={styles.stanzaRow}>
                  <TouchableOpacity
                    style={[styles.navArrowBtn, { backgroundColor: palette.chipBg, opacity: index <= 0 ? 0.3 : 1 }]}
                    disabled={index <= 0}
                    onPress={() => goToSlide(index - 1)}
                    accessibilityRole="button"
                    accessibilityLabel={t.projectorPrev}
                  >
                    <AppMenuIcon ios="chevron.left" android="chevron-left" size={16} containerSize={18} weight="semibold" color={palette.fg} />
                  </TouchableOpacity>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipsScroll}
                    style={{ flex: 1 }}
                  >
                    {activeStanzas.map((s, idx) => {
                      const active = idx === index;
                      const chipLabel = s.isCoro ? 'C' : String(s.verseNum);
                      return (
                        <TouchableOpacity
                          key={`stanza-chip-${idx}`}
                          style={[
                            styles.stanzaChip,
                            {
                              backgroundColor: active
                                ? palette.chipActiveBg
                                : s.isCoro
                                  ? palette.accentSoft
                                  : palette.chipBg,
                            },
                          ]}
                          onPress={() => goToSlide(idx)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          accessibilityLabel={
                            s.isCoro
                              ? t.projectorChorus
                              : t.projectorStanza.replace('{n}', String(s.verseNum))
                          }
                        >
                          <Text
                            style={[
                              styles.stanzaChipText,
                              {
                                color: active
                                  ? palette.chipActiveFg
                                  : s.isCoro
                                    ? palette.accent
                                    : palette.fg,
                              },
                            ]}
                          >
                            {chipLabel}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>

                  <TouchableOpacity
                    style={[
                      styles.navArrowBtn,
                      {
                        backgroundColor: palette.chipBg,
                        opacity: index >= activeStanzas.length - 1 ? 0.3 : 1,
                      },
                    ]}
                    disabled={index >= activeStanzas.length - 1}
                    onPress={() => goToSlide(index + 1)}
                    accessibilityRole="button"
                    accessibilityLabel={t.projectorNext}
                  >
                    <AppMenuIcon ios="chevron.right" android="chevron-right" size={16} containerSize={18} weight="semibold" color={palette.fg} />
                  </TouchableOpacity>
                </View>

                {/* Row 2: 5 Balanced Edge-to-Edge Dock Tiles (Configure Text · Jump Hymn · Rotate · Display Eye · Hide) */}
                <View style={styles.dockActionsBar}>
                  <TouchableOpacity
                    style={[
                      styles.dockActionTile,
                      { backgroundColor: textConfigOpen ? palette.chipActiveBg : palette.chipBg },
                    ]}
                    onPress={() => {
                      Haptics.haptic.selection();
                      setJumpOpen(false);
                      setDisplayConfigOpen(false);
                      setAdvancedTextOpen(false);
                      setTextConfigOpen((v) => !v);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: textConfigOpen }}
                    accessibilityLabel={t.textConfigTitle}
                  >
                    <AppMenuIcon
                      ios="textformat.size"
                      android="format-size"
                      size={17}
                      containerSize={19}
                      weight="semibold"
                      color={textConfigOpen ? palette.chipActiveFg : palette.fg}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.dockActionTile, { backgroundColor: palette.chipBg }]}
                    onPress={() => {
                      Haptics.haptic.selection();
                      setTextConfigOpen(false);
                      setDisplayConfigOpen(false);
                      setJumpOpen(true);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t.projectorJumpTitle}
                  >
                    <AppMenuIcon ios="magnifyingglass" android="search" size={17} containerSize={19} weight="medium" color={palette.fg} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.dockActionTile,
                      { backgroundColor: isLandscape ? palette.chipActiveBg : palette.chipBg },
                    ]}
                    onPress={handleToggleOrientation}
                    accessibilityRole="button"
                    accessibilityLabel={t.projectorRotate}
                  >
                    <AppMenuIcon
                      ios="rotate.right"
                      android="screen-rotation"
                      size={17}
                      containerSize={19}
                      weight="medium"
                      color={isLandscape ? palette.chipActiveFg : palette.fg}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.dockActionTile,
                      {
                        backgroundColor:
                          displayConfigOpen || blank ? palette.chipActiveBg : palette.chipBg,
                      },
                    ]}
                    onPress={() => {
                      Haptics.haptic.selection();
                      setJumpOpen(false);
                      setTextConfigOpen(false);
                      setDisplayConfigOpen((v) => !v);
                    }}
                    onLongPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      setDisplayConfigOpen(false);
                      setBlank((b) => !b);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: displayConfigOpen }}
                    accessibilityLabel={t.projectorDisplayTitle}
                  >
                    <AppMenuIcon
                      ios={blank ? 'eye.slash' : 'eye'}
                      android={blank ? 'visibility-off' : 'visibility'}
                      size={17}
                      containerSize={19}
                      weight="medium"
                      color={displayConfigOpen || blank ? palette.chipActiveFg : palette.fg}
                    />
                    {!displayConfigOpen && !blank && hasCustomProjectorDisplayPrefs(displayPrefs) ? (
                      <View
                        style={[styles.eyeActiveDot, { backgroundColor: palette.accent }]}
                      />
                    ) : null}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.dockActionTile, { backgroundColor: palette.chipBg }]}
                    onPress={() => {
                      Haptics.haptic.selection();
                      setTextConfigOpen(false);
                      setDisplayConfigOpen(false);
                      setControlsVisible(false);
                      triggerTapHint();
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t.projectorHideControls}
                  >
                    <AppMenuIcon ios="chevron.down" android="keyboard-arrow-down" size={18} containerSize={19} weight="semibold" color={palette.fg} />
                  </TouchableOpacity>
                </View>
              </GlassSurface>
              ) : null}
            </Animated.View>

          {/* Quick Hymn Jump Overlay (switches projected hymn with zero AirPlay/HDMI drop) */}
          {jumpOpen ? (
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.jumpOverlay}
            >
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={() => setJumpOpen(false)}
              />
              <GlassSurface
                forceDark={palette.dark}
                stableBackdrop
                intensity={88}
                glassEffectStyle="regular"
                tonalColor={palette.glassTonal}
                style={[
                  styles.jumpCard,
                  {
                    marginTop: topPad + 12,
                    borderColor: palette.border,
                  },
                ]}
              >
                <View style={[styles.jumpHeader, { borderBottomColor: palette.border }]}>
                  <AppMenuIcon ios="magnifyingglass" android="search" size={17} containerSize={20} weight="medium" color={palette.muted} />
                  <TextInput
                    autoFocus
                    value={jumpQuery}
                    onChangeText={setJumpQuery}
                    placeholder={t.projectorJumpPlaceholder}
                    placeholderTextColor={palette.muted}
                    returnKeyType="go"
                    onSubmitEditing={() => {
                      if (jumpMatches[0]) handleSelectJumpHymn(jumpMatches[0]);
                    }}
                    style={[styles.jumpInput, { color: palette.fg }]}
                  />
                  <GlassCloseButton
                    onPress={() => setJumpOpen(false)}
                    accessibilityLabel={t.close}
                    size={30}
                    forceDark={palette.dark}
                  />
                </View>

                <FlatList
                  data={jumpMatches}
                  keyExtractor={(item) => String(item.id)}
                  keyboardShouldPersistTaps="handled"
                  style={styles.jumpList}
                  ListEmptyComponent={
                    <Text style={[styles.jumpEmpty, { color: palette.muted }]}>
                      {t.projectorJumpEmpty}
                    </Text>
                  }
                  renderItem={({ item }) => {
                    const isCur = String(item.id) === String(activeHymn.id);
                    return (
                      <TouchableOpacity
                        style={[
                          styles.jumpRow,
                          isCur && { backgroundColor: palette.accentSoft },
                        ]}
                        onPress={() => handleSelectJumpHymn(item)}
                      >
                        <Text style={[styles.jumpNum, { color: palette.accent }]}>
                          {String(item.id).startsWith('E') ? `E${item.number}` : `#${item.number}`}
                        </Text>
                        <Text
                          style={[styles.jumpTitle, { color: palette.fg }]}
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                      </TouchableOpacity>
                    );
                  }}
                />
              </GlassSurface>
            </KeyboardAvoidingView>
          ) : null}
        </View>
      </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  outerViewport: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  root: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  progressTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
    zIndex: 20,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 6,
    zIndex: 10,
  },
  topRightPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  externalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(52,199,89,0.18)',
  },
  externalDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34C759',
  },
  externalLabel: {
    ...fonts.sansSemiBold,
    fontSize: 11,
    color: '#34C759',
  },
  counterPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  counterText: {
    ...fonts.sansSemiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  stageInner: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  openingHeaderBlock: {
    width: '100%',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  hymnNumberEyebrow: {
    ...fonts.sansBold,
    fontSize: 11,
    letterSpacing: 2.4,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  hymnTitleMain: {
    fontSize: 23,
    lineHeight: 28,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  openingTitleRule: {
    width: 32,
    height: StyleSheet.hairlineWidth,
    marginTop: 6,
    opacity: 0.9,
  },
  runningHeaderText: {
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
    paddingHorizontal: 14,
    maxWidth: '92%',
    opacity: 0.72,
    marginBottom: 2,
  },
  runningHeaderNum: {
    ...fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  stanzaCueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 6,
  },
  stanzaCueHairline: {
    width: 20,
    height: StyleSheet.hairlineWidth,
  },
  stanzaCueText: {
    ...fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 2.4,
    textTransform: 'uppercase',
  },
  lyricsBlockFull: {
    width: '100%',
  },
  lyricsBlockCentered: {
    alignSelf: 'center',
    alignItems: 'flex-start',
    maxWidth: '100%',
  },
  lyricsText: {
    textAlign: 'center',
    paddingHorizontal: 6,
    width: '100%',
  },
  lyricsLineCenteredBlock: {
    textAlign: 'left',
    maxWidth: '100%',
  },
  brandingRow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
    zIndex: 6,
  },
  brandingText: {
    ...fonts.sansMedium,
    fontSize: 11,
    letterSpacing: 0.4,
    opacity: 0.55,
  },
  tapHintWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 15,
  },
  tapHintPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tapHintText: {
    ...fonts.sansSemiBold,
    fontSize: 12,
  },
  toolbarWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    paddingTop: 6,
    zIndex: 12,
  },
  toolbar: {
    borderRadius: 24,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 8,
  },
  whisperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingBottom: 6,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  whisperTag: {
    ...fonts.sansBold,
    fontSize: 10,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  whisperText: {
    ...fonts.sansMedium,
    fontSize: 11.5,
    flexShrink: 1,
  },
  stanzaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 2,
    alignItems: 'center',
  },
  stanzaChip: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stanzaChipText: {
    ...fonts.sansBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  dockActionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dockActionTile: {
    flex: 1,
    height: 38,
    borderRadius: 12,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  eyeActiveDot: {
    position: 'absolute',
    top: 6,
    right: 8,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  textConfigCard: {
    marginBottom: 8,
    borderRadius: 24,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 12,
    gap: 9,
    overflow: 'hidden',
  },
  configDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  compactConfigBody: {
    gap: 9,
    paddingBottom: 0,
  },
  fontTilesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  quickFontTile: {
    flex: 1,
    height: 60,
    borderRadius: 14,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 3,
  },
  quickFontSample: {
    fontSize: 22,
    lineHeight: 25,
    letterSpacing: -0.3,
  },
  quickFontLabel: {
    ...fonts.sansMedium,
    fontSize: 11.5,
    lineHeight: 14,
    letterSpacing: -0.1,
  },
  metricRowBlock: {
    gap: 4,
  },
  metricHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    minHeight: 20,
  },
  metricLabel: {
    ...fonts.sansMedium,
    fontSize: 12.5,
  },
  metricInlineRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 20,
  },
  metricValue: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  metricUnit: {
    ...fonts.sansMedium,
    fontSize: 11.5,
  },
  autoChip: {
    height: 22,
    paddingHorizontal: 8,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  autoChipText: {
    ...fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.1,
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 32,
  },
  flankBtn: {
    width: 26,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customizeMoreBtn: {
    height: 36,
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14,
  },
  customizeMoreText: {
    ...fonts.sansSemiBold,
    fontSize: 14,
    letterSpacing: -0.15,
  },
  popoverScrollContent: {
    gap: 10,
    paddingBottom: 4,
  },
  fontGrid3x3: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  fontGridTile: {
    width: '31.5%',
    flexGrow: 1,
    height: 58,
    borderRadius: 14,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 5,
  },
  headerBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textConfigHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  resetWord: {
    ...fonts.sansMedium,
    fontSize: 14.5,
  },
  configChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  alignSegGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 11,
    padding: 3,
    gap: 2,
  },
  alignSegBtn: {
    flex: 1,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  alignSegText: {
    ...fonts.sansSemiBold,
    fontSize: 11,
  },
  quickTogglePill: {
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 11,
    borderWidth: 1.25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTogglePillText: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
    letterSpacing: -0.1,
  },
  advancedToggleBtn: {
    height: 36,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  advancedToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  advancedToggleLabel: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
  },
  advancedSlidersWrap: {
    gap: 8,
  },
  displayResetText: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
  },
  blankHeroPill: {
    height: 36,
    borderRadius: 12,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  blankHeroText: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  displaySwitchesCard: {
    borderRadius: 14,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  displaySwitchRow: {
    minHeight: 40,
    paddingHorizontal: 11,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  displaySwitchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
    minWidth: 0,
  },
  displaySwitchLabel: {
    ...fonts.sansMedium,
    fontSize: 13.5,
    flexShrink: 1,
  },
  displayRowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 38,
    marginRight: 10,
  },
  textConfigHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  textConfigTitle: {
    ...fonts.sansSemiBold,
    fontSize: 17,
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  textConfigHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  boldPillBtn: {
    width: 36,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boldPillText: {
    ...fonts.sansBold,
    fontSize: 14,
  },
  configTilesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 6,
  },
  configFontAa: {
    fontSize: 19,
    lineHeight: 22,
  },
  configThemeTile: {
    flex: 1,
    height: 50,
    borderRadius: 13,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 3,
  },
  configTileLbl: {
    ...fonts.sansMedium,
    fontSize: 10.5,
  },
  configMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  configMetricPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  fontStepBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fontPxLabel: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
    minWidth: 24,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  leadingLabel: {
    ...fonts.sansSemiBold,
    fontSize: 12,
    minWidth: 38,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  autoBtn: {
    paddingHorizontal: 8,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoBtnText: {
    ...fonts.sansSemiBold,
    fontSize: 11,
  },
  swatchDot: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    borderWidth: StyleSheet.hairlineWidth,
  },
  jumpOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    paddingHorizontal: 16,
    zIndex: 30,
  },
  jumpCard: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '68%',
    borderRadius: 22,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  jumpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  jumpInput: {
    flex: 1,
    ...fonts.sansMedium,
    fontSize: 15,
    paddingVertical: 4,
  },
  jumpList: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  jumpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderRadius: 12,
  },
  jumpNum: {
    ...fonts.sansBold,
    fontSize: 12.5,
    minWidth: 42,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  jumpTitle: {
    ...fonts.sansMedium,
    fontSize: 14.5,
    flex: 1,
  },
  jumpEmpty: {
    ...fonts.sansMedium,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 20,
  },
});
