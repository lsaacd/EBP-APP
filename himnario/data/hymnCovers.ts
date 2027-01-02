import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type HymnCoverImageSource = { uri: string } | number;

export const DEFAULT_HYMNAL_COVER: HymnCoverImageSource = require("../assets/images/hymnal-leather-cover.jpg");
export const ORIGINAL_PLAYER_COVER: HymnCoverImageSource = require("../assets/images/EBP_HYMN_COVER.png");

export const HYMN_COVER_BASE_URL =
  "https://audio.himnarioebp.com/hymn-covers/";

export type HymnCoverBackdropPalette = {
  /** 9 hex stops for the iOS 18-26 3x3 MeshGradient (top-left -> bottom-right). */
  mesh: [string, string, string, string, string, string, string, string, string];
  /** Solid deep floor hex used for MeshGradient base & UIKit zoom transition backing. */
  base: string;
  /** 3-stop gradient for Android/Web MusicPlayer fallback. */
  playerGradient: [string, string, string];
  /** Atmospheric top wash behind the Favorites hero cover (dark & light modes). */
  favoritesWashDark: [string, string, string];
  favoritesWashLight: [string, string, string];
};

export const DEFAULT_COVER_BACKDROP: HymnCoverBackdropPalette = {
  mesh: [
    "#46191F", "#4E1C23", "#39141A",
    "#3C151B", "#471A21", "#301015",
    "#210B0F", "#260D12", "#1C090C",
  ],
  base: "#1E0A0D",
  playerGradient: ["#491216", "#1F070A", "#090203"],
  favoritesWashDark: [
    "rgba(122, 24, 30, 0.56)",
    "rgba(54, 12, 16, 0.24)",
    "rgba(0, 0, 0, 0)",
  ],
  favoritesWashLight: [
    "rgba(110, 22, 25, 0.14)",
    "rgba(110, 22, 25, 0.04)",
    "rgba(252, 249, 242, 0)",
  ],
};

export type HymnCoverPreset = {
  id: string;
  label: { es: string; en: string };
  remoteUrl: string | null;
  approxBytes?: number;
  bundledSource: HymnCoverImageSource | null;
  is3D?: boolean;
  backdrop: HymnCoverBackdropPalette;
};

