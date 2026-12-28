import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useCallback,
  useMemo,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance, Platform, useColorScheme } from 'react-native';
import { lightTheme, darkTheme } from './theme';
import { isValidReaderFontStyle, type ReaderFontStyle } from './fonts';
import {
  DEFAULT_READER_REPEAT_MARK_STYLE,
  isValidRepeatMarkStyle,
  type ReaderRepeatMarkStyle,
} from '../utils/repeatMarks';

// Infer the theme type from lightTheme
type Theme = typeof lightTheme;
export type AppearanceMode = 'system' | 'light' | 'dark';
export type { ReaderFontStyle, ReaderRepeatMarkStyle };
export { DEFAULT_READER_REPEAT_MARK_STYLE };

export const DEFAULT_LINE_HEIGHT_MULTIPLIER = 1.65;
export const MIN_LINE_HEIGHT_MULTIPLIER = 0.85;
export const MAX_LINE_HEIGHT_MULTIPLIER = 2.60;
export const DEFAULT_READER_FONT_STYLE: ReaderFontStyle = 'serif';
export const DEFAULT_READER_LETTER_SPACING = 0; // percent (-10% to +20%)
export const MIN_READER_LETTER_SPACING = -10;
export const MAX_READER_LETTER_SPACING = 20;
export const DEFAULT_READER_WORD_SPACING = 0; // percent (-20% to +20%)
export const MIN_READER_WORD_SPACING = -20;
export const MAX_READER_WORD_SPACING = 20;
export const DEFAULT_READER_MARGIN_OFFSET = 0; // percent (-50% to +80% around 24pt base)
export const MIN_READER_MARGIN_OFFSET = -50;
export const MAX_READER_MARGIN_OFFSET = 80;
export type ReaderTextAlign = 'center' | 'left';
export const DEFAULT_READER_TEXT_ALIGN: ReaderTextAlign = 'center';
export const DEFAULT_READER_AUTO_FIT_WIDTH = false;
export const DEFAULT_READER_CENTER_BLOCK = false;
export type ReaderVerseNumberStyle = 'top' | 'margin';
export const DEFAULT_READER_VERSE_NUMBER_STYLE: ReaderVerseNumberStyle = 'top';
export type ReaderChorusStyle = 'match' | 'center' | 'margin';
export const DEFAULT_READER_CHORUS_STYLE: ReaderChorusStyle = 'match';
export type ReaderLandscapeSide = 'right' | 'left';
export const DEFAULT_READER_LANDSCAPE_MODE = false;
export const DEFAULT_READER_LANDSCAPE_SIDE: ReaderLandscapeSide = 'right';

