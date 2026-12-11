import { exportSave } from '../storage/saves';
import type { GameState } from '../sim/types';

/** Hands the browser a text file to save. */
export function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** File name for an exported save: its name made file-safe, then the season. */
export function saveFileName(name: string, year: number): string {
  return `${name.replace(/[^\w-]+/g, '_')}-${year}.json`;
}

/** Downloads the game as a save file the landing page can import again. */
export function downloadSave(state: GameState): void {
  download(saveFileName(state.name, state.year), exportSave(state));
}