export const HYMN_COVERS: HymnCoverPreset[] = [
  {
    id: "classic-default",
    label: {
      es: "Clásica vino (Predeterminada)",
      en: "Classic Burgundy (Default)",
    },
    remoteUrl: null,
    bundledSource: DEFAULT_HYMNAL_COVER,
    is3D: false,
    backdrop: DEFAULT_COVER_BACKDROP,
  },
  {
    id: "emblem-burgundy",
    label: {
      es: "Escudo dorado (Vino)",
      en: "Gold Emblem (Burgundy)",
    },
    remoteUrl: `${HYMN_COVER_BASE_URL}newer-hymn-cover.png`,
    approxBytes: 3226659,
    bundledSource: null,
    is3D: true,
    backdrop: {
      mesh: [
        "#491819", "#572818", "#381316",
        "#3E1716", "#4E2616", "#2D1012",
        "#1E090A", "#26100C", "#180708",
      ],
      base: "#1D090A",
      playerGradient: ["#4D1C18", "#240B09", "#0B0303"],
      favoritesWashDark: [
        "rgba(138, 48, 28, 0.54)",
        "rgba(64, 24, 16, 0.24)",
        "rgba(0, 0, 0, 0)",
      ],
      favoritesWashLight: [
        "rgba(126, 48, 26, 0.14)",
        "rgba(126, 48, 26, 0.04)",
        "rgba(252, 249, 242, 0)",
      ],
    },
  },
  {
    id: "emblem-black",
    label: {
      es: "Escudo plateado (Negra)",
      en: "Silver Emblem (Black)",
    },
    remoteUrl: `${HYMN_COVER_BASE_URL}newer-dark-hymn-cover.png`,
    approxBytes: 1951793,
    bundledSource: null,
    is3D: true,
    backdrop: {
      mesh: [
        "#23272F", "#2E343F", "#1B1E25",
        "#1E2229", "#292F3A", "#171A20",
        "#101216", "#14171C", "#0C0D10",
      ],
      base: "#101216",
      playerGradient: ["#282D36", "#14171C", "#08090B"],
      favoritesWashDark: [
        "rgba(78, 88, 106, 0.44)",
        "rgba(34, 38, 46, 0.20)",
        "rgba(0, 0, 0, 0)",
      ],
      favoritesWashLight: [
        "rgba(60, 68, 82, 0.13)",
        "rgba(60, 68, 82, 0.04)",
        "rgba(252, 249, 242, 0)",
      ],
    },
  },
  {
    id: "classic-black",
    label: {
      es: "Clásica negra",
      en: "Classic Black",
    },
    remoteUrl: `${HYMN_COVER_BASE_URL}black-old-hymn.png`,
    approxBytes: 1713439,
    bundledSource: null,
    is3D: false,
    backdrop: {
      mesh: [
        "#212226", "#292B30", "#191A1D",
        "#1C1D21", "#24262B", "#151619",
        "#0E0F11", "#121316", "#0A0B0D",
      ],
      base: "#0E0F11",
      playerGradient: ["#24262A", "#121316", "#070709"],
      favoritesWashDark: [
        "rgba(68, 70, 78, 0.42)",
        "rgba(30, 31, 36, 0.18)",
        "rgba(0, 0, 0, 0)",
      ],
      favoritesWashLight: [
        "rgba(45, 47, 54, 0.12)",
        "rgba(45, 47, 54, 0.03)",
        "rgba(252, 249, 242, 0)",
      ],
    },
  },
  {
    id: "classic-burgundy-hd",
    label: {
      es: "Clásica vino (Alta resolución)",
      en: "Classic Burgundy (Full HD)",
    },
    remoteUrl: `${HYMN_COVER_BASE_URL}old-hymn-cover.png`,
    approxBytes: 3292614,
    bundledSource: null,
    is3D: false,
    backdrop: {
      mesh: [
        "#4F1520", "#5A1926", "#3E1019",
        "#43121C", "#501723", "#320D15",
        "#22080E", "#290B12", "#1B060A",
      ],
      base: "#1F080D",
      playerGradient: ["#521320", "#24080E", "#0A0204"],
      favoritesWashDark: [
        "rgba(134, 24, 42, 0.56)",
        "rgba(60, 12, 20, 0.24)",
        "rgba(0, 0, 0, 0)",
      ],
      favoritesWashLight: [
        "rgba(122, 22, 38, 0.14)",
        "rgba(122, 22, 38, 0.04)",
        "rgba(252, 249, 242, 0)",
      ],
    },
  },
  {
    id: "classic-emblem",
    label: {
      es: "Escudo oficial (Clásica)",
      en: "Official Emblem (Classic)",
    },
    remoteUrl: null,
    bundledSource: ORIGINAL_PLAYER_COVER,
    is3D: false,
    backdrop: {
      mesh: [
        "#162F23", "#1E3C2E", "#122524",
        "#142921", "#1B362A", "#102120",
        "#0A1511", "#0E1C17", "#08110E",
      ],
      base: "#0B1612",
      playerGradient: ["#1A372A", "#0E1E18", "#060C0A"],
      favoritesWashDark: [
        "rgba(34, 96, 68, 0.48)",
        "rgba(16, 46, 34, 0.22)",
        "rgba(0, 0, 0, 0)",
      ],
      favoritesWashLight: [
        "rgba(28, 84, 58, 0.13)",
        "rgba(28, 84, 58, 0.04)",
        "rgba(252, 249, 242, 0)",
      ],
    },
  },
];

export type HymnCoverState = {
  selectedId: string;
  favoriteIds: ReadonlyArray<string>;
  downloadingIds: ReadonlySet<string>;
  savedIds: ReadonlySet<string>;
  localUris: Readonly<Record<string, string>>;
  bytes: number;
  downloadingAll: boolean;
};

const COVER_KEY = "@himnario_hymn_cover_id_v1";
const COVER_FAVS_KEY = "@himnario_hymn_cover_favs_v1";

const BASE_DIR =
  Platform.OS === "ios"
    ? FileSystem.cacheDirectory || FileSystem.documentDirectory || ""
    : FileSystem.documentDirectory || FileSystem.cacheDirectory || "";
const COVER_DIR = `${BASE_DIR}hymn-covers/`;

const fileForCover = (id: string) =>
  `${COVER_DIR}${id.replace(/[^a-zA-Z0-9_-]/g, "_")}.png`;