interface ThemeContextType {
  theme: Theme;
  isDarkMode: boolean;
  appearanceMode: AppearanceMode;
  setAppearanceMode: (mode: AppearanceMode) => void;
  toggleTheme: () => void;
  fontSizeMultiplier: number;
  changeFontSize: (val: number) => void;
  setFontSizeMultiplier: (val: number) => void;
  lineHeightMultiplier: number;
  setLineHeightMultiplier: (val: number) => void;
  readerFontStyle: ReaderFontStyle;
  setReaderFontStyle: (style: ReaderFontStyle) => void;
  readerBoldText: boolean;
  setReaderBoldText: (bold: boolean) => void;
  readerCustomLayout: boolean;
  setReaderCustomLayout: (enabled: boolean) => void;
  readerLetterSpacing: number;
  setReaderLetterSpacing: (pct: number) => void;
  readerWordSpacing: number;
  setReaderWordSpacing: (pct: number) => void;
  readerMarginOffset: number;
  setReaderMarginOffset: (pct: number) => void;
  readerTextAlign: ReaderTextAlign;
  setReaderTextAlign: (align: ReaderTextAlign) => void;
  readerAutoFitWidth: boolean;
  setReaderAutoFitWidth: (enabled: boolean) => void;
  readerCenterBlock: boolean;
  setReaderCenterBlock: (enabled: boolean) => void;
  readerVerseNumberStyle: ReaderVerseNumberStyle;
  setReaderVerseNumberStyle: (style: ReaderVerseNumberStyle) => void;
  readerChorusStyle: ReaderChorusStyle;
  setReaderChorusStyle: (style: ReaderChorusStyle) => void;
  readerRepeatMarkStyle: ReaderRepeatMarkStyle;
  setReaderRepeatMarkStyle: (style: ReaderRepeatMarkStyle) => void;
  readerLandscapeMode: boolean;
  setReaderLandscapeMode: (enabled: boolean) => void;
  readerLandscapeSide: ReaderLandscapeSide;
  setReaderLandscapeSide: (side: ReaderLandscapeSide) => void;
  toggleReaderLandscapeSide: () => void;
  resetReaderTypography: () => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const systemColorScheme = useColorScheme();
  const [appearanceMode, setAppearanceModeState] = useState<AppearanceMode>('light');
  const [fontSizeMultiplier, setFontSizeMultiplierState] = useState(1.0);
  const [lineHeightMultiplier, setLineHeightMultiplierState] = useState(DEFAULT_LINE_HEIGHT_MULTIPLIER);
  const [readerFontStyle, setReaderFontStyleState] = useState<ReaderFontStyle>(DEFAULT_READER_FONT_STYLE);
  const [readerBoldText, setReaderBoldTextState] = useState(false);
  const [readerCustomLayout, setReaderCustomLayoutState] = useState(false);
  const [readerLetterSpacing, setReaderLetterSpacingState] = useState(DEFAULT_READER_LETTER_SPACING);
  const [readerWordSpacing, setReaderWordSpacingState] = useState(DEFAULT_READER_WORD_SPACING);
  const [readerMarginOffset, setReaderMarginOffsetState] = useState(DEFAULT_READER_MARGIN_OFFSET);
  const [readerTextAlign, setReaderTextAlignState] = useState<ReaderTextAlign>(DEFAULT_READER_TEXT_ALIGN);
  const [readerAutoFitWidth, setReaderAutoFitWidthState] = useState(DEFAULT_READER_AUTO_FIT_WIDTH);
  const [readerCenterBlock, setReaderCenterBlockState] = useState(DEFAULT_READER_CENTER_BLOCK);
  const [readerVerseNumberStyle, setReaderVerseNumberStyleState] = useState<ReaderVerseNumberStyle>(
    DEFAULT_READER_VERSE_NUMBER_STYLE,
  );
  const [readerChorusStyle, setReaderChorusStyleState] = useState<ReaderChorusStyle>(
    DEFAULT_READER_CHORUS_STYLE,
  );
  const [readerRepeatMarkStyle, setReaderRepeatMarkStyleState] = useState<ReaderRepeatMarkStyle>(
    DEFAULT_READER_REPEAT_MARK_STYLE,
  );
  const [readerLandscapeMode, setReaderLandscapeModeState] = useState<boolean>(
    DEFAULT_READER_LANDSCAPE_MODE,
  );
  const [readerLandscapeSide, setReaderLandscapeSideState] = useState<ReaderLandscapeSide>(
    DEFAULT_READER_LANDSCAPE_SIDE,
  );
  const [isLoaded, setIsLoaded] = useState(false);

  const isDarkMode =
    appearanceMode === 'system'
      ? systemColorScheme === 'dark'
      : appearanceMode === 'dark';

  // ── Load persisted settings on mount ────────────────────────────────────
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const entries = await AsyncStorage.multiGet([
          'appearanceMode',
          'isDarkMode',
          'fontSizeMultiplier',
          'lineHeightMultiplier',
          'readerFontStyle',
          'readerBoldText',
          'readerCustomLayout',
          'readerLetterSpacing',
          'readerMarginOffset',
          'readerTextAlign',
          'readerWordSpacing',
          'readerAutoFitWidth',
          'readerCenterBlock',
          'readerVerseNumberStyle',
          'readerChorusStyle',
          'readerRepeatMarkStyle',
          'readerLandscapeMode',
          'readerLandscapeSide',
        ]);
        const storedMode = entries[0]?.[1];
        const storedTheme = entries[1]?.[1];
        const storedSize = entries[2]?.[1];
        const storedLeading = entries[3]?.[1];
        const storedFontStyle = entries[4]?.[1];
        const storedBold = entries[5]?.[1];
        const storedCustomLayout = entries[6]?.[1];
        const storedLetterSpacing = entries[7]?.[1];
        const storedMarginOffset = entries[8]?.[1];
        const storedTextAlign = entries[9]?.[1];
        const storedWordSpacing = entries[10]?.[1];
        const storedAutoFitWidth = entries[11]?.[1];
        const storedCenterBlock = entries[12]?.[1];
        const storedVerseNumberStyle = entries[13]?.[1];
        const storedChorusStyle = entries[14]?.[1];
        const storedRepeatMarkStyle = entries[15]?.[1];
        const storedLandscapeMode = entries[16]?.[1];
        const storedLandscapeSide = entries[17]?.[1];

