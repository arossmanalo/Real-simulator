import { create } from 'zustand';
import type { NewGameOptions } from '../sim/newGame';
import { addNews } from '../sim/news';
import { startNextSeason } from '../sim/offseason';
import {
  isSeasonComplete,
  playNextWeekend,
  playUntilDecision,
  revealWatchedSession,
  runNextSession,
  skipNextSession,
} from '../sim/season';
import { startGame, type ModeSetup } from '../sim/startGame';
import type { GameState } from '../sim/types';
import { loadSave, writeSave } from '../storage/saves';

interface GameStore {
  game: GameState | null;
  busy: boolean;
  error: string | null;
  start: (options: Omit<NewGameOptions, 'id' | 'createdAt'>, setup: ModeSetup) => Promise<void>;
  open: (id: string) => Promise<void>;
  adopt: (state: GameState) => Promise<void>;
  close: () => void;
  playWeekend: () => Promise<void>;
  /** Runs the next session of the weekend; `watch` keeps a sprint or race hidden for the live view. */
  runSession: (watch: boolean) => Promise<void>;
  skipSession: () => Promise<void>;
  /** Ends the live view and reveals the watched session's result. */
  revealSession: () => Promise<void>;
  playSeason: () => Promise<void>;
  nextSeason: () => Promise<void>;
  /** God-mode change: applies the edit to a copy, logs it in the news and saves. */
  edit: (description: string, apply: (draft: GameState) => void) => Promise<void>;
  /**
   * A decision of the player's (signing, upgrade focus, race call): applies it
   * to a copy and saves. Resolves with what the action reports, or null if it
   * could not run.
   */
  act: <T>(apply: (draft: GameState) => T) => Promise<T | null>;
  clearError: () => void;
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const OPEN_SAVE_KEY = 'paddock.openSave';

/** Id of the save open in this tab, kept so a page reload can reopen it. */
export function rememberedSaveId(): string | null {
  return sessionStorage.getItem(OPEN_SAVE_KEY);
}

function remember(id: string | null) {
  if (id) sessionStorage.setItem(OPEN_SAVE_KEY, id);
  else sessionStorage.removeItem(OPEN_SAVE_KEY);
}

/** Lets React paint the busy state before a long synchronous simulation runs. */
const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 0));

export const useGame = create<GameStore>((set, get) => {
  const run = async (step: (state: GameState) => GameState) => {
    const current = get().game;
    if (!current || get().busy) return;
    set({ busy: true, error: null });
    await nextFrame();
    try {
      const next = step(current);
      set({ game: next });
      await writeSave(next);
    } catch (error) {
      set({ error: `Could not finish that: ${message(error)}` });
    } finally {
      set({ busy: false });
    }
  };

  return {
    game: null,
    busy: false,
    error: null,

    start: async (options, setup) => {
      set({ busy: true, error: null });
      try {
        const game = startGame({ ...options, id: crypto.randomUUID(), createdAt: new Date().toISOString() }, setup);
        await writeSave(game);
        set({ game });
        remember(game.id);
      } catch (error) {
        set({ error: `Could not create the game: ${message(error)}` });
      } finally {
        set({ busy: false });
      }
    },

    open: async (id) => {
      set({ busy: true, error: null });
      try {
        const game = await loadSave(id);
        if (!game) throw new Error('that save no longer exists');
        set({ game });
        remember(game.id);
      } catch (error) {
        remember(null);
        set({ error: `Could not open the save: ${message(error)}` });
      } finally {
        set({ busy: false });
      }
    },

    adopt: async (state) => {
      set({ busy: true, error: null });
      try {
        await writeSave(state);
        set({ game: state });
        remember(state.id);
      } catch (error) {
        set({ error: `Could not store the imported save: ${message(error)}` });
      } finally {
        set({ busy: false });
      }
    },

    close: () => {
      remember(null);
      set({ game: null, error: null });
    },

    playWeekend: () => run((s) => (isSeasonComplete(s) ? s : playNextWeekend(s))),
    runSession: (watch) => run((s) => runNextSession(s, { watch })),
    skipSession: () => run((s) => skipNextSession(s)),
    revealSession: () => run((s) => revealWatchedSession(s)),
    playSeason: () => run((s) => playUntilDecision(s)),
    nextSeason: () => run((s) => startNextSeason(s)),

    edit: (description, apply) =>
      run((s) => {
        const draft = structuredClone(s);
        apply(draft);
        addNews(draft, 'godMode', description);
        return draft;
      }),

    act: async <T,>(apply: (draft: GameState) => T): Promise<T | null> => {
      let result: T | null = null;
      await run((s) => {
        const draft = structuredClone(s);
        result = apply(draft);
        return draft;
      });
      return result;
    },

    clearError: () => set({ error: null }),
  };
});

/** The open game; components under the game routes can rely on it existing. */
export function useOpenGame(): GameState {
  const game = useGame((s) => s.game);
  if (!game) throw new Error('No game is open');
  return game;
}