const listeners = new Set<() => void>();
const savedIds = new Set<string>();
const downloadingIds = new Set<string>();
const localUris: Record<string, string> = {};
const inFlight = new Map<string, Promise<boolean>>();
let dirReady: Promise<void> | null = null;
let initialized = false;
let prefsMutated = false;

let state: HymnCoverState = {
  selectedId: "classic-default",
  favoriteIds: [],
  downloadingIds: new Set(),
  savedIds: new Set(),
  localUris: {},
  bytes: 0,
  downloadingAll: false,
};

function emit(patch?: Partial<HymnCoverState>) {
  state = {
    ...state,
    ...patch,
    downloadingIds: new Set(downloadingIds),
    savedIds: new Set(savedIds),
    localUris: { ...localUris },
  };
  listeners.forEach((l) => l());
}

function ensureCoverDir(): Promise<void> {
  if (!dirReady) {
    dirReady = FileSystem.makeDirectoryAsync(COVER_DIR, {
      intermediates: true,
    }).catch(async (err) => {
      const info = await FileSystem.getInfoAsync(COVER_DIR);
      if (!info.exists) {
        dirReady = null;
        throw err;
      }
    });
  }
  return dirReady;
}

export async function initHymnCovers(): Promise<void> {
  if (!initialized) {
    initialized = true;
    try {
      const [savedId, rawFavs] = await Promise.all([
        AsyncStorage.getItem(COVER_KEY),
        AsyncStorage.getItem(COVER_FAVS_KEY),
      ]);
      if (!prefsMutated) {
        const validId =
          savedId && HYMN_COVERS.some((c) => c.id === savedId)
            ? savedId
            : "classic-default";
        let favs: string[] = [];
        if (rawFavs) {
          try {
            const parsed = JSON.parse(rawFavs);
            if (Array.isArray(parsed))
              favs = parsed.filter(
                (x): x is string =>
                  typeof x === "string" && HYMN_COVERS.some((c) => c.id === x),
              );
          } catch {}
        }
        emit({ selectedId: validId, favoriteIds: Array.from(new Set(favs)) });
      }
    } catch {}
  }
  await refreshOfflineHymnCovers();
}

export async function refreshOfflineHymnCovers(): Promise<void> {
  if (!BASE_DIR) return;
  try {
    await ensureCoverDir();
    let totalBytes = 0;
    savedIds.clear();
    for (const preset of HYMN_COVERS) {
      if (!preset.remoteUrl) continue;
      const path = fileForCover(preset.id);
      const info = await FileSystem.getInfoAsync(path);
      if (info.exists && !info.isDirectory && (info.size ?? 0) > 0) {
        savedIds.add(preset.id);
        localUris[preset.id] = path;
        totalBytes += info.size ?? 0;
      } else {
        delete localUris[preset.id];
      }
    }
    emit({ bytes: totalBytes });
  } catch {}
}

export function selectHymnCover(id: string): void {
  prefsMutated = true;
  const preset =
    HYMN_COVERS.find((c) => c.id === id) ?? HYMN_COVERS[0];
  emit({ selectedId: preset.id });
  void AsyncStorage.setItem(COVER_KEY, preset.id).catch(() => {});
  if (preset.remoteUrl && !savedIds.has(preset.id)) {
    void downloadHymnCover(preset.id);
  }
}

export function toggleFavoriteHymnCover(id: string): void {
  prefsMutated = true;
  const exists = state.favoriteIds.includes(id);
  const next = exists
    ? state.favoriteIds.filter((x) => x !== id)
    : [...state.favoriteIds, id];
  emit({ favoriteIds: next });
  void AsyncStorage.setItem(COVER_FAVS_KEY, JSON.stringify(next)).catch(
    () => {},
  );
  if (!exists) {
    const preset = HYMN_COVERS.find((c) => c.id === id);
    if (preset?.remoteUrl && !savedIds.has(id)) {
      void downloadHymnCover(id);
    }
  }
}