        if (storedMode === 'system' || storedMode === 'light' || storedMode === 'dark') {
          setAppearanceModeState(storedMode);
        } else if (storedTheme !== null && storedTheme !== undefined) {
          setAppearanceModeState(JSON.parse(storedTheme) ? 'dark' : 'light');
        }
        if (storedSize !== null && storedSize !== undefined) {
          const parsed = parseFloat(storedSize);
          if (!isNaN(parsed)) setFontSizeMultiplierState(parsed);
        }
        let loadedCustomLeading = false;
        if (storedLeading !== null && storedLeading !== undefined) {
          const parsedLead = parseFloat(storedLeading);
          if (Number.isFinite(parsedLead)) {
            const clampedLead = Math.min(
              MAX_LINE_HEIGHT_MULTIPLIER,
              Math.max(MIN_LINE_HEIGHT_MULTIPLIER, Math.round(parsedLead * 20) / 20),
            );
            setLineHeightMultiplierState(clampedLead);
            if (Math.abs(clampedLead - DEFAULT_LINE_HEIGHT_MULTIPLIER) >= 0.01) {
              loadedCustomLeading = true;
            }
          }
        }
        if (isValidReaderFontStyle(storedFontStyle)) {
          setReaderFontStyleState(storedFontStyle);
        } else if (storedFontStyle === 'bold') {
          setReaderFontStyleState('rounded');
        }
        if (storedBold === 'true') {
          setReaderBoldTextState(true);
        }
        if (storedCustomLayout === 'true' || storedCustomLayout === 'false') {
          setReaderCustomLayoutState(storedCustomLayout === 'true');
        } else if (loadedCustomLeading) {
          setReaderCustomLayoutState(true);
        }
        if (storedLetterSpacing !== null && storedLetterSpacing !== undefined) {
          const parsedLs = parseFloat(storedLetterSpacing);
          if (Number.isFinite(parsedLs)) {
            setReaderLetterSpacingState(
              Math.min(MAX_READER_LETTER_SPACING, Math.max(MIN_READER_LETTER_SPACING, Math.round(parsedLs))),
            );
          }
        }
        if (storedWordSpacing !== null && storedWordSpacing !== undefined) {
          const parsedWs = parseFloat(storedWordSpacing);
          if (Number.isFinite(parsedWs)) {
            setReaderWordSpacingState(
              Math.min(MAX_READER_WORD_SPACING, Math.max(MIN_READER_WORD_SPACING, Math.round(parsedWs))),
            );
          }
        }
        if (storedMarginOffset !== null && storedMarginOffset !== undefined) {
          const parsedMo = parseFloat(storedMarginOffset);
          if (Number.isFinite(parsedMo)) {
            setReaderMarginOffsetState(
              Math.min(MAX_READER_MARGIN_OFFSET, Math.max(MIN_READER_MARGIN_OFFSET, Math.round(parsedMo))),
            );
          }
        }
        if (storedTextAlign === 'center' || storedTextAlign === 'left') {
          setReaderTextAlignState(storedTextAlign);
        }
        if (storedAutoFitWidth === 'true') {
          setReaderAutoFitWidthState(true);
        }
        if (storedCenterBlock === 'true') {
          setReaderCenterBlockState(true);
        }
        if (storedVerseNumberStyle === 'top' || storedVerseNumberStyle === 'margin') {
          setReaderVerseNumberStyleState(storedVerseNumberStyle);
        }
        if (
          storedChorusStyle === 'match' ||
          storedChorusStyle === 'center' ||
          storedChorusStyle === 'margin'
        ) {
          setReaderChorusStyleState(storedChorusStyle);
        }
        if (isValidRepeatMarkStyle(storedRepeatMarkStyle)) {
          setReaderRepeatMarkStyleState(storedRepeatMarkStyle);
        }
        if (storedLandscapeMode === 'true') {
          setReaderLandscapeModeState(true);
        }
        if (storedLandscapeSide === 'left' || storedLandscapeSide === 'right') {
          setReaderLandscapeSideState(storedLandscapeSide);
        }
      } catch (e) {
        console.error('Failed to load settings', e);
      } finally {
        setIsLoaded(true);
      }
    };
    loadSettings();
  }, []);

  // ── Persist AFTER React commits — keeps the UI toggle instant ──────────
  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('appearanceMode', appearanceMode).catch(console.error);
  }, [appearanceMode, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return; // Don't persist on first load
    AsyncStorage.setItem('isDarkMode', JSON.stringify(isDarkMode)).catch(
      console.error
    );
  }, [isDarkMode, isLoaded]);

  // Sync native OS appearance (iOS UITabBarController / Android system surfaces)
  // with the user's selected mode; 'auto' restores real system dark/light tracking.
  useEffect(() => {
    if (!isLoaded || Platform.OS === 'web') return;
    try {
      Appearance.setColorScheme?.(appearanceMode === 'system' ? 'auto' : appearanceMode);
    } catch {
      // Ignore on runtimes where setColorScheme is unsupported
    }
  }, [appearanceMode, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('fontSizeMultiplier', fontSizeMultiplier.toString()).catch(
      console.error
    );
  }, [fontSizeMultiplier, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('lineHeightMultiplier', lineHeightMultiplier.toFixed(2)).catch(
      console.error
    );
  }, [lineHeightMultiplier, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerFontStyle', readerFontStyle).catch(console.error);
  }, [readerFontStyle, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerBoldText', readerBoldText ? 'true' : 'false').catch(console.error);
  }, [readerBoldText, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerCustomLayout', readerCustomLayout ? 'true' : 'false').catch(console.error);
  }, [readerCustomLayout, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerLetterSpacing', String(readerLetterSpacing)).catch(console.error);
  }, [readerLetterSpacing, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerWordSpacing', String(readerWordSpacing)).catch(console.error);
  }, [readerWordSpacing, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerMarginOffset', String(readerMarginOffset)).catch(console.error);
  }, [readerMarginOffset, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerTextAlign', readerTextAlign).catch(console.error);
  }, [readerTextAlign, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerAutoFitWidth', readerAutoFitWidth ? 'true' : 'false').catch(
      console.error,
    );
  }, [readerAutoFitWidth, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerCenterBlock', readerCenterBlock ? 'true' : 'false').catch(
      console.error,
    );
  }, [readerCenterBlock, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerVerseNumberStyle', readerVerseNumberStyle).catch(console.error);
  }, [readerVerseNumberStyle, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerChorusStyle', readerChorusStyle).catch(console.error);
  }, [readerChorusStyle, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerRepeatMarkStyle', readerRepeatMarkStyle).catch(console.error);
  }, [readerRepeatMarkStyle, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerLandscapeMode', readerLandscapeMode ? 'true' : 'false').catch(
      console.error,
    );
  }, [readerLandscapeMode, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('readerLandscapeSide', readerLandscapeSide).catch(console.error);
  }, [readerLandscapeSide, isLoaded]);

  const setAppearanceMode = useCallback((mode: AppearanceMode) => {
    setAppearanceModeState(mode);
  }, []);

  // ── Toggle — switches explicitly so reader dark/light works in system mode ─
  const toggleTheme = useCallback(() => {
    setAppearanceModeState((prev) => {
      const currentDark =
        prev === 'system' ? Appearance.getColorScheme() === 'dark' : prev === 'dark';
      return currentDark ? 'light' : 'dark';
    });
  }, []);

  const changeFontSize = useCallback((val: number) => {
    // Allow 12px to 64px (base 22px => 12/22 ≈ 0.545 to 64/22 ≈ 2.909)
    const clamped = Math.min(64 / 22, Math.max(12 / 22, val));
    setFontSizeMultiplierState(clamped);
  }, []);

  // Alias for components that call setFontSizeMultiplier directly
  const setFontSizeMultiplier = changeFontSize;

  const setLineHeightMultiplier = useCallback((val: number) => {
    if (!Number.isFinite(val)) return;
    const rounded = Math.round(val * 20) / 20;
    const clamped = Math.min(
      MAX_LINE_HEIGHT_MULTIPLIER,
      Math.max(MIN_LINE_HEIGHT_MULTIPLIER, rounded),
    );
    setLineHeightMultiplierState(clamped);
    if (Math.abs(clamped - DEFAULT_LINE_HEIGHT_MULTIPLIER) >= 0.01) {
      setReaderCustomLayoutState(true);
    }
  }, []);

  const setReaderFontStyle = useCallback((style: ReaderFontStyle) => {
    if (isValidReaderFontStyle(style)) {
      setReaderFontStyleState(style);
    }
  }, []);

  const setReaderBoldText = useCallback((bold: boolean) => {
    setReaderBoldTextState(Boolean(bold));
  }, []);

  const setReaderCustomLayout = useCallback((enabled: boolean) => {
    setReaderCustomLayoutState(Boolean(enabled));
  }, []);

  const setReaderLetterSpacing = useCallback((pct: number) => {
    if (!Number.isFinite(pct)) return;
    const clamped = Math.min(
      MAX_READER_LETTER_SPACING,
      Math.max(MIN_READER_LETTER_SPACING, Math.round(pct)),
    );
    setReaderLetterSpacingState(clamped);
  }, []);

  const setReaderWordSpacing = useCallback((pct: number) => {
    if (!Number.isFinite(pct)) return;
    const clamped = Math.min(
      MAX_READER_WORD_SPACING,
      Math.max(MIN_READER_WORD_SPACING, Math.round(pct)),
    );
    setReaderWordSpacingState(clamped);
  }, []);

  const setReaderMarginOffset = useCallback((pct: number) => {
    if (!Number.isFinite(pct)) return;
    const clamped = Math.min(
      MAX_READER_MARGIN_OFFSET,
      Math.max(MIN_READER_MARGIN_OFFSET, Math.round(pct)),
    );
    setReaderMarginOffsetState(clamped);
  }, []);

  const setReaderTextAlign = useCallback((align: ReaderTextAlign) => {
    if (align === 'center' || align === 'left') {
      setReaderTextAlignState(align);
    }
  }, []);

  const setReaderAutoFitWidth = useCallback((enabled: boolean) => {
    setReaderAutoFitWidthState(Boolean(enabled));
  }, []);

  const setReaderCenterBlock = useCallback((enabled: boolean) => {
    setReaderCenterBlockState(Boolean(enabled));
  }, []);

  const setReaderVerseNumberStyle = useCallback((style: ReaderVerseNumberStyle) => {
    if (style === 'top' || style === 'margin') {
      setReaderVerseNumberStyleState(style);
    }
  }, []);

  const setReaderChorusStyle = useCallback((style: ReaderChorusStyle) => {
    if (style === 'match' || style === 'center' || style === 'margin') {
      setReaderChorusStyleState(style);
    }
  }, []);

  const setReaderRepeatMarkStyle = useCallback((style: ReaderRepeatMarkStyle) => {
    if (isValidRepeatMarkStyle(style)) {
      setReaderRepeatMarkStyleState(style);
    }
  }, []);

  const setReaderLandscapeMode = useCallback((enabled: boolean) => {
    setReaderLandscapeModeState(Boolean(enabled));
  }, []);

  const setReaderLandscapeSide = useCallback((side: ReaderLandscapeSide) => {
    if (side === 'left' || side === 'right') {
      setReaderLandscapeSideState(side);
    }
  }, []);

  const toggleReaderLandscapeSide = useCallback(() => {
    setReaderLandscapeSideState((prev) => (prev === 'right' ? 'left' : 'right'));
  }, []);

  const resetReaderTypography = useCallback(() => {
    setFontSizeMultiplierState(1.0);
    setLineHeightMultiplierState(DEFAULT_LINE_HEIGHT_MULTIPLIER);
    setReaderFontStyleState(DEFAULT_READER_FONT_STYLE);
    setReaderBoldTextState(false);
    setReaderCustomLayoutState(false);
    setReaderLetterSpacingState(DEFAULT_READER_LETTER_SPACING);
    setReaderWordSpacingState(DEFAULT_READER_WORD_SPACING);
    setReaderMarginOffsetState(DEFAULT_READER_MARGIN_OFFSET);
    setReaderTextAlignState(DEFAULT_READER_TEXT_ALIGN);
    setReaderAutoFitWidthState(DEFAULT_READER_AUTO_FIT_WIDTH);
    setReaderCenterBlockState(DEFAULT_READER_CENTER_BLOCK);
    setReaderVerseNumberStyleState(DEFAULT_READER_VERSE_NUMBER_STYLE);
    setReaderChorusStyleState(DEFAULT_READER_CHORUS_STYLE);
    setReaderRepeatMarkStyleState(DEFAULT_READER_REPEAT_MARK_STYLE);
  }, []);

  // ── Memoize theme object so consumers don't re-render on unrelated changes ─
  const theme = useMemo(
    () => (isDarkMode ? (darkTheme as unknown as Theme) : lightTheme),
    [isDarkMode],
  );

  // ── Memoize the entire context value to prevent cascading re-renders ───
  const contextValue = useMemo(
    () => ({
      theme,
      isDarkMode,
      appearanceMode,
      setAppearanceMode,
      toggleTheme,
      fontSizeMultiplier,
      changeFontSize,
      setFontSizeMultiplier,
      lineHeightMultiplier,
      setLineHeightMultiplier,
      readerFontStyle,
      setReaderFontStyle,
      readerBoldText,
      setReaderBoldText,
      readerCustomLayout,
      setReaderCustomLayout,
      readerLetterSpacing,
      setReaderLetterSpacing,
      readerWordSpacing,
      setReaderWordSpacing,
      readerMarginOffset,
      setReaderMarginOffset,
      readerTextAlign,
      setReaderTextAlign,
      readerAutoFitWidth,
      setReaderAutoFitWidth,
      readerCenterBlock,
      setReaderCenterBlock,
      readerVerseNumberStyle,
      setReaderVerseNumberStyle,
      readerChorusStyle,
      setReaderChorusStyle,
      readerRepeatMarkStyle,
      setReaderRepeatMarkStyle,
      readerLandscapeMode,
      setReaderLandscapeMode,
      readerLandscapeSide,
      setReaderLandscapeSide,
      toggleReaderLandscapeSide,
      resetReaderTypography,
    }),
    [
      theme,
      isDarkMode,
      appearanceMode,
      setAppearanceMode,
      toggleTheme,
      fontSizeMultiplier,
      changeFontSize,
      setFontSizeMultiplier,
      lineHeightMultiplier,
      setLineHeightMultiplier,
      readerFontStyle,
      setReaderFontStyle,
      readerBoldText,
      setReaderBoldText,
      readerCustomLayout,
      setReaderCustomLayout,
      readerLetterSpacing,
      setReaderLetterSpacing,
      readerWordSpacing,
      setReaderWordSpacing,
      readerMarginOffset,
      setReaderMarginOffset,
      readerTextAlign,
      setReaderTextAlign,
      readerAutoFitWidth,
      setReaderAutoFitWidth,
      readerCenterBlock,
      setReaderCenterBlock,
      readerVerseNumberStyle,
      setReaderVerseNumberStyle,
      readerChorusStyle,
      setReaderChorusStyle,
      readerRepeatMarkStyle,
      setReaderRepeatMarkStyle,
      readerLandscapeMode,
      setReaderLandscapeMode,
      readerLandscapeSide,
      setReaderLandscapeSide,
      toggleReaderLandscapeSide,
      resetReaderTypography,
    ],
  );

  if (!isLoaded) return null;

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = (): ThemeContextType => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be inside <ThemeProvider>');
  return ctx;
};
