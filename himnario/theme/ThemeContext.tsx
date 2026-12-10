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
import type { ReaderFontStyle } from './fonts';

// Infer the theme type from lightTheme
type Theme = typeof lightTheme;
export type AppearanceMode = 'system' | 'light' | 'dark';
export type { ReaderFontStyle };

export const DEFAULT_LINE_HEIGHT_MULTIPLIER = 1.65;
export const MIN_LINE_HEIGHT_MULTIPLIER = 0.85;
export const MAX_LINE_HEIGHT_MULTIPLIER = 2.60;
export const DEFAULT_READER_FONT_STYLE: ReaderFontStyle = 'serif';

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
        ]);
        const storedMode = entries[0]?.[1];
        const storedTheme = entries[1]?.[1];
        const storedSize = entries[2]?.[1];
        const storedLeading = entries[3]?.[1];
        const storedFontStyle = entries[4]?.[1];

        if (storedMode === 'system' || storedMode === 'light' || storedMode === 'dark') {
          setAppearanceModeState(storedMode);
        } else if (storedTheme !== null && storedTheme !== undefined) {
          setAppearanceModeState(JSON.parse(storedTheme) ? 'dark' : 'light');
        }
        if (storedSize !== null && storedSize !== undefined) {
          const parsed = parseFloat(storedSize);
          if (!isNaN(parsed)) setFontSizeMultiplierState(parsed);
        }
        if (storedLeading !== null && storedLeading !== undefined) {
          const parsedLead = parseFloat(storedLeading);
          if (Number.isFinite(parsedLead)) {
            const clampedLead = Math.min(
              MAX_LINE_HEIGHT_MULTIPLIER,
              Math.max(MIN_LINE_HEIGHT_MULTIPLIER, Math.round(parsedLead * 20) / 20),
            );
            setLineHeightMultiplierState(clampedLead);
          }
        }
        if (storedFontStyle === 'serif' || storedFontStyle === 'sans' || storedFontStyle === 'rounded') {
          setReaderFontStyleState(storedFontStyle);
        } else if (storedFontStyle === 'bold') {
          setReaderFontStyleState('rounded');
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
  }, []);

  const setReaderFontStyle = useCallback((style: ReaderFontStyle) => {
    if (style === 'serif' || style === 'sans' || style === 'rounded') {
      setReaderFontStyleState(style);
    }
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