export function applyCloudHymnCoverPrefs(prefs: {
  selectedId?: string;
  favoriteIds?: string[];
}): void {
  const patch: Partial<HymnCoverState> = {};
  if (
    typeof prefs.selectedId === "string" &&
    HYMN_COVERS.some((c) => c.id === prefs.selectedId)
  ) {
    patch.selectedId = prefs.selectedId;
  }
  if (Array.isArray(prefs.favoriteIds)) {
    const validFavs = Array.from(
      new Set(
        prefs.favoriteIds.filter(
          (id): id is string =>
            typeof id === "string" && HYMN_COVERS.some((c) => c.id === id),
        ),
      ),
    );
    patch.favoriteIds = validFavs;
  }
  if (Object.keys(patch).length === 0) return;
  prefsMutated = true;
  emit(patch);
  if (patch.selectedId !== undefined) {
    void AsyncStorage.setItem(COVER_KEY, patch.selectedId).catch(() => {});
    const preset = HYMN_COVERS.find((c) => c.id === patch.selectedId);
    if (preset?.remoteUrl && !savedIds.has(preset.id)) {
      void downloadHymnCover(preset.id);
    }
  }
  if (patch.favoriteIds !== undefined) {
    void AsyncStorage.setItem(
      COVER_FAVS_KEY,
      JSON.stringify(patch.favoriteIds),
    ).catch(() => {});
  }
}

export function downloadHymnCover(id: string): Promise<boolean> {
  const existing = inFlight.get(id);
  if (existing) return existing;
  const preset = HYMN_COVERS.find((c) => c.id === id);
  if (!preset?.remoteUrl || !BASE_DIR) return Promise.resolve(false);

  const target = fileForCover(id);
  const partial = `${target}.part`;
  downloadingIds.add(id);
  emit();

  const job = (async () => {
    try {
      await ensureCoverDir();
      const res = await FileSystem.downloadAsync(preset.remoteUrl!, partial);
      if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
      await FileSystem.deleteAsync(target, { idempotent: true });
      await FileSystem.moveAsync({ from: partial, to: target });
      await refreshOfflineHymnCovers();
      return true;
    } catch {
      await FileSystem.deleteAsync(partial, { idempotent: true }).catch(
        () => {},
      );
      return false;
    } finally {
      downloadingIds.delete(id);
      inFlight.delete(id);
      emit();
    }
  })();

  inFlight.set(id, job);
  return job;
}

export async function removeOfflineHymnCover(id: string): Promise<void> {
  if (!BASE_DIR) return;
  const target = fileForCover(id);
  await FileSystem.deleteAsync(target, { idempotent: true }).catch(() => {});
  await refreshOfflineHymnCovers();
}

export async function downloadAllHymnCovers(): Promise<boolean> {
  emit({ downloadingAll: true });
  try {
    const cloudPresets = HYMN_COVERS.filter((c) => Boolean(c.remoteUrl));
    const results = await Promise.all(
      cloudPresets.map((c) => downloadHymnCover(c.id)),
    );
    return results.every(Boolean);
  } finally {
    emit({ downloadingAll: false });
  }
}

export async function clearAllOfflineHymnCovers(): Promise<void> {
  if (!BASE_DIR) return;
  for (const preset of HYMN_COVERS) {
    if (!preset.remoteUrl) continue;
    await FileSystem.deleteAsync(fileForCover(preset.id), {
      idempotent: true,
    }).catch(() => {});
  }
  await refreshOfflineHymnCovers();
}

export function resolveActiveHymnCover(
  coverState: HymnCoverState,
  failedId?: string | null,
): { preset: HymnCoverPreset; source: HymnCoverImageSource } {
  const preset =
    HYMN_COVERS.find((c) => c.id === coverState.selectedId) ?? HYMN_COVERS[0];
  if (preset.bundledSource) {
    return { preset, source: preset.bundledSource };
  }
  const local = coverState.localUris[preset.id];
  if (local) {
    return { preset, source: { uri: local } };
  }
  if (preset.remoteUrl && failedId !== preset.id) {
    return { preset, source: { uri: preset.remoteUrl } };
  }
  // Offline fallback: prefer a downloaded favorite cover, else any downloaded cover, else bundled default
  const savedFav = HYMN_COVERS.find(
    (c) =>
      coverState.favoriteIds.includes(c.id) &&
      Boolean(coverState.localUris[c.id]),
  );
  if (savedFav) {
    return { preset: savedFav, source: { uri: coverState.localUris[savedFav.id] } };
  }
  const anySaved = HYMN_COVERS.find((c) => Boolean(coverState.localUris[c.id]));
  if (anySaved) {
    return { preset: anySaved, source: { uri: coverState.localUris[anySaved.id] } };
  }
  return { preset: HYMN_COVERS[0], source: DEFAULT_HYMNAL_COVER };
}

export const hymnCoversStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot(): HymnCoverState {
    return state;
  },
};
