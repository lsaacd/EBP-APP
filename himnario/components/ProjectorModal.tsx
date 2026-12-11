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
 * - Pure 90deg view transform for landscape on iOS (never calls ScreenOrientation.lockAsync on iOS)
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
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as Haptics from '../utils/haptics';
import { useLanguage } from '../context/LanguageContext';
import { useTheme, type ReaderFontStyle } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { getReaderFonts } from '../theme/fonts';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import AppMenuIcon from './AppMenuIcon';
import GlassCloseButton from './GlassCloseButton';
import GlassSurface from './GlassSurface';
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

function parseHymnStanzas(lyrics: string | undefined, hymnLanguage: 'es' | 'en'): ProjectorStanza[] {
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
  const { t, language, hymnLanguage } = useLanguage();
  const displayHymnLang: 'es' | 'en' = language === 'en' ? 'en' : hymnLanguage;
  const { readerFontStyle, readerBoldText, setReaderFontStyle, setReaderBoldText } = useTheme();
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
  const activeStanzas = overrideHymn?.stanzas ?? stanzas;

  const [index, setIndex] = useState(0);
  const [blank, setBlank] = useState(false);
  const [themeKey, setThemeKey] = useState<ProjectorThemeKey>(
    initialDarkMode ? 'obsidiana' : 'marfil',
  );
  const [controlsVisible, setControlsVisible] = useState(true);
  const [manualFont, setManualFont] = useState<number | null>(null);
  const [projectorLeading, setProjectorLeading] = useState(1.42);
  const [textConfigOpen, setTextConfigOpen] = useState(false);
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
  initialDarkModeRef.current = initialDarkMode;

  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const controlsAnim = useRef(new Animated.Value(1)).current;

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

  const scheduleAutoHide = useCallback(() => {
    clearAutoHide();
    if (!visible || jumpOpen || textConfigOpen) return;
    autoHideTimer.current = setTimeout(() => {
      setControlsVisible(false);
    }, AUTO_HIDE_MS);
  }, [clearAutoHide, jumpOpen, textConfigOpen, visible]);

  // Android orientation management only; iOS uses pure 90deg view transform (never ScreenOrientation.lockAsync on iOS)
  useEffect(() => {
    if (Platform.OS !== 'android') {
      if (!visible) setManualLandscape(false);
      return;
    }
    clearOrientationUnlockTimer();
    if (visible) {
      ScreenOrientation.unlockAsync().catch(() => {});
    } else {
      setManualLandscape(false);
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    }
    return () => {
      clearOrientationUnlockTimer();
      if (visible) {
        ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
      }
    };
  }, [clearOrientationUnlockTimer, visible]);

  // Initialize state cleanly whenever opened
  useEffect(() => {
    if (visible) {
      setOverrideHymn(null);
      setIndex(0);
      setBlank(false);
      setControlsVisible(true);
      controlsAnim.setValue(1);
      setManualFont(null);
      setProjectorLeading(1.42);
      setTextConfigOpen(false);
      setManualLandscape(false);
      setJumpOpen(false);
      setJumpQuery('');
      AsyncStorage.getItem(THEME_STORAGE_KEY)
        .then((stored) => {
          if (stored && PROJECTOR_THEMES.some((p) => p.key === stored)) {
            setThemeKey(stored as ProjectorThemeKey);
          } else {
            setThemeKey(initialDarkModeRef.current ? 'obsidiana' : 'marfil');
          }
        })
        .catch(() => {
          setThemeKey(initialDarkModeRef.current ? 'obsidiana' : 'marfil');
        });
    }
    return () => {
      if (tapHintTimer.current) clearTimeout(tapHintTimer.current);
      clearAutoHide();
    };
  }, [visible, hymn.id, clearAutoHide]);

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
    if (visible && controlsVisible && !jumpOpen && !textConfigOpen) {
      scheduleAutoHide();
    } else {
      clearAutoHide();
    }
    return clearAutoHide;
  }, [visible, controlsVisible, jumpOpen, textConfigOpen, scheduleAutoHide, clearAutoHide]);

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
  const useTransformLandscape = manualLandscape && !isNativeLandscape;

  const handleToggleOrientation = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    clearOrientationUnlockTimer();
    scheduleAutoHide();
    if (isLandscape) {
      setManualLandscape(false);
      if (Platform.OS === 'android') {
        try {
          await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
          orientationUnlockTimerRef.current = setTimeout(() => {
            orientationUnlockTimerRef.current = null;
            if (visible) ScreenOrientation.unlockAsync().catch(() => {});
          }, 800);
        } catch {}
      }
    } else {
      setManualLandscape(true);
      if (Platform.OS === 'android') {
        try {
          await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
        } catch {}
      }
    }
  }, [clearOrientationUnlockTimer, isLandscape, scheduleAutoHide, visible]);

  const handleClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    clearOrientationUnlockTimer();
    clearAutoHide();
    setManualLandscape(false);
    setJumpOpen(false);
    setTextConfigOpen(false);
    if (Platform.OS === 'android') {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    }
    const jumpedId = overrideHymn && String(overrideHymn.hymn.id) !== String(hymn.id)
      ? String(overrideHymn.hymn.id)
      : null;
    onClose();
    if (jumpedId && onSelectHymn) {
      onSelectHymn(jumpedId);
    }
  }, [clearAutoHide, clearOrientationUnlockTimer, hymn.id, onClose, onSelectHymn, overrideHymn]);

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
          if (jumpOpen || textConfigOpen) return false;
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
    [goToSlide, index, jumpOpen, textConfigOpen, useTransformLandscape],
  );

  const currentStanza = activeStanzas[index] ?? activeStanzas[0];
  const nextStanza = activeStanzas[index + 1] ?? null;

  // Smart auto-fit font sizing based on stage area and stanza line count/length
  const autoFontSize = useMemo(() => {
    if (!currentStanza) return 28;
    const lines = currentStanza.text.split('\n').filter(Boolean);
    const lineCount = Math.max(lines.length, 3);
    const maxLineLen = Math.max(...lines.map((l) => l.length), 16);
    // Stage fills the entire viewport so lyrics never shift when floating controls fade out
    const usableH = Math.max(180, stageLayout.height - (isLandscape ? 196 : 264));
    const usableW = Math.max(220, stageLayout.width - 48);
    const byHeight = Math.floor(usableH / (lineCount * 1.56));
    const byWidth = Math.floor(usableW / (maxLineLen * 0.56));
    return Math.max(18, Math.min(isLandscape ? 54 : 44, byHeight, byWidth));
  }, [currentStanza, isLandscape, stageLayout.height, stageLayout.width]);

  const effectiveFontSize = manualFont ?? autoFontSize;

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
      header: `${hymnPrefix} ${activeHymn.number} · ${activeHymn.title}`,
      stanzaLabel: stanzaBadge,
      lyrics: currentStanza.text,
      isCoro: currentStanza.isCoro,
      dark: palette.dark,
      blank,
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
    if (textConfigOpen) {
      Haptics.haptic.selection();
      setTextConfigOpen(false);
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

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="fullScreen"
      statusBarTranslucent
      supportedOrientations={['portrait']}
      onRequestClose={handleClose}
    >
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
          {!blank ? (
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
              style={[styles.stage, { paddingTop: topPad + 20, paddingBottom: bottomPad + 76 }]}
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
                  {index === 0 ? (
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
                  )}

                  {/* Borderless Editorial Stanza Cue (no pill container) */}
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

                  {/* Lyrics Canvas inheriting active Personalizar Texto font */}
                  <Text
                    style={[
                      styles.lyricsText,
                      currentStanza.isCoro ? readerFonts.coro : readerFonts.lyric,
                      {
                        color: palette.fg,
                        fontSize: effectiveFontSize,
                        lineHeight: Math.round(effectiveFontSize * projectorLeading),
                      },
                    ]}
                  >
                    {currentStanza.text}
                  </Text>
                </Animated.View>
              ) : null}
            </Pressable>
          </View>

          {/* Subtle Sanctuary Watermark (smoothly revealed as controls fade away) */}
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
              {/* Inline Floating Projector Text & Paper Configuration Card (zero AirPlay drop) */}
              {textConfigOpen ? (
                <GlassSurface
                  forceDark={palette.dark}
                  intensity={76}
                  glassEffectStyle="regular"
                  tonalColor={palette.glassTonal}
                  style={[
                    styles.textConfigCard,
                    { borderColor: palette.border },
                  ]}
                >
                  {/* Header: Title + Bold toggle + Close */}
                  <View style={styles.textConfigHeader}>
                    <Text style={[styles.textConfigTitle, { color: palette.fg }]} numberOfLines={1}>
                      {t.textConfigTitle}
                    </Text>
                    <View style={styles.textConfigHeaderRight}>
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
                            backgroundColor: readerBoldText ? palette.chipActiveBg : palette.chipBg,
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
                      <GlassCloseButton
                        onPress={() => setTextConfigOpen(false)}
                        accessibilityLabel={t.close}
                        size={28}
                        forceDark={palette.dark}
                      />
                    </View>
                  </View>

                  {/* 3 Font Style Tiles (Clásica / Moderna / Suave) */}
                  <View style={styles.configTilesRow}>
                    {(
                      [
                        { id: 'serif' as ReaderFontStyle, label: t.readerFontClassic },
                        { id: 'sans' as ReaderFontStyle, label: t.readerFontModern },
                        { id: 'rounded' as ReaderFontStyle, label: t.readerFontRounded },
                      ] as const
                    ).map((opt) => {
                      const active = readerFontStyle === opt.id;
                      const sampleFont = getReaderFonts(opt.id, readerBoldText).sample;
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          onPress={() => {
                            Haptics.haptic.selection();
                            setReaderFontStyle(opt.id);
                          }}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={[
                            styles.configFontTile,
                            {
                              backgroundColor: active ? palette.accentSoft : palette.chipBg,
                              borderColor: active ? palette.accent : palette.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.configFontAa,
                              sampleFont,
                              { color: active ? palette.accent : palette.fg },
                            ]}
                          >
                            Aa
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.configTileLbl,
                              { color: active ? palette.fg : palette.muted },
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* 4 Labeled Paper Theme Tiles (Obsidiana / Pizarra / Sepia / Marfil) */}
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
                              backgroundColor: active ? palette.accentSoft : palette.chipBg,
                              borderColor: active ? palette.accent : palette.border,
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

                  {/* Size & Line Spacing Controls Row */}
                  <View style={styles.configMetricsRow}>
                    {/* Font Size (- 25 + Auto) */}
                    <View style={[styles.configMetricPill, { flex: 1.35, backgroundColor: palette.chipBg }]}>
                      <TouchableOpacity
                        style={styles.fontStepBtn}
                        onPress={() => {
                          Haptics.haptic.selection();
                          setManualFont(Math.max(16, effectiveFontSize - 3));
                        }}
                        accessibilityLabel={t.textSizeDecrease}
                      >
                        <AppMenuIcon ios="minus" android="remove" size={14} containerSize={16} weight="semibold" color={palette.fg} />
                      </TouchableOpacity>

                      <Text style={[styles.fontPxLabel, { color: palette.fg }]} numberOfLines={1}>
                        {Math.round(effectiveFontSize)}
                      </Text>

                      <TouchableOpacity
                        style={styles.fontStepBtn}
                        onPress={() => {
                          Haptics.haptic.selection();
                          setManualFont(Math.min(64, effectiveFontSize + 3));
                        }}
                        accessibilityLabel={t.textSizeIncrease}
                      >
                        <AppMenuIcon ios="plus" android="add" size={14} containerSize={16} weight="semibold" color={palette.fg} />
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.autoBtn,
                          manualFont === null && { backgroundColor: palette.chipActiveBg },
                        ]}
                        onPress={() => {
                          Haptics.haptic.selection();
                          setManualFont(null);
                        }}
                      >
                        <Text
                          style={[
                            styles.autoBtnText,
                            { color: manualFont === null ? palette.chipActiveFg : palette.fg },
                          ]}
                          numberOfLines={1}
                        >
                          {t.projectorAutoSize}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Line Spacing (- 1.42x +; tap value to reset) */}
                    <View style={[styles.configMetricPill, { backgroundColor: palette.chipBg }]}>
                      <TouchableOpacity
                        style={styles.fontStepBtn}
                        onPress={() => {
                          Haptics.haptic.selection();
                          setProjectorLeading((v) => Math.max(1.14, Math.round((v - 0.08) * 100) / 100));
                        }}
                        accessibilityLabel={t.lineSpacingDecrease}
                      >
                        <AppMenuIcon ios="minus" android="remove" size={14} containerSize={16} weight="semibold" color={palette.fg} />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => {
                          if (Math.abs(projectorLeading - 1.42) < 0.01) return;
                          Haptics.haptic.selection();
                          setProjectorLeading(1.42);
                        }}
                        accessibilityLabel={t.textSizeReset}
                      >
                        <Text
                          style={[
                            styles.leadingLabel,
                            {
                              color:
                                Math.abs(projectorLeading - 1.42) < 0.01
                                  ? palette.fg
                                  : palette.accent,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {`${projectorLeading.toFixed(2)}×`}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.fontStepBtn}
                        onPress={() => {
                          Haptics.haptic.selection();
                          setProjectorLeading((v) => Math.min(1.86, Math.round((v + 0.08) * 100) / 100));
                        }}
                        accessibilityLabel={t.lineSpacingIncrease}
                      >
                        <AppMenuIcon ios="plus" android="add" size={14} containerSize={16} weight="semibold" color={palette.fg} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </GlassSurface>
              ) : null}

              <GlassSurface
                forceDark={palette.dark}
                intensity={65}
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
                {activeStanzas.length > 1 ? (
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

                {/* Row 2: 5 Balanced Edge-to-Edge Dock Tiles (Configure Text · Jump Hymn · Rotate · Blank · Hide) */}
                <View style={styles.dockActionsBar}>
                  <TouchableOpacity
                    style={[
                      styles.dockActionTile,
                      { backgroundColor: textConfigOpen ? palette.chipActiveBg : palette.chipBg },
                    ]}
                    onPress={() => {
                      Haptics.haptic.selection();
                      setJumpOpen(false);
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
                      { backgroundColor: blank ? palette.chipActiveBg : palette.chipBg },
                    ]}
                    onPress={() => {
                      Haptics.haptic.selection();
                      setBlank((b) => !b);
                      scheduleAutoHide();
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={blank ? t.projectorShowLyrics : t.projectorHideLyrics}
                  >
                    <AppMenuIcon
                      ios={blank ? 'eye.slash' : 'eye'}
                      android={blank ? 'visibility-off' : 'visibility'}
                      size={17}
                      containerSize={19}
                      weight="medium"
                      color={blank ? palette.chipActiveFg : palette.fg}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.dockActionTile, { backgroundColor: palette.chipBg }]}
                    onPress={() => {
                      Haptics.haptic.selection();
                      setTextConfigOpen(false);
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
                intensity={78}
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
  lyricsText: {
    textAlign: 'center',
    paddingHorizontal: 6,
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
  },
  textConfigCard: {
    marginBottom: 8,
    borderRadius: 22,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 10,
  },
  textConfigHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  textConfigTitle: {
    ...fonts.sansSemiBold,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  textConfigHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  boldPillBtn: {
    width: 30,
    height: 28,
    borderRadius: 9,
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
  configFontTile: {
    flex: 1,
    height: 56,
    borderRadius: 13,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 4,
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
