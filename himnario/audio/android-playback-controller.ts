/** UI-independent state and commands shared by iOS/Android screens and the headless service. */
export type PlaybackSnapshot = {
  currentHymnId: string | null;
  currentQueueIds: string[] | null;
  isPlaying: boolean;
  isLoading: boolean;
  isShuffled: boolean;
  repeatMode: 'off' | 'all' | 'one';
  playbackRate: number;
  error: string | null;
};

export type LoadOptions = {
  direction?: 1 | -1;
  nextId?: string | null;
  prevId?: string | null;
};

export interface PlaybackDriver {
  prepare(): Promise<void>;
  load(id: string, options?: LoadOptions): Promise<void>;
  syncUpcoming?(nextId: string | null): Promise<void> | void;
  prefetch?(id: string): void;
  prefetchNeighbors?(ids: string[]): void;
  play(): Promise<void>;
  pause(): Promise<void>;
  reset(): Promise<void>;
  seek(position: number): Promise<void>;
  setRate?(rate: number): Promise<void>;
  getPlayWhenReady(): Promise<boolean>;
  setRepeatOne(enabled: boolean): Promise<void>;
  hasAudio(id: string): boolean;
  collection(id: string): string[];
  report(error: unknown): void;
}

function fisherYatesShuffle(items: string[]): string[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function createAndroidPlaybackController(driver: PlaybackDriver) {
  let state: PlaybackSnapshot = {
    currentHymnId: null, currentQueueIds: null, isPlaying: false,
    isLoading: false, isShuffled: false, repeatMode: 'off', playbackRate: 1, error: null,
  };
  const listeners = new Set<() => void>();
  let pending = Promise.resolve();
  let resumeAfterInterruption = false;
  let activeLoads = 0;
  let reachedTrackEnd = false;
  let desiredPlaying = false;
  let loadGeneration = 0;
  let shuffleOrder: string[] = [];
  let shufflePoolKey = '';

  function update(patch: Partial<PlaybackSnapshot>) {
    state = { ...state, ...patch };
    listeners.forEach(listener => listener());
  }

  // UI taps and notification actions must never interleave load/skip/play calls.
  function command(action: () => Promise<void>): Promise<void> {
    const result = pending.then(action).catch(error => {
      driver.report(error);
      desiredPlaying = false;
      update({ isLoading: false, isPlaying: false, error: 'No se pudo reproducir el audio. Intenta nuevamente.' });
    });
    pending = result;
    return result;
  }

  function getPlayableIds(fromId: string): string[] {
    const custom = state.currentQueueIds;
    return (custom?.length ? custom : driver.collection(fromId)).filter(driver.hasAudio);
  }

  function ensureShuffleOrder(anchorId: string, ids: string[]): string[] {
    const key = ids.join('\u0001');
    if (
      shufflePoolKey !== key ||
      shuffleOrder.length !== ids.length ||
      !shuffleOrder.includes(anchorId)
    ) {
      const rest = ids.filter(candidate => candidate !== anchorId);
      shuffleOrder = ids.includes(anchorId)
        ? [anchorId, ...fisherYatesShuffle(rest)]
        : fisherYatesShuffle(ids);
      shufflePoolKey = key;
    }
    return shuffleOrder;
  }

  function resetShuffleDeck() {
    shuffleOrder = [];
    shufflePoolKey = '';
  }

  function resolveNeighborId(fromId: string, direction: 1 | -1): string | null {
    const custom = state.currentQueueIds;
    const ids = getPlayableIds(fromId);
    if (!ids.length || !ids.includes(fromId)) return null;

    if (state.isShuffled) {
      if (ids.length <= 1) return null;
      const deck = ensureShuffleOrder(fromId, ids);
      const deckIdx = deck.indexOf(fromId);
      if (deckIdx < 0) return null;
      const nextIdx = (deckIdx + direction + deck.length) % deck.length;
      return deck[nextIdx] ?? null;
    }

    const index = ids.indexOf(fromId);
    let next = index + direction;
    if (next < 0 || next >= ids.length) {
      if (!custom?.length && state.repeatMode !== 'all') return null;
      next = (next + ids.length) % ids.length;
    }
    return ids[next] ?? null;
  }

  function scheduleLookahead(id: string) {
    const next1 = resolveNeighborId(id, 1);
    const next2 = next1 && next1 !== id ? resolveNeighborId(next1, 1) : null;
    const prev1 = resolveNeighborId(id, -1);

    const upcoming = next1 && next1 !== id ? next1 : null;
    if (driver.syncUpcoming) {
      try {
        void Promise.resolve(driver.syncUpcoming(upcoming)).catch(() => {});
      } catch {}
    }

    const neighbors: string[] = [];
    for (const candidate of [next1, next2, prev1]) {
      if (candidate && candidate !== id && !neighbors.includes(candidate)) {
        neighbors.push(candidate);
      }
    }
    if (driver.prefetchNeighbors) {
      try {
        driver.prefetchNeighbors(neighbors);
      } catch {}
    } else if (upcoming && driver.prefetch) {
      try {
        driver.prefetch(upcoming);
      } catch {}
    }
  }

  async function load(id: string, direction?: 1 | -1, generation?: number) {
    if (generation !== undefined && generation !== loadGeneration) return;
    if (!driver.hasAudio(id)) throw new Error(`No recording registered for ${id}`);
    activeLoads += 1;
    reachedTrackEnd = false;
    desiredPlaying = true;
    // Keep isPlaying optimistic (Spotify/YouTube Music pattern) so skipping tracks
    // never flickers the Play/Pause button (❚❚ -> ▶ -> ❚❚) during fast transitions.
    update({ currentHymnId: id, isLoading: true, isPlaying: true, error: null });
    try {
      await driver.prepare();
      if (generation !== undefined && generation !== loadGeneration) return;
      const nextId = resolveNeighborId(id, 1);
      const prevId = resolveNeighborId(id, -1);
      await driver.load(id, {
        direction,
        nextId: nextId && nextId !== id ? nextId : null,
        prevId: prevId && prevId !== id ? prevId : null,
      });
      if (generation !== undefined && generation !== loadGeneration) return;
      await driver.setRepeatOne(state.repeatMode === 'one');
      await driver.play();
      if (state.playbackRate !== 1 && driver.setRate) {
        await driver.setRate(state.playbackRate);
      }
      if (generation !== undefined && generation !== loadGeneration) return;
      desiredPlaying = true;
      update({ currentHymnId: id, isPlaying: true, isLoading: false });
      scheduleLookahead(id);
    } finally {
      activeLoads = Math.max(0, activeLoads - 1);
    }
  }

  function startTrackLoad(id: string, direction?: 1 | -1) {
    const gen = ++loadGeneration;
    reachedTrackEnd = false;
    desiredPlaying = true;
    // Optimistically update currentHymnId and keep isPlaying true so MiniPlayer/MusicPlayer stay rock-steady
    update({ currentHymnId: id, isLoading: true, isPlaying: true, error: null });
    return command(() => load(id, direction, gen));
  }

  function advance(direction: 1 | -1) {
    const id = state.currentHymnId;
    if (!id) return Promise.resolve();
    const targetId = resolveNeighborId(id, direction);
    if (!targetId) return Promise.resolve();
    return startTrackLoad(targetId, direction);
  }

  return {
    getSnapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    setQueue(ids: string[] | null) {
      resetShuffleDeck();
      update({ currentQueueIds: ids ? ids.map(String) : null });
      if (state.currentHymnId && !state.error) {
        scheduleLookahead(state.currentHymnId);
      }
    },
    open(id: string, ids?: string[] | null) {
      if (ids !== undefined) {
        resetShuffleDeck();
        update({ currentQueueIds: ids ? ids.map(String) : null });
      }
      if (state.currentHymnId !== id || state.error) {
        return startTrackLoad(id);
      }
      if (ids !== undefined && state.currentHymnId) {
        scheduleLookahead(state.currentHymnId);
      }
      return Promise.resolve();
    },
    select(id: string, ids?: string[] | null) {
      if (ids !== undefined) {
        resetShuffleDeck();
        update({ currentQueueIds: ids ? ids.map(String) : null });
      }
      return startTrackLoad(id);
    },
    next: () => advance(1),
    previous: () => advance(-1),
    play: () => command(async () => {
      if (!state.currentHymnId) return;
      if (state.error) {
        const gen = ++loadGeneration;
        await load(state.currentHymnId, undefined, gen);
      } else {
        if (reachedTrackEnd) {
          await driver.seek(0);
          reachedTrackEnd = false;
        }
        desiredPlaying = true;
        await driver.play();
        if (state.playbackRate !== 1 && driver.setRate) {
          await driver.setRate(state.playbackRate);
        }
        update({ isPlaying: true, error: null });
      }
    }),
    pause: () => {
      resumeAfterInterruption = false;
      desiredPlaying = false;
      update({ isPlaying: false, isLoading: false });
      return command(async () => {
        await driver.pause();
        update({ isPlaying: false, isLoading: false });
      });
    },
    toggle: () => {
      resumeAfterInterruption = false;
      if (!state.currentHymnId) return Promise.resolve();
      if (!state.error && !reachedTrackEnd) {
        const nextPlaying = !desiredPlaying;
        desiredPlaying = nextPlaying;
        // Optimistic 0ms Play/Pause flip with zero transient buffering spinner
        update({ isPlaying: nextPlaying, isLoading: false });
        return command(async () => {
          if (!state.currentHymnId) return;
          if (!nextPlaying) {
            await driver.pause();
          } else {
            await driver.play();
            if (state.playbackRate !== 1 && driver.setRate) {
              await driver.setRate(state.playbackRate);
            }
          }
          update({ isPlaying: desiredPlaying, isLoading: false });
        });
      }
      return command(async () => {
        if (!state.currentHymnId) return;
        if (state.error) {
          const gen = ++loadGeneration;
          await load(state.currentHymnId, undefined, gen);
          return;
        }
        if (reachedTrackEnd) {
          await driver.seek(0);
          reachedTrackEnd = false;
          desiredPlaying = true;
          await driver.play();
          if (state.playbackRate !== 1 && driver.setRate) {
            await driver.setRate(state.playbackRate);
          }
          update({ isPlaying: true, isLoading: false, error: null });
        }
      });
    },
    clear: () => {
      loadGeneration += 1;
      desiredPlaying = false;
      resetShuffleDeck();
      return command(async () => {
        resumeAfterInterruption = false;
        reachedTrackEnd = false;
        desiredPlaying = false;
        await driver.reset();
        update({ currentHymnId: null, currentQueueIds: null, isPlaying: false, isLoading: false, error: null });
      });
    },
    seek: (position: number) => command(async () => {
      if (Number.isFinite(position)) {
        reachedTrackEnd = false;
        await driver.seek(Math.max(0, position));
      }
    }),
    setPlaybackRate: (rate: number) => {
      const clamped = Math.max(0.5, Math.min(2, Number(rate) || 1));
      update({ playbackRate: clamped });
      return command(async () => {
        if (driver.setRate) await driver.setRate(clamped);
      });
    },
    toggleShuffle() {
      const next = !state.isShuffled;
      resetShuffleDeck();
      update({ isShuffled: next });
      if (state.currentHymnId && !state.error) {
        scheduleLookahead(state.currentHymnId);
      }
    },
    setShuffle(enabled: boolean) {
      const next = Boolean(enabled);
      if (next === state.isShuffled) return;
      resetShuffleDeck();
      update({ isShuffled: next });
      if (state.currentHymnId && !state.error) {
        scheduleLookahead(state.currentHymnId);
      }
    },
    cycleRepeat: () => command(async () => {
      const mode = state.repeatMode === 'off' ? 'all' : state.repeatMode === 'all' ? 'one' : 'off';
      const wantOne = mode === 'one';
      await driver.setRepeatOne(wantOne);
      update({ repeatMode: mode });
      if (state.currentHymnId && !state.error) {
        scheduleLookahead(state.currentHymnId);
      }
    }),
    ended: () => command(async () => {
      if (!state.currentHymnId) {
        desiredPlaying = false;
        update({ isPlaying: false });
        return;
      }
      if (state.repeatMode === 'one') {
        reachedTrackEnd = false;
        desiredPlaying = true;
        await driver.seek(0);
        await driver.play();
        if (state.playbackRate !== 1 && driver.setRate) {
          await driver.setRate(state.playbackRate);
        }
        update({ isPlaying: true });
      } else {
        const targetId = resolveNeighborId(state.currentHymnId, 1);
        if (targetId) {
          reachedTrackEnd = false;
          const gen = ++loadGeneration;
          await load(targetId, 1, gen);
        } else {
          reachedTrackEnd = true;
          desiredPlaying = false;
          update({ isPlaying: false, isLoading: false });
        }
      }
    }),
    /** Called when the native sliding queue auto-advances gaplessly to the pre-queued track. */
    nativeTrackChanged(id: string) {
      if (activeLoads > 0 || !id || id === state.currentHymnId || !driver.hasAudio(id)) {
        return Promise.resolve();
      }
      reachedTrackEnd = false;
      desiredPlaying = true;
      update({ currentHymnId: id, isPlaying: true, isLoading: false, error: null });
      return command(async () => {
        if (state.currentHymnId !== id) return;
        if (state.playbackRate !== 1 && driver.setRate) {
          await driver.setRate(state.playbackRate);
        }
        scheduleLookahead(id);
      });
    },
    interrupt: (event: { paused: boolean; permanent: boolean }) => command(async () => {
      if (event.permanent) {
        resumeAfterInterruption = false;
        desiredPlaying = false;
        await driver.pause();
        update({ isPlaying: false });
      } else if (event.paused) {
        // Repeated loss events must not overwrite the original resume intent.
        resumeAfterInterruption = resumeAfterInterruption || await driver.getPlayWhenReady();
        desiredPlaying = false;
        await driver.pause();
        update({ isPlaying: false });
      } else if (resumeAfterInterruption) {
        resumeAfterInterruption = false;
        desiredPlaying = true;
        await driver.play();
        update({ isPlaying: true });
      }
    }),
    playbackState(playing: boolean, loading: boolean, explicitlyPaused?: boolean) {
      if (activeLoads > 0) {
        // Never flip isPlaying false mid-load while we intend to play, and never show
        // a loading spinner if the user already paused.
        update({ isPlaying: desiredPlaying, isLoading: desiredPlaying });
        return;
      }
      if (playing) {
        reachedTrackEnd = false;
        desiredPlaying = true;
        update({ isPlaying: true, isLoading: false });
        return;
      }
      if (loading) {
        // AVPlayer frequently emits transient Buffering during pause/read-ahead; never
        // surface a buffering spinner once a track is loaded or while paused.
        update({ isPlaying: desiredPlaying, isLoading: false });
        return;
      }
      if (explicitlyPaused === false && desiredPlaying) {
        // Transient Ready/None frame between tracks while playWhenReady is true
        update({ isPlaying: true, isLoading: false });
        return;
      }
      desiredPlaying = false;
      update({ isPlaying: false, isLoading: false });
    },
    playbackError(error: unknown) {
      driver.report(error);
      desiredPlaying = false;
      update({ isPlaying: false, isLoading: false, error: 'No se pudo reproducir el audio. Intenta nuevamente.' });
    },
  };
}
